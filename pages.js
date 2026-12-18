/* Внутренние страницы. Страница выбирается по <body data-page>. Общие части — shared.js, данные — data.js */
const PAGES = {};
const params = new URLSearchParams(location.search);
const isoDate = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const SLOTS = ['10:00–12:00', '12:00–14:00', '14:00–16:00', '16:00–18:00', '18:00–20:00'];
const slotOpts = sel => SLOTS.map(s => `<option ${s === sel ? 'selected' : ''}>${s}</option>`).join('');
const emptyState = (ico, title, text, href, btn) => `<div class="empty-state"><span data-ico="${ico}"></span><h3>${title}</h3><p>${text}</p><a class="btn" href="${href}">${btn}</a></div>`;
const stars = r => `<span class="stars" aria-label="Рейтинг ${r} из 5">★★★★★</span> <b>${r}</b>`;
const reviewHTML = r => `<article class="review"><div class="av" aria-hidden="true">${r.name[0]}</div><div><h4>${r.name}</h4><p class="stars" aria-hidden="true">★★★★★</p><p>${r.text}</p></div></article>`;

/* WP: Products (архив WooCommerce) + фильтры по атрибутам и цене */
PAGES.catalog = () => {
  const S = {cat: CATS.includes(params.get('cat')) ? params.get('cat') : '', q: params.get('q') || '', min: '', max: '', stock: false, sale: false, sort: ['new', 'asc', 'desc', 'disc'].includes(params.get('sort')) ? params.get('sort') : 'pop', shown: 8};
  $('#sort').value = S.sort;
  const cnt = c => PRODUCTS.filter(p => !c || p.cat === c).length;
  const filtered = () => {
    let l = PRODUCTS.filter(p => (!S.cat || p.cat === S.cat) && (!S.min || p.price >= +S.min) && (!S.max || p.price <= +S.max) && (!S.stock || !p.out) && (!S.sale || p.old));
    if (S.q) { const ids = searchIn(S.q).map(p => p.id); l = l.filter(p => ids.includes(p.id)); }
    const k = {asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, new: (a, b) => b.id - a.id, disc: (a, b) => (b.old ? 1 - b.price / b.old : 0) - (a.old ? 1 - a.price / a.old : 0)}[S.sort];
    return k ? l.sort(k) : l;
  };
  function draw(url) {
    $('#catList').innerHTML = [''].concat(CATS).map(c => `<button class="chip ${S.cat === c ? 'on' : ''}" data-c="${c}" aria-pressed="${S.cat === c}">${c || 'Все букеты'}<small>${cnt(c)}</small></button>`).join('');
    const l = filtered();
    $('#total').innerHTML = `${l.length ? 'Найдено' : 'Найдено'}: <b>${l.length}</b> ${plural(l.length, ['товар', 'товара', 'товаров'])}`;
    $('#crumbCat').textContent = S.cat || 'Все букеты';
    $('#pageTitle').textContent = S.cat || 'Каталог букетов';
    $('#qChip').innerHTML = S.q ? `<button class="chip on" id="qDrop">Поиск: «${esc(S.q)}» ×</button>` : '';
    renderCards($('#list'), l.slice(0, S.shown));
    $('#none').hidden = !!l.length;
    $('#moreBtn').parentElement.hidden = l.length <= S.shown;
    $('#moreBtn').textContent = `Показать ещё (${Math.min(6, l.length - S.shown)})`;
    if (url) { const u = new URLSearchParams(); if (S.cat) u.set('cat', S.cat); if (S.q) u.set('q', S.q); if (S.sort !== 'pop') u.set('sort', S.sort); history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : '')); }
  }
  const reset = () => { Object.assign(S, {cat: '', q: '', min: '', max: '', stock: false, sale: false, shown: 8}); $('#pMin').value = $('#pMax').value = ''; $('#fStock').checked = $('#fSale').checked = false; draw(1); };
  $('#catList').onclick = e => { const c = e.target.closest('[data-c]'); if (c) { S.cat = c.dataset.c; S.shown = 8; draw(1); } };
  $('#pMin').oninput = e => { S.min = e.target.value; S.shown = 8; draw(); };
  $('#pMax').oninput = e => { S.max = e.target.value; S.shown = 8; draw(); };
  $('#fStock').onchange = e => { S.stock = e.target.checked; S.shown = 8; draw(); };
  $('#fSale').onchange = e => { S.sale = e.target.checked; S.shown = 8; draw(); };
  $('#sort').onchange = e => { S.sort = e.target.value; draw(1); };
  $('#moreBtn').onclick = () => { S.shown += 6; draw(); };
  $('#fReset').onclick = $('#noneReset').onclick = reset;
  $('#qChip').onclick = e => { if (e.target.id === 'qDrop') { S.q = ''; draw(1); } };
  $('#flToggle').onclick = () => { const o = $('#filters').classList.toggle('open'); $('#flToggle').setAttribute('aria-expanded', o); };
  draw();
};

