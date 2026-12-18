/* Общие части: шапка, подвал, корзина, избранное, поиск, быстрый просмотр, cookie, «наверх».
   WP: шапка/подвал — Template Parts, корзина — WooCommerce Mini-Cart, поиск — Product Search, избранное — плагин Wishlist */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fmt = n => Math.round(n).toLocaleString('ru-RU') + ' ₽';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const plural = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? f[2] : b > 1 && b < 5 ? f[1] : b === 1 ? f[0] : f[2]; };
const byId = id => PRODUCTS.find(p => p.id === +id);
const src = p => `media/${p.img}.jpg`;
const unit = (p, size = 'M') => Math.round(p.price * (SIZES[size] || SIZES.M).m / 10) * 10;
const unitOld = (p, size = 'M') => p.old ? Math.round(p.old * (SIZES[size] || SIZES.M).m / 10) * 10 : 0;
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

const P = {
  heart: '<path d="M12 20s-7-4.6-9-9.2C1.8 7.4 4 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3 0 5.2 2.9 4 6.3-2 4.6-9 9.2-9 9.2z"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19c3-5 6-8 10-10"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.8l-5.4 3 1.1-6.1L3.2 9.4l6.1-.8z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  gift: '<rect x="3" y="8" width="18" height="4"/><path d="M5 12v8h14v-8M12 8v12M12 8c-2-4-6-3-5 0M12 8c2-4 6-3 5 0"/>'
};
const icons = (r = document) => $$('[data-ico]', r).forEach(e => { if (!e.firstChild) e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${P[e.dataset.ico]}</svg>`; });

/* ---------- корзина ---------- */
const PROMO = {FLORA10: .1};
const Cart = {
  items: store.get('cart2', []).filter(i => byId(i.id)).map(i => ({id: +i.id, q: Math.max(1, +i.q || 1), size: i.size || 'M'})),
  save() { store.set('cart2', this.items); document.dispatchEvent(new Event('cartchange')); },
  find(id, size) { return this.items.find(i => i.id === +id && i.size === size); },
  add(id, q = 1, size = 'M') { const i = this.find(id, size); i ? i.q += q : this.items.push({id: +id, q, size}); this.save(); },
  setQ(id, size, d) { const i = this.find(id, size); if (!i) return; i.q += d; if (i.q < 1) this.remove(id, size); else this.save(); },
  remove(id, size) { this.items = this.items.filter(i => !(i.id === +id && i.size === size)); this.save(); },
  clear() { this.items = []; this.save(); },
  count() { return this.items.reduce((s, i) => s + i.q, 0); },
  sub() { return this.items.reduce((s, i) => s + i.q * unit(byId(i.id), i.size), 0); },
  promo() { return store.get('promo2', ''); },
  /* итоги: скидка по промокоду, доставка бесплатно от 5000 ₽, срочная доставка +250 ₽ */
  calc(express) {
    const sub = this.sub(), disc = PROMO[this.promo()] ? Math.round(sub * PROMO[this.promo()]) : 0, after = sub - disc;
    const ship = !sub ? 0 : after >= 5000 ? 0 : 350, fast = sub && express ? 250 : 0;
    return {sub, disc, after, ship, fast, total: after + ship + fast};
  }
};
const sizeLabel = s => (SIZES[s] || SIZES.M).label;
const lineName = i => `${byId(i.id).name}, ${sizeLabel(i.size)}`;

/* ---------- избранное ---------- */
const Fav = {
  ids: store.get('fav2', []).filter(byId),
  has(id) { return this.ids.includes(+id); },
  toggle(id) { id = +id; this.has(id) ? this.ids = this.ids.filter(x => x !== id) : this.ids.push(id); store.set('fav2', this.ids); document.dispatchEvent(new Event('favchange')); return this.has(id); }
};

/* ---------- карточка товара ---------- */
const card = p => `<li><article class="product"><div class="pic">${p.badge ? `<span class="badge">${p.badge}</span>` : ''}<span class="stock ${p.out ? 'out' : ''}">${p.out ? 'Нет в наличии' : 'В наличии'}</span>
<button class="fv ${Fav.has(p.id) ? 'on' : ''}" data-fav="${p.id}" aria-pressed="${Fav.has(p.id)}" aria-label="В избранное: ${esc(p.name)}"><span data-ico="heart"></span></button>
<button class="qv" data-qv="${p.id}" aria-label="Быстрый просмотр: ${esc(p.name)}"><span data-ico="eye"></span></button>
<a href="product.html?id=${p.id}" tabindex="-1" aria-hidden="true"><img loading="lazy" src="${src(p)}" alt=""></a><button class="qa" data-id="${p.id}" ${p.out ? 'disabled' : ''}>В корзину</button></div>
<div class="pi"><small>${p.cat}</small><h3><a href="product.html?id=${p.id}">${p.name}</a></h3><div class="pr">${fmt(p.price)}${p.old ? `<s>${fmt(p.old)}</s>` : ''}<em>доставка 2 ч</em></div></div></article></li>`;
const renderCards = (el, list) => { el.innerHTML = list.map(card).join(''); icons(el); revealInit(el); };

/* ---------- каркас страницы ---------- */
const NAV = [['Каталог', 'catalog.html'], ['Акции', 'sale.html'], ['Блог', 'blog.html'], ['О нас', 'about.html'], ['Доставка', 'delivery.html'], ['Контакты', 'contacts.html']];
const here = (location.pathname.split('/').pop() || 'index.html');
const tk = ['Доставка за 2 часа', 'Бесплатная открытка', 'Свежие цветы с плантаций', 'Скидка 10% на первый заказ'];

document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#main">К содержимому</a>
<!-- WP: Header (часть шаблона). Меню — Navigation, корзина/аккаунт/поиск — блоки WooCommerce -->
<div class="ticker" aria-hidden="true"><div>${tk.map(t => `<span>${t}</span><span><b>✿</b></span>`).join('').repeat(6)}</div></div>
<header class="header" id="header">
  <nav class="nav-l" id="menu" aria-label="Основное меню">${NAV.map(([t, h]) => `<a href="${h}" ${h === here ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  <a class="logo" href="index.html">Atelier <i>Flora</i></a>
  <div class="tools">
    <a class="phone" href="tel:+79227001659">+7 (922) 700-16-59</a>
    <button class="ib" id="searchBtn" aria-label="Поиск"><span data-ico="search"></span></button>
    <a class="ib" href="account.html" aria-label="Личный кабинет"><span data-ico="user"></span></a>
    <a class="ib cart" href="favorites.html" aria-label="Избранное"><span data-ico="heart"></span><b id="favCount">0</b></a>
    <button class="ib cart" id="cartBtn" aria-label="Корзина"><span data-ico="bag"></span><b id="cartCount">0</b></button>
    <button class="ib burger" id="burger" aria-label="Меню" aria-expanded="false"><span></span></button>
  </div>
</header>`);
const mainEl = $('main'); if (mainEl) { if (!mainEl.id) mainEl.id = 'main'; mainEl.tabIndex = -1; $('.skip').href = '#' + mainEl.id; }

document.body.insertAdjacentHTML('beforeend', `
<!-- WP: Footer -->
<footer class="footer">
  <div class="wrap fg">
    <div><a class="logo" href="index.html">Atelier <i>Flora</i></a><p>Челябинск, ул. Советская, 36а<br>ежедневно 8:00–20:00<br><a class="plain" href="tel:+79227001659">+7 (922) 700-16-59</a></p></div>
    <div><h5>Магазин</h5><a href="catalog.html">Каталог</a><a href="sale.html">Акции</a><a href="catalog.html?sort=new">Новинки</a><a href="blog.html">Блог</a></div>
    <div><h5>Клиентам</h5><a href="delivery.html">Доставка и возврат</a><a href="about.html">О нас</a><a href="contacts.html">Контакты</a><a href="account.html">Личный кабинет</a></div>
  </div>
  <div class="wrap credits"><details><summary>Источники фото и видео (Wikimedia Commons)</summary><ul id="credits"></ul></details><p>Демо-макет. Цены, товары и тексты условные.</p></div>
</footer>
<div class="overlay" id="overlay"></div>
<aside class="drawer" id="drawer" aria-label="Корзина" aria-hidden="true"><div class="dh"><h3>Корзина</h3><button id="closeCart" aria-label="Закрыть">×</button></div><div class="db" id="cartItems"></div>
<div class="df"><div class="total"><span>Итого</span><b id="cartTotal">0 ₽</b></div><a class="btn full" id="checkout" href="checkout.html">Оформить заказ</a><a class="alink" href="cart.html">Открыть корзину</a></div></aside>
<div class="search" id="search" role="dialog" aria-modal="true" aria-label="Поиск по каталогу" hidden>
  <div class="search-in"><form id="searchForm" role="search"><span data-ico="search"></span><input id="searchInput" type="search" placeholder="Найти букет: розы, пионы, свадебный…" autocomplete="off" aria-label="Поиск"><button class="btn sm">Найти</button><button type="button" class="x" id="searchClose" aria-label="Закрыть">×</button></form><ul id="suggest"></ul></div>
</div>
<div class="modal" id="qvModal" role="dialog" aria-modal="true" aria-label="Быстрый просмотр" hidden><div class="modal-box" id="qvBox"></div></div>
<div class="cookie" id="cookie" hidden><p>Мы используем cookie, чтобы корзина и избранное работали корректно. <a href="delivery.html#faq">Подробнее</a></p><button class="btn sm" id="cookieOk">Хорошо</button></div>
<button class="totop" id="totop" aria-label="Наверх" hidden><span data-ico="up"></span></button>
<div class="toast" id="toast" role="status" aria-live="polite"></div>`);
icons();

const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2400); };
const bump = () => { const c = $('#cartBtn'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); };

/* корзина-drawer */
function renderCart() {
  $('#cartCount').textContent = Cart.count();
  $('#cartItems').innerHTML = Cart.items.length ? Cart.items.map(i => { const p = byId(i.id);
    return `<div class="item"><img src="${src(p)}" alt=""><div><h4><a href="product.html?id=${p.id}">${p.name}</a></h4><small>Размер ${sizeLabel(i.size)} · ${fmt(unit(p, i.size))}</small><div class="qty"><button data-d="-1" data-id="${p.id}" data-s="${i.size}" aria-label="Меньше">−</button><span>${i.q}</span><button data-d="1" data-id="${p.id}" data-s="${i.size}" aria-label="Больше">+</button></div></div><button class="rm" data-rm="${p.id}" data-s="${i.size}" aria-label="Убрать ${p.name}">×</button></div>`; }).join('')
    : '<div class="empty"><span data-ico="bag"></span><p>Корзина пока пуста</p><a class="btn sm" href="catalog.html">Выбрать букет</a></div>';
  icons($('#cartItems'));
  $('#cartTotal').textContent = fmt(Cart.sub());
  $('#checkout').classList.toggle('dis', !Cart.items.length);
}
document.addEventListener('cartchange', renderCart);
const setOpen = (o) => { document.body.classList.toggle('open', o); $('#drawer').setAttribute('aria-hidden', !o); if (o) $('#closeCart').focus(); };
$('#cartBtn').onclick = () => setOpen(true);
$('#closeCart').onclick = $('#overlay').onclick = () => setOpen(false);
$('#checkout').onclick = e => { if (!Cart.items.length) { e.preventDefault(); toast('Добавьте букет в корзину'); } };
$('#cartItems').onclick = e => {
  const d = e.target.dataset;
  if (d.d) Cart.setQ(d.id, d.s, +d.d);
  if (d.rm) Cart.remove(d.rm, d.s);
};

/* избранное */
function renderFav() { $('#favCount').textContent = Fav.ids.length; $('#favCount').hidden = !Fav.ids.length; $$('[data-fav]').forEach(b => { const on = Fav.has(b.dataset.fav); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
document.addEventListener('favchange', renderFav);

/* глобальные клики по карточкам */
document.addEventListener('click', e => {
  const q = e.target.closest('.qa');
  if (q) { Cart.add(q.dataset.id, 1, 'M'); bump(); toast('Добавлено в корзину'); return; }
  const f = e.target.closest('[data-fav]');
  if (f) { toast(Fav.toggle(f.dataset.fav) ? 'Добавлено в избранное' : 'Убрано из избранного'); return; }
  const v = e.target.closest('[data-qv]');
  if (v) openQV(v.dataset.qv, v);
});

/* быстрый просмотр */
let qvFrom = null;
function openQV(id, from) {
  const p = byId(id); qvFrom = from; let size = 'M';
  $('#qvBox').innerHTML = `<button class="x" id="qvClose" aria-label="Закрыть">×</button><div class="qv-pic"><img src="${src(p)}" alt="${esc(p.name)}"></div><div class="qv-info"><small class="muted">${p.cat}</small><h3>${p.name}</h3>
  <div class="pr big"><span id="qvPrice">${fmt(unit(p))}</span>${p.old ? `<s id="qvOld">${fmt(p.old)}</s>` : ''}</div><p class="muted">${p.desc}</p>
  <div class="sizes" role="radiogroup" aria-label="Размер">${Object.entries(SIZES).map(([k, s]) => `<button type="button" role="radio" class="size ${k === 'M' ? 'on' : ''}" aria-checked="${k === 'M'}" data-size="${k}">${s.label}<small>${s.note}</small></button>`).join('')}</div>
  <div class="qv-act"><button class="btn" id="qvAdd" ${p.out ? 'disabled' : ''}>${p.out ? 'Нет в наличии' : 'В корзину'}</button><a class="btn ghost" href="product.html?id=${p.id}">Подробнее</a></div></div>`;
  $('#qvModal').hidden = false; document.body.classList.add('lock'); $('#qvClose').focus();
  $('#qvBox').onclick = e => {
    const s = e.target.closest('[data-size]');
    if (s) { size = s.dataset.size; $$('.size', $('#qvBox')).forEach(b => { b.classList.toggle('on', b === s); b.setAttribute('aria-checked', b === s); }); $('#qvPrice').textContent = fmt(unit(p, size)); if (p.old) $('#qvOld').textContent = fmt(unitOld(p, size)); }
    if (e.target.id === 'qvAdd') { Cart.add(p.id, 1, size); bump(); closeQV(); toast('Добавлено в корзину'); }
    if (e.target.id === 'qvClose') closeQV();
  };
}
function closeQV() { $('#qvModal').hidden = true; document.body.classList.remove('lock'); qvFrom && qvFrom.focus && qvFrom.focus(); }
$('#qvModal').onclick = e => { if (e.target.id === 'qvModal') closeQV(); };

/* поиск */
const searchIn = q => { q = q.trim().toLowerCase(); return q ? PRODUCTS.filter(p => (p.name + ' ' + p.cat + ' ' + p.comp.join(' ')).toLowerCase().includes(q)) : []; };
function openSearch() { $('#search').hidden = false; document.body.classList.add('lock'); $('#searchInput').focus(); drawSuggest(); }
function closeSearch() { $('#search').hidden = true; document.body.classList.remove('lock'); }
function drawSuggest() {
  const q = $('#searchInput').value, r = searchIn(q).slice(0, 5);
  $('#suggest').innerHTML = !q.trim() ? `<li class="hint">Популярное: ${['Розы', 'Пионы', 'Тюльпаны', 'Свадебные'].map(c => `<a href="catalog.html?cat=${c}">${c}</a>`).join('')}</li>`
    : r.length ? r.map(p => `<li><a href="product.html?id=${p.id}"><img src="${src(p)}" alt=""><span>${p.name}<small>${p.cat}</small></span><b>${fmt(p.price)}</b></a></li>`).join('') + `<li class="hint"><a href="catalog.html?q=${encodeURIComponent(q.trim())}">Все результаты по запросу «${esc(q.trim())}»</a></li>`
    : `<li class="hint">Ничего не найдено. <a href="catalog.html">Открыть весь каталог</a></li>`;
}
$('#searchBtn').onclick = openSearch; $('#searchClose').onclick = closeSearch;
$('#searchInput').oninput = drawSuggest;
$('#search').onclick = e => { if (e.target.id === 'search') closeSearch(); };
$('#searchForm').onsubmit = e => { e.preventDefault(); const q = $('#searchInput').value.trim(); location.href = q ? 'catalog.html?q=' + encodeURIComponent(q) : 'catalog.html'; };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#qvModal').hidden) closeQV(); if (!$('#search').hidden) closeSearch(); setOpen(false); }
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $('#search').hidden) { e.preventDefault(); openSearch(); }
});

/* меню, cookie, «наверх» */
$('#burger').onclick = () => { const h = $('#header').classList.toggle('menu-open'); $('#burger').setAttribute('aria-expanded', h); };
$('#menu').onclick = () => $('#header').classList.remove('menu-open');
if (!store.get('cookie2', false)) $('#cookie').hidden = false;
$('#cookieOk').onclick = () => { store.set('cookie2', true); $('#cookie').hidden = true; };
const tt = $('#totop'); tt.onclick = () => scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
addEventListener('scroll', () => { tt.hidden = scrollY < 700; }, {passive: true});

/* появление блоков */
const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), {threshold: .12});
function revealInit(r = document) { $$('.reveal:not(.in)', r).forEach(el => io.observe(el)); }
if (matchMedia('(prefers-reduced-motion:reduce)').matches) $$('video').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });

/* таймер распродажи: конец текущих суток + 2 дня */
function countdown(sel) {
  const el = $(sel); if (!el) return;
  const end = new Date(); end.setHours(23, 59, 59, 0); end.setDate(end.getDate() + 2);
  const b = $$('b', el), pad = n => String(n).padStart(2, '0');
  (function tick() {
    const s = Math.max(0, Math.floor((end - Date.now()) / 1000));
    [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60].forEach((v, i) => b[i].textContent = pad(v));
    setTimeout(tick, 1000);
  })();
}

/* источники медиа */
fetch('media/credits.json').then(r => r.json()).then(c => {
  $('#credits').innerHTML = c.map(x => `<li><a href="${x.page}" target="_blank" rel="noopener">${x.title}</a> — ${x.author || 'автор не указан'}, ${x.lic}</li>`).join('');
}).catch(() => { $('#credits').innerHTML = '<li>Список источников временно недоступен.</li>'; });

renderCart(); renderFav(); revealInit();
document.addEventListener('cartchange', () => { if (!$('#drawer').classList.contains('x')) bump(); });
