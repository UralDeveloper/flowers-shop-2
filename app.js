const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmt = n => n.toLocaleString('ru-RU') + ' ₽';
const P = {
  heart: '<path d="M12 20s-7-4.6-9-9.2C1.8 7.4 4 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3 0 5.2 2.9 4 6.3-2 4.6-9 9.2-9 9.2z"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19c3-5 6-8 10-10"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.8l-5.4 3 1.1-6.1L3.2 9.4l6.1-.8z"/>'
};
$$('[data-ico]').forEach(e => { e.innerHTML = `<svg viewBox="0 0 24 24">${P[e.dataset.ico]}</svg>`; });

const PRODUCTS = [
  {id:1, name:'Алая страсть', cat:'Розы', old:5200, price:4420, img:'red-rose', badge:'-15%'},
  {id:2, name:'Пастельные розы', cat:'Розы', price:6400, img:'pastel-roses'},
  {id:3, name:'Оранжевое солнце', cat:'Розы', old:4800, price:3900, img:'orange-roses', badge:'-19%'},
  {id:4, name:'Коралловая роза', cat:'Розы', price:2900, img:'coral-rose'},
  {id:5, name:'Розовый вальс', cat:'Микс', old:5900, price:4720, img:'pink-bouquet', badge:'-20%'},
  {id:6, name:'Пионовый рай', cat:'Пионы', old:8200, price:6642, img:'peony-vase', badge:'-19%'},
  {id:7, name:'Белый пион', cat:'Пионы', price:3900, img:'white-peony', out:true},
  {id:8, name:'Пионы и георгины', cat:'Микс', price:7400, img:'dahlia-peony'},
  {id:9, name:'Тюльпановый микс', cat:'Тюльпаны', old:3200, price:2560, img:'tulips-mix', badge:'-20%'},
  {id:10, name:'Белые тюльпаны', cat:'Тюльпаны', price:2800, img:'white-tulips'},
  {id:11, name:'Нежная гортензия', cat:'Композиции', price:6900, img:'hydrangea'},
  {id:12, name:'Полевой микс', cat:'Микс', price:3600, img:'wildflowers'},
  {id:13, name:'Букет невесты', cat:'Свадебные', price:9800, img:'bridal'}
];
const byId = id => PRODUCTS.find(p => p.id === id);
const src = p => `media/${p.img}.jpg`;
const card = p => `<li><article class="product"><div class="pic">${p.badge ? `<span class="badge">${p.badge}</span>` : ''}<span class="stock ${p.out ? 'out' : ''}">${p.out ? 'Нет в наличии' : 'В наличии'}</span><img loading="lazy" src="${src(p)}" alt="${p.name}"><button class="qa" data-id="${p.id}" ${p.out ? 'disabled' : ''}>В корзину</button></div><div class="pi"><small>${p.cat}</small><h3>${p.name}</h3><div class="pr">${fmt(p.price)}${p.old ? `<s>${fmt(p.old)}</s>` : ''}<em>доставка 2 ч</em></div></div></article></li>`;

/* бегущая строка, плитки, галерея */
const tk = ['Доставка за 2 часа', 'Бесплатная открытка', 'Свежие цветы с плантаций', 'Скидка 10% на первый заказ'];
$('#tk').innerHTML = tk.map(t => `<span>${t}</span><span><b>✿</b></span>`).join('').repeat(6);
const BENTO = [['Розы', 'red-rose'], ['Пионы', 'peonies'], ['Тюльпаны', 'tulips-mix'], ['Свадебные', 'bridal'], ['Композиции', 'hydrangea'], ['Подарочные наборы', 'orange-roses']];
$('#bento').innerHTML = BENTO.map(([t, i]) => `<article class="tile reveal" data-cat="${t}"><img loading="lazy" src="media/${i}.jpg" alt="${t}"><span>→</span><div style="position:relative;z-index:1"><h3>${t}</h3></div></article>`).join('');
$('#gal').innerHTML = ['peonies', 'wildflowers', 'tulips-mix', 'pink-bouquet', 'orange-roses', 'white-tulips', 'hydrangea', 'coral-rose'].map(n => `<img loading="lazy" src="media/${n}.jpg" alt="">`).join('').repeat(2);

