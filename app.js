/* Главная. Общие части — shared.js, данные — data.js */
$('#bento').innerHTML = BENTO.map(([t, i, c]) => `<a class="tile reveal" href="catalog.html${c ? '?cat=' + encodeURIComponent(c) : ''}"><img loading="lazy" src="media/${i}.jpg" alt=""><span aria-hidden="true">→</span><div style="position:relative;z-index:1"><h3>${t}</h3></div></a>`).join('');
$('#gal').innerHTML = ['peonies', 'wildflowers', 'tulips-mix', 'pink-bouquet', 'orange-roses', 'white-tulips', 'hydrangea', 'coral-rose'].map(n => `<img loading="lazy" src="media/${n}.jpg" alt="">`).join('').repeat(2);

/* популярные букеты с вкладками */
const TABS = ['Все', 'Розы', 'Пионы', 'Тюльпаны', 'Микс'];
let cat = 'Все';
function grid() {
  $('#tabs').innerHTML = TABS.map(c => `<button class="tab ${c === cat ? 'on' : ''}" data-c="${c}" aria-pressed="${c === cat}">${c}</button>`).join('');
  renderCards($('#grid'), PRODUCTS.filter(p => cat === 'Все' || p.cat === cat).slice(0, 8));
}
grid();
$('#tabs').onclick = e => { const c = e.target.dataset.c; if (c) { cat = c; grid(); } };
renderCards($('#saleGrid'), PRODUCTS.filter(p => p.old).slice(0, 4));
renderCards($('#rail'), [12, 10, 11, 7, 8, 3].map(i => PRODUCTS[i]));
$$('.arrows button').forEach(b => b.onclick = () => $('#rail').scrollBy({left: +b.dataset.d * 290, behavior: 'smooth'}));

$('#check').onsubmit = e => { e.preventDefault(); toast('Доставим! Время — в течение 2 часов'); };
$('#leadForm').onsubmit = e => { e.preventDefault(); $('#note').textContent = 'Спасибо! Перезвоним в течение 15 минут.'; e.target.reset(); };
countdown('#count');
