import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import handler from '../api/shop.js';

let cookie = '';
async function call(action, payload, status = 200) {
  const request = new Request(`http://localhost/api/shop?action=${action}`, {
    method: payload ? 'POST' : 'GET',
    headers: {cookie, 'content-type':'application/json'},
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const response = await handler.fetch(request);
  const body = await response.json();
  assert.equal(response.status,status,JSON.stringify(body));
  const next = response.headers.get('set-cookie');
  if (next) cookie = next.split(';')[0];
  return body;
}

const blend = {base:'kahwa',qty:2,spices:['Cardamom'],sweet:'Light',frequency:'Monthly'};
const email = `chai-${randomUUID()}@example.com`;
const password = 'development-test-password';
const payload = {lines:[blend],address:'12 Test Street, Test City',requestId:randomUUID()};
const stock = async () => (await call('catalog')).find(item=>item.id==='kahwa').stock;
const before = await stock();
await call('checkout',payload,401);
await call('signup',{email,password});
const created = await call('checkout',payload,201);
assert.deepEqual(await call('checkout',payload,201),created);
assert.equal(await stock(),before-2);
await call('logout',{});
assert.equal((await call('account')).email,null);
await call('login',{email,password});
const account = await call('account');
assert.equal(account.orders.length,1);
assert.deepEqual(account.orders[0].blends[0],{...blend,name:'Kashmiri Kahwa',price:1125});
console.log('Signup, checkout, retry, stock, logout, login and saved blend verified.');
process.exit(0);