/* WP: Single Product (WooCommerce) — галерея, вариации (размер), поля доставки, вкладки */
PAGES.product = () => {
  const p = byId(params.get('id')), box = $('#pdp');
  if (!p) { $('#crumbName').textContent = 'Товар не найден'; box.innerHTML = emptyState('search', 'Такого букета нет', 'Возможно, он снят с продажи. Посмотрите другие варианты в каталоге.', 'catalog.html', 'Перейти в каталог'); icons(box); $('#recs').remove(); $('#revs').remove(); return; }
  document.title = `${p.name} — Atelier Flora`;
  $('#crumbCat').textContent = p.cat; $('#crumbCat').href = 'catalog.html?cat=' + encodeURIComponent(p.cat); $('#crumbName').textContent = p.name;
  const pics = [p.img].concat(PRODUCTS.filter(x => x !== p && x.cat === p.cat).map(x => x.img), ['peonies', 'wildflowers', 'hydrangea', 'tulips-mix', 'pastel-roses', 'white-tulips'].filter(x => x !== p.img)).filter((v, i, a) => a.indexOf(v) === i).slice(0, 5);
  const saved = store.get('delivery2', {}), today = new Date(), tomorrow = new Date(+today + 864e5);
  let size = 'M';
  box.innerHTML = `<div class="pdp">
  <div class="gallery"><div class="g-main"><img id="gMain" src="media/${pics[0]}.jpg" alt="${esc(p.name)}">${p.badge ? `<span class="badge">${p.badge}</span>` : ''}</div>
  <div class="g-th" role="group" aria-label="Фотографии">${pics.map((n, i) => `<button class="${i ? '' : 'on'}" data-img="${n}" aria-label="Фото ${i + 1}"><img src="media/${n}.jpg" alt=""></button>`).join('')}</div></div>
  <div class="info">
    <p class="eyebrow">${p.cat}</p><h1>${p.name}</h1>
    <p class="rate">${stars(p.rating)} <a href="#revs">${p.reviews} ${plural(p.reviews, ['отзыв', 'отзыва', 'отзывов'])}</a></p>
    <div class="pr big"><span id="price">${fmt(p.price)}</span>${p.old ? `<s id="old">${fmt(p.old)}</s>` : ''}</div>
    <p class="avail ${p.out ? 'out' : ''}">${p.out ? 'Нет в наличии' : 'В наличии · доставка от 2 часов'}</p>
    <p class="lead">${p.desc}</p>
    <fieldset class="fs"><legend>Размер букета</legend><div class="sizes" role="radiogroup">${Object.entries(SIZES).map(([k, s]) => `<button type="button" role="radio" class="size ${k === 'M' ? 'on' : ''}" aria-checked="${k === 'M'}" data-size="${k}">${s.label}<small>${s.note}</small><b>${fmt(unit(p, k))}</b></button>`).join('')}</div></fieldset>
    <fieldset class="fs"><legend>Доставка</legend>
      <label class="chk"><input type="checkbox" id="fast"> Срочно, за 2 часа (+250 ₽)</label>
      <div class="two"><label>Дата<input type="date" id="dDate" min="${isoDate(today)}" value="${saved.date && saved.date >= isoDate(today) ? saved.date : isoDate(tomorrow)}"></label><label>Интервал<select id="dSlot">${slotOpts(saved.slot)}</select></label></div></fieldset>
    <label class="fs"><span>Текст открытки <span class="muted">(бесплатно)</span></span><textarea id="dCard" rows="3" maxlength="200" placeholder="Например: С днём рождения! Ты лучшая.">${esc(saved.card || '')}</textarea><small class="muted"><span id="cardN">0</span>/200</small></label>
    <div class="buy"><button class="btn" id="add" ${p.out ? 'disabled' : ''}>${p.out ? 'Нет в наличии' : 'В корзину'}</button><button class="btn ghost" id="favBtn" aria-pressed="${Fav.has(p.id)}"><span data-ico="heart"></span><span id="favTxt">${Fav.has(p.id) ? 'В избранном' : 'В избранное'}</span></button></div>
    <div class="acc"><details open><summary>Описание</summary><p>${p.desc} Фото готового букета пришлём перед доставкой.</p></details>
    <details><summary>Состав</summary><ul class="ticks small">${p.comp.map(c => `<li>${c}</li>`).join('')}</ul><p>Размеры S и L собираем по тому же рецепту: с меньшим или большим числом цветов.</p></details>
    <details><summary>Уход за букетом</summary><p>${p.care}</p></details>
    <details><summary>Доставка и возврат</summary><p>По Челябинску от 2 часов, бесплатно от 5000 ₽. Если букет вас не устроил, сообщите в течение суток — заменим или вернём деньги. <a class="alink" href="delivery.html">Подробные условия</a></p></details></div>
  </div></div>`;
  icons(box);
  const upd = () => { $('#price').textContent = fmt(unit(p, size)); if (p.old) $('#old').textContent = fmt(unitOld(p, size)); };
  $('.g-th').onclick = e => { const b = e.target.closest('[data-img]'); if (!b) return; $('#gMain').src = `media/${b.dataset.img}.jpg`; $$('.g-th button').forEach(x => x.classList.toggle('on', x === b)); };
  $$('.size', box).forEach(b => b.onclick = () => { size = b.dataset.size; $$('.size', box).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); upd(); });
  $('#fast').onchange = e => { $('#dDate').disabled = $('#dSlot').disabled = e.target.checked; };
  $('#dCard').oninput = e => $('#cardN').textContent = e.target.value.length; $('#cardN').textContent = $('#dCard').value.length;
  $('#favBtn').onclick = () => { const on = Fav.toggle(p.id); $('#favTxt').textContent = on ? 'В избранном' : 'В избранное'; $('#favBtn').setAttribute('aria-pressed', on); toast(on ? 'Добавлено в избранное' : 'Убрано из избранного'); };
  $('#add').onclick = () => {
    if (p.out) return;
    store.set('delivery2', {date: $('#dDate').value, slot: $('#dSlot').value, card: $('#dCard').value, fast: $('#fast').checked});
    Cart.add(p.id, 1, size); bump(); toast('Добавлено в корзину');
  };
  const rv = REVIEWS.filter(r => r.pid === p.id), more = REVIEWS.filter(r => r.pid !== p.id);
  $('#revList').innerHTML = rv.concat(more).slice(0, 3).map(reviewHTML).join('');
  renderCards($('#recList'), PRODUCTS.filter(x => x !== p && x.cat === p.cat).concat(PRODUCTS.filter(x => x !== p && x.cat !== p.cat)).slice(0, 4));
};