/* каталог */
const CATS = ['Все', 'Розы', 'Пионы', 'Тюльпаны', 'Микс'];
let cat = 'Все';
function grid() {
  $('#tabs').innerHTML = CATS.map(c => `<button class="tab ${c === cat ? 'on' : ''}" data-c="${c}">${c}</button>`).join('');
  $('#grid').innerHTML = PRODUCTS.filter(p => cat === 'Все' || p.cat === cat).slice(0, 8).map(card).join('');
}
grid();
$('#tabs').onclick = e => { const c = e.target.dataset.c; if (c) { cat = c; grid(); } };
$('#bento').onclick = e => {
  const t = e.target.closest('.tile'); if (!t) return;
  cat = CATS.includes(t.dataset.cat) ? t.dataset.cat : 'Все';
  grid(); $('#catalog').scrollIntoView({behavior: 'smooth'});
};
$('#saleGrid').innerHTML = PRODUCTS.filter(p => p.old).slice(0, 4).map(card).join('');
$('#rail').innerHTML = [12, 10, 11, 7, 8, 3].map(i => card(PRODUCTS[i])).join('');
$$('.arrows button').forEach(b => b.onclick = () => $('#rail').scrollBy({left: +b.dataset.d * 290, behavior: 'smooth'}));

/* корзина */
let cart = JSON.parse(localStorage.getItem('cart2') || '[]');
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2200); };
function renderCart() {
  $('#cartCount').textContent = cart.reduce((s, i) => s + i.q, 0);
  $('#cartItems').innerHTML = cart.length ? cart.map(i => { const p = byId(i.id); return `<div class="item"><img src="${src(p)}" alt=""><div><h4>${p.name}</h4><small>${fmt(p.price)}</small><div class="qty"><button data-d="-1" data-id="${p.id}">−</button><span>${i.q}</span><button data-d="1" data-id="${p.id}">+</button></div></div><button class="rm" data-rm="${p.id}" aria-label="Убрать">×</button></div>`; }).join('') : '<p class="empty">Корзина пуста</p>';
  $('#cartTotal').textContent = fmt(cart.reduce((s, i) => s + i.q * byId(i.id).price, 0));
  localStorage.setItem('cart2', JSON.stringify(cart));
}
document.addEventListener('click', e => {
  const b = e.target.closest('.qa'); if (!b) return;
  const id = +b.dataset.id, i = cart.find(x => x.id === id);
  i ? i.q++ : cart.push({id, q: 1}); renderCart();
  const c = $('#cartBtn'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  toast('Добавлено в корзину');
});
$('#cartItems').onclick = e => {
  const d = e.target.dataset;
  if (d.d) { const i = cart.find(x => x.id == d.id); i.q += +d.d; if (i.q < 1) cart = cart.filter(x => x !== i); renderCart(); }
  if (d.rm) { cart = cart.filter(x => x.id != d.rm); renderCart(); }
};
const openCart = o => document.body.classList.toggle('open', o);
$('#cartBtn').onclick = () => openCart(true);
$('#closeCart').onclick = $('#overlay').onclick = () => openCart(false);
$('#checkout').onclick = () => { if (!cart.length) return toast('Добавьте букет в корзину'); openCart(false); toast('Оформление заказа — на следующем этапе'); };
$('#burger').onclick = () => $('#header').classList.toggle('menu-open');
$('#menu').onclick = () => $('#header').classList.remove('menu-open');
$('#check').onsubmit = e => { e.preventDefault(); toast('Доставим! Время — в течение 2 часов'); };
$('#leadForm').onsubmit = e => { e.preventDefault(); $('#note').textContent = 'Спасибо! Перезвоним в течение 15 минут.'; e.target.reset(); };
renderCart();

/* таймер распродажи: конец текущих суток + 2 дня */
const end = new Date(); end.setHours(23, 59, 59, 0); end.setDate(end.getDate() + 2);
const pad = n => String(n).padStart(2, '0');
(function tick() {
  const s = Math.max(0, Math.floor((end - Date.now()) / 1000)), b = $$('#count b');
  [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60].forEach((v, i) => b[i].textContent = pad(v));
  setTimeout(tick, 1000);
})();

/* появление */
const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), {threshold: .12});
$$('.reveal').forEach(el => io.observe(el));

/* источники медиа */
fetch('media/credits.json').then(r => r.json()).then(c => {
  $('#credits').innerHTML = c.map(x => `<li><a href="${x.page}" target="_blank" rel="noopener">${x.title}</a> — ${x.author || 'автор не указан'}, ${x.lic}</li>`).join('');
}).catch(() => {});
