import { createHash, randomBytes, scrypt as derive, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import pg from 'pg';
import { cadence, spices, sweetness } from '../catalog.js';

const scrypt = promisify(derive);
const hash = value => createHash('sha256').update(value).digest('hex');
const connectionString = process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? process.env.POSTGRES_PRISMA_URL;
const pool = new pg.Pool({ connectionString, max: 4, connectionTimeoutMillis: 5000 });
const fail = (status, message) => Object.assign(new Error(message), {status});
const json = (body, status = 200, headers = {}) => Response.json(body, {status, headers:{'cache-control':'no-store',...headers}});
const cookie = (token, age) => `chai_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.VERCEL ? '; Secure' : ''}`;

async function checkout(customer, body) {
  const lines = body.lines;
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  if (!Array.isArray(lines) || !lines.length || lines.length > 20 || address.length < 12 || address.length > 500 ||
      typeof body.requestId !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(body.requestId)) {
    throw fail(400, 'Check your bag and enter a complete delivery address.');
  }
  for (const line of lines) {
    if (!line || !['doodh','masala','kahwa','green'].includes(line.base) || !Number.isInteger(line.qty) || line.qty < 1 || line.qty > 10 ||
        !Array.isArray(line.spices) || new Set(line.spices).size !== line.spices.length || !line.spices.every(item => spices.includes(item)) ||
        !sweetness.includes(line.sweet) || !cadence.includes(line.frequency)) throw fail(400,'One blend has invalid options.');
  }
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query('SELECT id FROM customers WHERE id=$1 FOR UPDATE',[customer]);
    const existing = await db.query('SELECT id,total FROM orders WHERE customer_id=$1 AND request_id=$2',[customer,body.requestId]);
    if (existing.rowCount) {
      await db.query('COMMIT');
      return existing.rows[0];
    }
    const products = await db.query('SELECT * FROM products WHERE id=ANY($1) ORDER BY id FOR UPDATE',[[...new Set(lines.map(line=>line.base))]]);
    const inventory = new Map(products.rows.map(product=>[product.id,product]));
    const blends = lines.map(({base,qty,spices,sweet,frequency}) => {
      const product = inventory.get(base);
      if (!product || product.stock < qty) throw fail(409,'A tea in your bag has insufficient stock.');
      product.stock -= qty;
      return {base,name:product.name,qty,spices,sweet,frequency,price:product.price+spices.length*75};
    });
    for (const product of inventory.values()) {
      await db.query('UPDATE products SET stock=$1 WHERE id=$2',[product.stock,product.id]);
    }
    const total = blends.reduce((sum,blend)=>sum+blend.qty*blend.price,0);
    const result = await db.query('INSERT INTO orders(customer_id,request_id,blends,total,delivery_address) VALUES ($1,$2,$3,$4,$5) RETURNING id,total',
      [customer,body.requestId,JSON.stringify(blends),total,address]);
    await db.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
}

export default {
  async fetch(request) {
    try {
      const url = new URL(request.url);
      const action = url.searchParams.get('action');
      if (!connectionString) throw fail(503,'The store database is offline.');
      if (request.method === 'GET' && action === 'catalog') {
        return json((await pool.query('SELECT id,name,price,stock FROM products ORDER BY id')).rows);
      }
      const token = request.headers.get('cookie')?.match(/(?:^|;\s*)chai_session=([a-f0-9]{64})(?:;|$)/)?.[1];
      if (request.method === 'POST') {
        const origin = request.headers.get('origin');
        if (origin && new URL(origin).host !== url.host) throw fail(403,'Request origin is invalid.');
        if (!request.headers.get('content-type')?.startsWith('application/json')) throw fail(415,'Send JSON.');
        const raw = await request.text();
        if (raw.length > 16000) throw fail(413,'Request is too large.');
        let body;
        try { body = JSON.parse(raw); } catch { throw fail(400,'Invalid JSON.'); }
        if (!body || typeof body !== 'object') throw fail(400,'Invalid request.');
        if (action === 'signup' || action === 'login') {
          const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
          const password = body.password;
          if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
              typeof password !== 'string' || password.length < 10 || password.length > 128) throw fail(400,'Enter a valid email and a password of 10–128 characters.');
          let customer;
          if (action === 'signup') {
            const salt = randomBytes(16).toString('hex');
            const digest = await scrypt(password,salt,64);
            const result = await pool.query('INSERT INTO customers(email,password_hash) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING id',[email,`${salt}:${digest.toString('hex')}`]);
            if (!result.rowCount) throw fail(409,'This account already exists.');
            customer = result.rows[0];
          } else {
            const result = await pool.query('SELECT id,password_hash FROM customers WHERE email=$1',[email]);
            customer = result.rows[0];
            const [salt,digest] = customer?.password_hash.split(':') ?? ['0'.repeat(32),'0'.repeat(128)];
            const candidate = await scrypt(password,salt,64);
            if (!timingSafeEqual(candidate,Buffer.from(digest,'hex')) || !customer) throw fail(401,'Email or password is incorrect.');
          }
          const session = randomBytes(32).toString('hex');
          await pool.query("INSERT INTO sessions VALUES ($1,$2,now()+interval '7 days')",[hash(session),customer.id]);
          return json({email},200,{'set-cookie':cookie(session,604800)});
        }
        if (action === 'logout') {
          if (token) await pool.query('DELETE FROM sessions WHERE token_hash=$1',[hash(token)]);
          return json({},200,{'set-cookie':cookie('',0)});
        }
        if (action !== 'checkout') throw fail(404,'Unknown action.');
        const customer = await findCustomer(token);
        if (!customer) throw fail(401,'Sign in before placing your order.');
        return json(await checkout(customer.id,body),201);
      }
      if (request.method === 'GET' && action === 'account') {
        const customer = await findCustomer(token);
        if (!customer) return json({email:null,orders:[]});
        const result = await pool.query('SELECT id,blends,total,created_at FROM orders WHERE customer_id=$1 ORDER BY id DESC LIMIT 30',[customer.id]);
        return json({email:customer.email,orders:result.rows});
      }
      throw fail(404,'Unknown action.');
    } catch (error) {
      if (!error.status) console.error('Shop request failed', error.code ?? error.name);
      return json({error:error.status ? error.message : 'The store is temporarily unavailable.'},error.status ?? 500);
    }
  },
};

async function findCustomer(token) {
  if (!token) return null;
  const result = await pool.query('SELECT customers.id,email FROM sessions JOIN customers ON customers.id=sessions.customer_id WHERE token_hash=$1 AND expires_at>now()',[hash(token)]);
  return result.rows[0] ?? null;
}
