import {copy, products} from './catalog.js';

const languages = ['de', 'en', 'vi'];
const categories = ['noodles', 'rice', 'snacks', 'seasoning'];
const sorts = ['recommended', 'low', 'high'];
const byId = new Map(products.map(product => [product.id, product]));
const main = document.querySelector('main');
const header = document.querySelector('header');
const toast = document.querySelector('#toast');
const shipping = 490;
const maxQuantity = 99;
let toastTimer;
let detailQuantity = 1;

function read(storage, key, fallback) {
  try { return JSON.parse(window[storage].getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function save(storage, key, value) {
  try { window[storage].setItem(key, JSON.stringify(value)); }
  catch { /* The demo still works in memory. */ }
}

let language = read('localStorage', 'asia-moin-language', 'de');
if (!languages.includes(language)) language = 'de';
const storedCart = read('localStorage', 'asia-moin-cart', {});
let cart = Object.fromEntries(products.flatMap(({id}) => {
  const quantity = storedCart[id];
  return Number.isInteger(quantity) && quantity > 0 ? [[id, Math.min(maxQuantity, quantity)]] : [];
}));
let order = read('sessionStorage', 'asia-moin-order', null);

const localized = values => values[languages.indexOf(language)];
const t = key => localized(copy[key]);
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));
const money = cents => new Intl.NumberFormat({de:'de-DE', en:'en-IE', vi:'vi-VN'}[language], {style:'currency', currency:'EUR'}).format(cents / 100);
const name = product => localized(product.name);
const items = () => products.filter(product => cart[product.id] > 0);
const subtotal = () => items().reduce((sum, product) => sum + product.cents * cart[product.id], 0);
const count = () => Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
const paths = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/>',
  cart: '<path d="M4 8h16l1 13H3L4 8Zm4 0V6a4 4 0 1 1 8 0v2"/>',
  noodles: '<path d="M3 12h18a9 9 0 0 1-18 0Zm6 9h6M7 8 20 3M10 9l11-3"/>',
  rice: '<path d="M4 12h16a8 8 0 0 1-16 0Zm5 8h6M6 12a6 6 0 0 1 12 0M10 9l1 1m3-2 1 1"/>',
  snacks: '<path d="M6 8 4 4h16l-2 4v8l2 4H4l2-4V8Z"/><circle cx="12" cy="12" r="2"/>',
  seasoning: '<path d="M8 3h8v4H8zm1 4-3 4v9h12v-9l-3-4M6 13h12M6 17h12"/>'
};
const icon = key => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[key] + '</svg>';
const link = (url, label, style = 'button') => '<a class="' + style + '" href="' + url + '">' + label + '</a>';
const picture = product => '<img src="assets/' + product.id + '.jpg" alt="' + esc(name(product)) + '" decoding="async">';
const productUrl = product => '#/product/' + product.id;

function catalogUrl({category, q, sort} = {}) {
  const query = new URLSearchParams();
  if (category && categories.includes(category)) query.set('category', category);
  if (q) query.set('q', q);
  if (sort && sort !== 'recommended' && sorts.includes(sort)) query.set('sort', sort);
  return '#/shop' + (query.size ? '?' + query : '');
}

function route() {
  const [path, query] = (location.hash.slice(1) || '/').split('?');
  return {path, params: new URLSearchParams(query)};
}

function go(url) {
  if (location.hash === url) render();
  else location.hash = url;
}

function showHeader(path, params) {
  document.documentElement.lang = language;
  document.querySelector('#banner').textContent = t('demo');
  const nav = [['#/', 'home'], ['#/shop', 'shop'], ...categories.map(category => [catalogUrl({category}), category])];
  header.innerHTML = `
    <div class="wrap mast">
      <a href="#/" class="logo"><img src="assets/logo.png" alt="Asia Moin" width="132" height="52"></a>
      <form id="search" class="search" role="search">
        <input name="q" type="search" maxlength="120" aria-label="${t('search')}" placeholder="${t('search')}" value="${esc(path === '/shop' ? params.get('q') : '')}">
        <button aria-label="${t('search')}">${icon('search')}</button>
      </form>
      <div class="actions">
        <select id="language" aria-label="${t('language')}">
          ${['Deutsch', 'English', 'Tiếng Việt'].map((label, index) => '<option value="' + languages[index] + '"' + (language === languages[index] ? ' selected' : '') + '>' + label + '</option>').join('')}
        </select>
        <a class="cart-link" href="#/cart" aria-label="${t('cart')} (${count()})">${icon('cart')}<span class="cart-label">${t('cart')}</span><span class="count">${count()}</span></a>
      </div>
    </div>
    <nav class="nav" aria-label="${t('category')}"><div class="wrap">${nav.map(([url, key]) => {
      const active = key === 'home' ? path === '/' : path === '/shop' && (params.get('category') || 'shop') === key;
      return '<a href="' + url + '"' + (active ? ' aria-current="page"' : '') + '>' + t(key) + '</a>';
    }).join('')}</div></nav>`;
  document.querySelector('footer').innerHTML = '<div class="wrap"><strong>Asia Moin</strong><p class="muted">' + t('demo') + '</p></div>';
}