/* WP: Cart (блок WooCommerce Cart) */
PAGES.cart = () => {
  const box = $('#cartPage');
  const draw = () => {
    if (!Cart.items.length) { box.innerHTML = emptyState('bag', 'В корзине пока пусто', 'Выберите букет в каталоге — доставим от 2 часов.', 'catalog.html', 'Перейти в каталог'); icons(box); return; }
    const t = Cart.calc(false), left = Math.max(0, 5000 - t.after), pr = Cart.promo();
    box.innerHTML = `<div class="cart-grid"><div class="cart-list">${Cart.items.map(i => { const p = byId(i.id), u = unit(p, i.size);
      return `<article class="crow"><a href="product.html?id=${p.id}"><img src="${src(p)}" alt="${esc(p.name)}"></a><div><h3><a href="product.html?id=${p.id}">${p.name}</a></h3><p class="muted">Размер ${sizeLabel(i.size)} · ${fmt(u)}</p><div class="qty"><button data-d="-1" data-id="${p.id}" data-s="${i.size}" aria-label="Меньше">−</button><span>${i.q}</span><button data-d="1" data-id="${p.id}" data-s="${i.size}" aria-label="Больше">+</button></div></div><div class="cr-sum"><b>${fmt(u * i.q)}</b><button class="rm" data-rm="${p.id}" data-s="${i.size}" aria-label="Убрать ${esc(p.name)}">Удалить</button></div></article>`; }).join('')}
      <a class="alink" href="catalog.html">← Продолжить покупки</a></div>
    <aside class="summary"><h2>Ваш заказ</h2>
      <div class="free"><p>${left ? `До бесплатной доставки осталось <b>${fmt(left)}</b>` : 'Доставка бесплатная'}</p><div class="bar-p"><i style="width:${Math.min(100, t.after / 50)}%"></i></div></div>
      <form class="promo" id="promoForm"><label class="sr" for="promoIn">Промокод</label><input id="promoIn" placeholder="Промокод" value="${esc(pr)}" autocomplete="off"><button class="btn sm">Применить</button></form>
      <p class="note-s" id="promoNote">${t.disc ? 'Промокод FLORA10 применён: скидка 10%' : 'Попробуйте FLORA10 — скидка 10%'}</p>
      <dl class="sum"><div><dt>Товары</dt><dd>${fmt(t.sub)}</dd></div>${t.disc ? `<div class="ok"><dt>Скидка</dt><dd>−${fmt(t.disc)}</dd></div>` : ''}<div><dt>Доставка</dt><dd>${t.ship ? fmt(t.ship) : 'Бесплатно'}</dd></div><div class="tot"><dt>Итого</dt><dd>${fmt(t.total)}</dd></div></dl>
      <a class="btn full" href="checkout.html">Оформить заказ</a></aside></div>`;
    $('#promoForm').onsubmit = e => {
      e.preventDefault(); const v = $('#promoIn').value.trim().toUpperCase();
      if (!v) { store.set('promo2', ''); draw(); return; }
      if (PROMO[v]) { store.set('promo2', v); draw(); toast('Промокод применён'); } else { $('#promoNote').textContent = 'Такого промокода нет'; $('#promoNote').classList.add('err'); }
    };
    $$('.qty button,.rm', box).forEach(b => b.onclick = () => { const d = b.dataset; d.d ? Cart.setQ(d.id, d.s, +d.d) : Cart.remove(d.rm, d.s); });
  };
  document.addEventListener('cartchange', draw); draw();
};

