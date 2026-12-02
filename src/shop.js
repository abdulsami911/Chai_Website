import { teas, spices, sweetness, cadence } from '../catalog.js';
import { brewFilm, productCards, recipePreview } from './animation/storefront.js';

export function startShop() {
  const $ = id => document.getElementById(id);
  const money = amount => `PKR ${Number(amount).toLocaleString('en-PK')}`;
  const element = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
  const button = (text, action) => {
    const control = element('button',text);
    control.type = 'button';
    control.onclick = action;
    return control;
  };
  const scene = recipePreview($('scene'));
  const catalog = new Map();
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem('chai-bag') || '[]'); } catch {}
  let requestId = localStorage.getItem('chai-request') || crypto.randomUUID();
  let frame;
  let replay;
  brewFilm();
  productCards($('tea-cards'), base => {
    document.querySelector(`input[name="base"][value="${base}"]`).checked = true;
    refreshPrice();
    preview(selected());
    $('builder').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    $('builder').setAttribute('tabindex','-1');
    $('builder').focus({preventScroll:true});
  });

  function choice(group, value, label, note, checked) {
    const wrapper = element('label','');
    wrapper.className = 'choice';
    const input = Object.assign(document.createElement('input'), {
      type:group === 'base' ? 'radio' : 'checkbox', name:group,value,checked,
    });
    const copy = element('span',label);
    if (note) copy.append(element('small',note));
    wrapper.append(input,copy);
    return wrapper;
  }
  for (const [id,tea] of Object.entries(teas)) $('bases').append(choice('base',id,tea.name,tea.note,id === 'doodh'));
  for (const spice of spices) $('spices').append(choice('spice',spice,spice,'',false));
  for (const value of sweetness) $('sweet').add(new Option(value,value));
  for (const value of cadence) $('cadence').add(new Option(value,value));

  async function api(action, body) {
    const response = await fetch(`/api/shop?action=${action}`,body === undefined ? {} :
      {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    if (!response.headers.get('content-type')?.includes('application/json')) throw Error('The shop API is unavailable.');
    const data = await response.json();
    if (!response.ok) throw Error(data.error);
    return data;
  }
  async function loadCatalog() {
    try {
      for (const item of await api('catalog')) catalog.set(item.id,item);
    } catch {
      catalog.clear();
    }
    refreshPrice();
  }
  const unitPrice = line => (catalog.get(line.base)?.price ?? teas[line.base].price)+line.spices.length*75;
  function selected() {
    const data = new FormData($('blend'));
    return {base:data.get('base'),spices:data.getAll('spice'),sweet:$('sweet').value,frequency:$('cadence').value,qty:1};
  }
  function preview(line, play = false) {
    cancelAnimationFrame(frame);
    replay = line;
    const tea = teas[line.base];
    const options = {base:line.base};
    $('scene-name').textContent = tea.name;
    $('brew-details').textContent = [...line.spices,line.sweet].join(' · ');
    $('progress').value = 0;
    $('phase').textContent = 'Ready to brew';
    $('brew').textContent = 'Play brew';
    scene({...options,progress:1,playing:false});
    if (!play) return;
    const start = performance.now();
    function update(now) {
      const progress = Math.min(1,(now-start)/10000);
      const step = tea.steps[Math.min(3,Math.floor(progress*4))];
      const caption = progress === 1 ? 'Your tea is ready' : step;
      if ($('phase').textContent !== caption) $('phase').textContent = caption;
      $('progress').value = progress;
      scene({...options,progress,playing:progress < 1});
      if (progress < 1) frame = requestAnimationFrame(update);
      else $('brew').textContent = 'Replay brew';
    }
    frame = requestAnimationFrame(update);
  }
  function refreshPrice() {
    const line = selected();
    $('price').textContent = money(unitPrice(line));
    const stock = catalog.get(line.base)?.stock;
    $('availability').textContent = stock === undefined ? 'Live stock unavailable' : stock ? `${stock} packs available` : 'Sold out';
    $('blend').querySelector('.primary').disabled = stock === 0;
  }
  function persist() {
    requestId = crypto.randomUUID();
    localStorage.setItem('chai-request',requestId);
    localStorage.setItem('chai-bag',JSON.stringify(cart));
    count();
  }
  function count() {
    $('count').textContent = cart.reduce((sum,line)=>sum+line.qty,0);
  }
  $('brew').onclick = () => preview(replay,true);
  $('blend').onchange = event => {
    refreshPrice();
    const live = event.target.id !== 'cadence' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    preview(selected(),live);
  };
  $('blend').onsubmit = event => {
    event.preventDefault();
    const line = selected();
    const existing = cart.find(item => JSON.stringify({...item,qty:1}) === JSON.stringify(line));
    if (existing && existing.qty < 10) existing.qty++;
    else if (!existing && cart.length < 20) cart.push(line);
    else { $('availability').textContent = 'Your bag has reached the order limit.'; return; }
    persist();
    showBag();
  };

  function open(title) {
    $('dialog-title').textContent = title;
    $('message').textContent = '';
    $('panel').replaceChildren();
    if (!$('drawer').open) $('drawer').showModal();
    return $('panel');
  }
  function describe(line) {
    return [...line.spices,line.sweet,line.frequency].join(' · ');
  }
  function brewFromDialog(line) {
    $('drawer').close();
    $('builder').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    preview(line,true);
  }
  function showBag() {
    const panel = open('Your bag');
    if (!cart.length) { panel.append(element('p','Your bag is empty.')); return; }
    for (const [index,line] of cart.entries()) {
      const row = element('div','');
      row.className = 'line';
      const quantity = document.createElement('select');
      quantity.setAttribute('aria-label',`Quantity for ${teas[line.base].name}`);
      for (let n=1;n<=10;n++) quantity.add(new Option(`Quantity: ${n}`,n,n===line.qty,n===line.qty));
      quantity.onchange = () => { line.qty = Number(quantity.value); persist(); showBag(); };
      row.append(element('strong',teas[line.base].name),element('p',describe(line)),element('p',money(line.qty*unitPrice(line))),quantity,
        button('Remove',()=>{cart.splice(index,1);persist();showBag();}),button('Watch brew',()=>brewFromDialog(line)));
      panel.append(row);
    }
    panel.append(element('p',`Total: ${money(cart.reduce((sum,line)=>sum+line.qty*unitPrice(line),0))}`));
    const form = document.createElement('form');
    const address = Object.assign(document.createElement('textarea'),{required:true,minLength:12,maxLength:500,autocomplete:'street-address'});
    const label = element('label','Delivery address');
    label.append(address);
    const submit = element('button','Place order · cash on delivery');
    submit.className = 'primary';
    form.append(label,submit,button('Sign in or create an account',showAccount));
    form.onsubmit = async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        const order = await api('checkout',{lines:cart,address:address.value,requestId});
        cart = [];
        persist();
        open('Order received').append(element('p',`Order #${order.id} · ${money(order.total)}`),button('View order history',showAccount));
        loadCatalog();
      } catch (error) {
        $('message').textContent = error.message;
      } finally {
        submit.disabled = false;
      }
    };
    panel.append(form);
  }
  async function showAccount() {
    const panel = open('Your account');
    panel.append(element('p','Loading account…'));
    try {
      const account = await api('account');
      if ($('dialog-title').textContent !== 'Your account') return;
      panel.replaceChildren();
      if (!account.email) {
        const form = document.createElement('form');
        for (const [name,type] of [['Email','email'],['Password','password']]) {
          const label = element('label',name);
          const input = Object.assign(document.createElement('input'),{type,name:type,required:true,
            autocomplete:type==='email'?'email':'current-password'});
          if(type==='password') { input.minLength=10; input.maxLength=128; }
          label.append(input);
          form.append(label);
        }
        for (const [action,label] of [['login','Sign in'],['signup','Create account']]) {
          const submit = element('button',label);
          submit.value = action;
          form.append(submit);
        }
        form.onsubmit = async event => {
          event.preventDefault();
          const submit = event.submitter;
          if (submit) submit.disabled = true;
          try {
            await api(submit?.value || 'login',Object.fromEntries(new FormData(form)));
            if (cart.length) showBag(); else showAccount();
          } catch (error) { $('message').textContent = error.message; }
          finally { if (submit) submit.disabled = false; }
        };
        panel.append(form);
        return;
      }
      panel.append(element('p',account.email),button('Sign out',async()=>{
        try { await api('logout',{}); showAccount(); }
        catch (error) { $('message').textContent = error.message; }
      }),element('h3','Order history'));
      if (!account.orders.length) panel.append(element('p','You haven’t placed an order yet.'));
      for (const order of account.orders) {
        const row = element('div','');
        row.className = 'line';
        row.append(element('strong',`Order #${order.id} · ${money(order.total)}`));
        for (const blend of order.blends) {
          row.append(element('p',`${blend.qty} × ${blend.name} · ${describe(blend)}`),
            button(`Watch ${blend.name} brew`,()=>brewFromDialog(blend)));
        }
        panel.append(row);
      }
    } catch (error) {
      panel.replaceChildren(element('p',error.message));
    }
  }
  $('bag').onclick = showBag;
  $('account').onclick = showAccount;
  $('close').onclick = () => $('drawer').close();
  count();
  preview(selected());
  refreshPrice();
  loadCatalog();
}