function cards(list) {
  return '<div class="grid">' + list.map(product => `
    <article class="card">
      <a class="product-img" href="${productUrl(product)}">${picture(product)}</a>
      <div class="card-body">
        <span class="tag">${t(product.category)}</span>
        <h3><a href="${productUrl(product)}">${esc(name(product))}</a></h3>
        <div class="card-bottom"><span class="price">${money(product.cents)}</span>
          <button class="plus" data-add="${product.id}" aria-label="${t('add')} · ${esc(name(product))}">+</button>
        </div>
      </div>
    </article>`).join('') + '</div>';
}

function home() {
  return `<div class="wrap">
    <section class="hero"><div class="hero-copy"><h1>${t('hero')}</h1><p>${t('intro')}</p>${link('#/shop', t('browse'))}</div>
      <div class="hero-media"><img src="assets/hero.jpg" alt="" fetchpriority="high"></div>
    </section>
    <nav class="category-row" aria-label="${t('category')}">${categories.map(category => '<a class="category" href="' + catalogUrl({category}) + '">' + icon(category) + t(category) + '</a>').join('')}</nav>
    <section><div class="section-head"><h2>${t('featured')}</h2>${link('#/shop', t('shop'), 'under')}</div>${cards(products.slice(0, 4))}</section>
  </div>`;
}

function catalog(params) {
  const q = (params.get('q') || '').trim();
  const category = categories.includes(params.get('category')) ? params.get('category') : '';
  const sort = sorts.includes(params.get('sort')) ? params.get('sort') : 'recommended';
  const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
  const terms = normalize(q).split(/\s+/).filter(Boolean);
  const results = products.filter(product => {
    const haystack = normalize([...product.name, ...copy[product.category]].join(' '));
    return (!category || product.category === category) && terms.every(term => haystack.includes(term));
  });
  if (sort !== 'recommended') results.sort((a, b) => sort === 'low' ? a.cents - b.cents : b.cents - a.cents);
  const option = (value, selected, label) => '<option value="' + value + '"' + (selected === value ? ' selected' : '') + '>' + label + '</option>';
  return `<div class="wrap page"><h1>${t(category || 'shop')}</h1>
    <div class="filters">
      <label>${t('category')}<select id="category">${option('', category, t('shop'))}${categories.map(key => option(key, category, t(key))).join('')}</select></label>
      <label>${t('sort')}<select id="sort">${sorts.map(key => option(key, sort, t(key))).join('')}</select></label>
    </div>
    <p class="muted">${results.length} ${t('results')}${q ? ' · “' + esc(q) + '”' : ''}</p>
    ${results.length ? cards(results) : '<div class="empty"><p>' + t('noResults') + '</p>' + link('#/shop', t('reset')) + '</div>'}
  </div>`;
}

function stepper(id, quantity, min) {
  return `<div class="qty" role="group" aria-label="${t('quantity')}">
    <button data-step="-1" data-item="${id}" aria-label="${t('decrease')}" ${quantity <= min ? 'disabled' : ''}>−</button>
    <span aria-live="polite">${quantity}</span>
    <button data-step="1" data-item="${id}" aria-label="${t('increase')}" ${quantity >= maxQuantity ? 'disabled' : ''}>+</button>
  </div>`;
}

function detail(product) {
  return `<div class="wrap page">
    ${link(catalogUrl({category: product.category}), '‹ ' + t('back'), 'crumb under')}
    <div class="detail"><div class="product-img">${picture(product)}</div>
      <section><p class="tag">${t(product.category)}</p><h1>${esc(name(product))}</h1>
        <p class="price">${money(product.cents)}</p><p>${esc(localized(product.description))}</p>
        <div class="controls">${stepper('detail', detailQuantity, 1)}
          <button class="button red" data-add="${product.id}" data-detail>${t('add')}</button>
        </div>
      </section>
    </div>
  </div>`;
}

function summary(checkout) {
  return `<aside class="panel"><h2>${t('summary')}</h2>
    ${items().map(product => '<p class="summary-line"><span>' + cart[product.id] + ' × ' + esc(name(product)) + '</span><span>' + money(product.cents * cart[product.id]) + '</span></p>').join('')}
    ${checkout ? '<p class="summary-line"><span>' + t('shipping') + '</span><span>' + money(shipping) + '</span></p>' : ''}
    <p class="total"><span>${t('total')}</span><span>${money(subtotal() + (checkout ? shipping : 0))}</span></p>
    ${checkout ? '' : link('#/checkout', t('checkout'), 'button red')}
  </aside>`;
}

function cartPage() {
  return `<div class="wrap page"><h1>${t('cart')}</h1>${count() ? `<div class="columns"><div>
    ${items().map(product => `<article class="line-item">
      <a href="${productUrl(product)}">${picture(product)}</a>
      <div><h3><a href="${productUrl(product)}">${esc(name(product))}</a></h3>
        <span class="muted">${money(product.cents)}</span><br>
        ${stepper(product.id, cart[product.id], 1)}
        <button class="remove" data-remove="${product.id}">${t('remove')}</button>
      </div><strong class="price">${money(product.cents * cart[product.id])}</strong>
    </article>`).join('')}</div>${summary(false)}</div>` : '<div class="empty"><p>' + t('empty') + '</p>' + link('#/shop', t('browse')) + '</div>'}</div>`;
}