/* WP: Checkout (блок WooCommerce Checkout) */
PAGES.checkout = () => {
  const form = $('#coForm'), saved = store.get('delivery2', {}), today = new Date();
  $('#cDate').min = isoDate(today); $('#cDate').value = saved.date && saved.date >= isoDate(today) ? saved.date : isoDate(new Date(+today + 864e5));
  $('#cSlot').innerHTML = slotOpts(saved.slot); $('#cCard').value = saved.card || ''; $('#cFast').checked = !!saved.fast;
  const sum = () => {
    const fast = $('#cFast').checked; $('#cDate').disabled = $('#cSlot').disabled = fast;
    const t = Cart.calc(fast);
    $('#coItems').innerHTML = Cart.items.map(i => `<div class="co-i"><img src="${src(byId(i.id))}" alt=""><span>${lineName(i)} × ${i.q}</span><b>${fmt(unit(byId(i.id), i.size) * i.q)}</b></div>`).join('');
    $('#coSum').innerHTML = `<div><dt>Товары</dt><dd>${fmt(t.sub)}</dd></div>${t.disc ? `<div class="ok"><dt>Промокод ${Cart.promo()}</dt><dd>−${fmt(t.disc)}</dd></div>` : ''}<div><dt>Доставка</dt><dd>${t.ship ? fmt(t.ship) : 'Бесплатно'}</dd></div>${t.fast ? `<div><dt>Срочная, за 2 часа</dt><dd>${fmt(t.fast)}</dd></div>` : ''}<div class="tot"><dt>К оплате</dt><dd>${fmt(t.total)}</dd></div>`;
    return t;
  };
  const view = () => { const has = Cart.items.length; form.hidden = !has; $('#coAside').hidden = !has; $('#coEmpty').hidden = !!has; if (has) sum(); };
  $('#cFast').onchange = sum;
  $('#same').onchange = e => { $('#rcvBox').hidden = e.target.checked; $$('#rcvBox input').forEach(i => i.required = !e.target.checked); };
  $$('input[name=pay]').forEach(r => r.onchange = () => $$('.pay').forEach(l => l.classList.toggle('on', l.contains($('input[name=pay]:checked')))));
  form.onsubmit = e => {
    e.preventDefault();
    const t = sum(), d = new FormData(form), pay = {card: 'картой онлайн', sbp: 'через СБП', cash: 'наличными курьеру'}[d.get('pay')];
    const when = $('#cFast').checked ? 'сегодня, в течение 2 часов' : `${new Date($('#cDate').value).toLocaleDateString('ru-RU', {day: 'numeric', month: 'long'})}, ${$('#cSlot').value}`;
    $('#okNum').textContent = 'AF-' + String(Math.floor(10000 + Math.random() * 89999));
    $('#okInfo').innerHTML = `<li><span>Сумма</span><b>${fmt(t.total)}</b></li><li><span>Оплата</span><b>${pay}</b></li><li><span>Доставка</span><b>${when}</b></li><li><span>Адрес</span><b>${esc(d.get('street'))}, ${esc(d.get('house'))}${d.get('flat') ? ', кв. ' + esc(d.get('flat')) : ''}</b></li>`;
    $('#okMail').textContent = d.get('email') || d.get('phone');
    Cart.clear(); store.set('promo2', ''); store.set('delivery2', {});
    $('#coWrap').hidden = true; $('#coDone').hidden = false; scrollTo(0, 0);
    $('#coDone h1').focus();
  };
  document.addEventListener('cartchange', () => { if (!$('#coDone').hidden) return; view(); });
  view();
};

PAGES.about = () => { $('#revAbout').innerHTML = REVIEWS.slice(0, 3).map(reviewHTML).join(''); };

PAGES.delivery = () => {};

PAGES.contacts = () => {
  $('#contactForm').onsubmit = e => { e.preventDefault(); $('#cfNote').textContent = 'Спасибо! Мы получили сообщение и ответим в течение рабочего дня.'; e.target.reset(); };
};

/* WP: Query Loop (записи блога) */
PAGES.blog = () => {
  let rub = 'Все';
  const draw = () => {
    $('#rubs').innerHTML = ['Все', 'Советы', 'Уход', 'Свадьбы'].map(c => `<button class="tab ${c === rub ? 'on' : ''}" data-c="${c}" aria-pressed="${c === rub}">${c}</button>`).join('');
    $('#posts').innerHTML = POSTS.filter(p => rub === 'Все' || p.cat === rub).map(p => `<article class="post-card reveal"><a href="post.html?id=${p.id}" class="pc-img"><img loading="lazy" src="media/${p.img}.jpg" alt=""></a><div><p class="meta"><span>${p.cat}</span> · ${p.date} · ${p.min} мин чтения</p><h2><a href="post.html?id=${p.id}">${p.title}</a></h2><p class="muted">${p.lead}</p><a class="alink" href="post.html?id=${p.id}">Читать →</a></div></article>`).join('');
    revealInit($('#posts'));
  };
  $('#rubs').onclick = e => { if (e.target.dataset.c) { rub = e.target.dataset.c; draw(); } };
  draw();
};