const fields = [['customer', 'text'], ['email', 'email'], ['address', 'text'], ['postal', 'text'], ['city', 'text']];
const sample = ['Alex Demo', 'alex@example.com', 'Musterstraße 12', '20095', 'Hamburg'];

function checkoutPage() {
  if (!count()) return cartPage();
  return `<div class="wrap page">${link('#/cart', '‹ ' + t('cart'), 'crumb under')}<h1>${t('checkout')}</h1>
    <div class="columns"><form id="checkout" class="form" autocomplete="off">
      <p class="notice">${t('simulated')}</p><button type="button" class="button line" data-sample>${t('sample')}</button>
      ${fields.map(([key, type]) => '<label>' + t(key) + '<input required maxlength="140" type="' + type + '" id="' + key + '"></label>').join('')}
      <button class="button red">${t('submit')}</button>
    </form>${summary(true)}</div></div>`;
}

function confirmation() {
  if (!order) return missing();
  return `<div class="wrap page"><section class="confirm"><span class="check" aria-hidden="true">✓</span>
    <h1>${t('confirmed')}</h1><p>${t('reference')} <strong>${esc(order.id)}</strong></p>
    <p>${t('total')} <strong>${money(order.total)}</strong></p>${link('#/shop', t('back'))}
  </section></div>`;
}

function missing() {
  return '<div class="wrap page"><h1>' + t('missing') + '</h1>' + link('#/shop', t('back')) + '</div>';
}

function render({headerOnly = false} = {}) {
  const {path, params} = route();
  showHeader(path, params);
  if (headerOnly) return;
  if (path === '/') main.innerHTML = home();
  else if (path === '/shop') main.innerHTML = catalog(params);
  else if (path === '/cart') main.innerHTML = cartPage();
  else if (path === '/checkout') main.innerHTML = checkoutPage();
  else if (path === '/confirmation') main.innerHTML = confirmation();
  else {
    const product = /^\/product\/([^/]+)$/.exec(path);
    main.innerHTML = product && byId.has(product[1]) ? detail(byId.get(product[1])) : missing();
  }
  const heading = main.querySelector('h1');
  document.title = 'Asia Moin | ' + heading.textContent;
}

function setQuantity(id, quantity) {
  if (quantity > 0) cart[id] = Math.min(quantity, maxQuantity);
  else delete cart[id];
  save('localStorage', 'asia-moin-cart', cart);
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const {add, item, step, remove, detail: useDetail, sample: useSample} = button.dataset;
  if (add) {
    setQuantity(add, (cart[add] || 0) + (useDetail === undefined ? 1 : detailQuantity));
    render({headerOnly: true});
    toast.textContent = t('added') + ' · ' + name(byId.get(add));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 2300);
  } else if (step) {
    if (item === 'detail') detailQuantity += Number(step);
    else setQuantity(item, cart[item] + Number(step));
    render();
    const sameStep = main.querySelector('[data-item="' + item + '"][data-step="' + step + '"]:not(:disabled)');
    const otherStep = main.querySelector('[data-item="' + item + '"]:not(:disabled)');
    (sameStep || otherStep || main).focus();
  } else if (remove) {
    setQuantity(remove, 0);
    render();
    (main.querySelector('[data-remove]') || main).focus();
  } else if (useSample !== undefined) {
    fields.forEach(([key], index) => { document.getElementById(key).value = sample[index]; });
  }
});

document.addEventListener('change', event => {
  const {id, value} = event.target;
  if (id === 'language') {
    const form = document.querySelector('#checkout');
    const draft = form ? fields.map(([key]) => document.getElementById(key).value) : null;
    language = value;
    save('localStorage', 'asia-moin-language', language);
    toast.textContent = '';
    render();
    if (draft) fields.forEach(([key], index) => { document.getElementById(key).value = draft[index]; });
    document.getElementById('language').focus();
  } else if (id === 'category' || id === 'sort') {
    go(catalogUrl({category: document.getElementById('category').value, q: route().params.get('q'), sort: document.getElementById('sort').value}));
  }
});

document.addEventListener('submit', event => {
  if (event.target.id === 'search') {
    event.preventDefault();
    go(catalogUrl({q: new FormData(event.target).get('q').trim()}));
  } else if (event.target.id === 'checkout') {
    event.preventDefault();
    if (!count()) return;
    order = {id: 'AM-' + crypto.randomUUID().slice(0, 8).toUpperCase(), total: subtotal() + shipping};
    save('sessionStorage', 'asia-moin-order', order);
    cart = {};
    save('localStorage', 'asia-moin-cart', cart);
    go('#/confirmation');
  }
});

window.addEventListener('hashchange', () => {
  detailQuantity = 1;
  render();
  main.focus({preventScroll: true});
  window.scrollTo(0, 0);
});
render();