/* WP: Post Template (запись блога) */
PAGES.post = () => {
  const p = POSTS.find(x => x.id === +params.get('id')), box = $('#article');
  if (!p) { $('#crumbName').textContent = 'Запись не найдена'; box.innerHTML = emptyState('search', 'Такой записи нет', 'Загляните в наш блог — там много полезного о цветах.', 'blog.html', 'Все записи'); icons(box); return; }
  document.title = `${p.title} — Atelier Flora`; $('#crumbName').textContent = p.cat;
  box.innerHTML = `<p class="meta"><span>${p.cat}</span> · ${p.date} · ${p.min} мин чтения</p><h1>${p.title}</h1><p class="lead">${p.lead}</p><img class="a-img" src="media/${p.img}.jpg" alt="">
  <div class="prose">${p.body.map(([t, x]) => t === 'h' ? `<h2>${x}</h2>` : `<p>${x}</p>`).join('')}</div>`;
  $('#moreP').innerHTML = POSTS.filter(x => x !== p).map(x => `<article class="post-card sm"><a href="post.html?id=${x.id}" class="pc-img"><img loading="lazy" src="media/${x.img}.jpg" alt=""></a><div><p class="meta"><span>${x.cat}</span> · ${x.date}</p><h3><a href="post.html?id=${x.id}">${x.title}</a></h3></div></article>`).join('');
  renderCards($('#postProd'), PRODUCTS.filter(x => !x.out).slice(p.id * 2, p.id * 2 + 4));
};

PAGES.account = () => {
  const user = () => store.get('user2', null);
  const draw = () => {
    const u = user();
    $('#authBox').hidden = !!u; $('#cabinet').hidden = !u;
    if (u) $('#cabName').textContent = u.name;
  };
  const tab = k => { $$('.atab').forEach(b => { const on = b.dataset.t === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }); $('#loginForm').hidden = k !== 'login'; $('#regForm').hidden = k !== 'reg'; };
  $$('.atab').forEach(b => b.onclick = () => tab(b.dataset.t));
  $('#loginForm').onsubmit = e => { e.preventDefault(); const m = $('#liMail').value; store.set('user2', {name: m.split('@')[0] || 'Гость'}); draw(); toast('Вы вошли в аккаунт'); };
  $('#regForm').onsubmit = e => { e.preventDefault(); store.set('user2', {name: $('#rgName').value.trim() || 'Гость'}); draw(); toast('Аккаунт создан'); };
  $('#logout').onclick = () => { store.set('user2', null); draw(); };
  tab(location.hash === '#reg' ? 'reg' : 'login'); draw();
};

PAGES.sale = () => {
  countdown('#count');
  renderCards($('#saleGrid'), PRODUCTS.filter(p => p.old && !p.out));
  $('#copyPromo').onclick = () => { store.set('promo2', 'FLORA10'); (navigator.clipboard ? navigator.clipboard.writeText('FLORA10') : Promise.resolve()).catch(() => {}); toast('Промокод FLORA10 применён к корзине'); };
};

PAGES.favorites = () => {
  const draw = () => {
    const l = Fav.ids.map(byId).filter(Boolean);
    $('#favEmpty').innerHTML = l.length ? '' : emptyState('heart', 'В избранном пока ничего нет', 'Нажмите на сердечко у понравившегося букета — и он появится здесь.', 'catalog.html', 'Перейти в каталог');
    icons($('#favEmpty'));
    renderCards($('#favList'), l);
  };
  document.addEventListener('favchange', draw); draw();
};

if (PAGES[document.body.dataset.page]) PAGES[document.body.dataset.page]();
icons(); revealInit();
