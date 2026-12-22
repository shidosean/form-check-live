{
const $ = i => document.getElementById(i), N = [0, 1, 2, 3], C = ['#c62a18', '#7a3b1d', '#3b8549', '#5f2f78'];
const KEY = 'plate-calories-web-v1';
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
let items = [], stale = false, tab = 'meal';

/* countries */
{ const n = new Intl.DisplayNames(['en'], { type: 'region' });
  const codes = 'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN YE ZM ZW'.split(' ');
  $('country').append(...codes.map(c => [n.of(c), c]).sort((a, b) => a[0].localeCompare(b[0])).map(([t, c]) => new Option(t, c))); }
const cname = () => $('country').selectedOptions[0].text;
/* suggestions follow the country */
let all = false;
function local() {
  const c = $('country').value, list = popular(c), show = all ? list : list.slice(0, 6);
  $('poplab').textContent = `Popular in ${cname()}`;
  $('chips').replaceChildren(...show.map(f => { const b = el('button', f.name); b.type = 'button'; b.addEventListener('click', () => put(f.name)); return b; }));
  if (list.length > 6) { const b = el('button', all ? 'Show fewer' : `${list.length - 6} more`, 'more'); b.type = 'button'; b.addEventListener('click', () => { all = !all; local(); }); $('chips').append(b); }
  $('foods').replaceChildren(...Array.from(new Set([...list, ...FOODS].map(f => f.name)), n => new Option(n)));
  $('watch').textContent = WATCH[region(c)] || '';
}
let example = false;
/* fills the next empty box and counts it */
function put(name) {
  if (example) { N.forEach(i => { $('food' + i).value = ''; }); example = false; }
  const i = N.find(i => !$('food' + i).value.trim());
  if (i == null) return $('msg').textContent = 'All four boxes are full. Clear one first.';
  $('food' + i).value = name; $('size' + i).value = 'Normal'; check();
}

/* meal */
const read = () => ({ country: $('country').value, place: $('place').value, foods: N.map(i => $('food' + i).value), sizes: N.map(i => $('size' + i).value) });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(read())); } catch {} };
const round = n => n < 20 ? Math.round(n) : Math.round(n / 10) * 10;
const span = (a, b) => round(a) === round(b) ? `${round(a)}` : `${round(a)}–${round(b)}`;
const cross = x => { const b = el('button', '×', 'x'); b.type = 'button'; b.dataset.x = x.i; b.setAttribute('aria-label', `Remove ${x.name}`); return b; };
/* empties one box and takes its food off the total */
function remove(i) {
  $('food' + i).value = ''; $('size' + i).value = 'Normal'; $('msg').textContent = '';
  items = items.filter(x => x.i !== i); if (!items.length) stale = false; draw(); save();
}
$('meal').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; const box = b.closest('.box'); remove(+b.dataset.x); if (box) box.querySelector('input').focus(); });
function draw() {
  const mid = x => (x.low + x.high) / 2, add = f => items.reduce((s, x) => s + f(x), 0), sum = add(mid), known = items.some(x => x.protein != null);
  let at = 0, arcs = '';
  if (sum) for (const x of items) { const p = mid(x) / sum * 100; arcs += `<circle cx="170" cy="170" r="112" fill="none" stroke="${C[x.i]}" stroke-width="34" pathLength="100" stroke-dasharray="${Math.max(p - (items.length > 1 ? 1 : 0), .2)} 100" stroke-dashoffset="${-at}" transform="rotate(-90 170 170)"/>`; at += p; }
  $('plate').innerHTML = `<circle cx="174" cy="178" r="160" opacity=".18"/><circle cx="170" cy="168" r="160" fill="#fff"/><circle cx="170" cy="170" r="140" fill="#f3ead6"/><circle cx="170" cy="170" r="94" fill="#fff"/>${arcs}` +
    (items.length ? `<text x="170" y="150" font-size="52" font-weight="800">${round(sum)}</text><text x="170" y="172" font-size="16">calories, about</text><text x="170" y="191" font-size="14">${span(add(x => x.low), add(x => x.high))}</text>${known ? `<text x="170" y="222" font-size="23" font-weight="800" style="fill:#a3170f">${Math.round(add(x => x.protein || 0))} g protein</text>` : ''}` : `<text x="170" y="176" font-size="20" font-weight="600">Empty plate</text>`);
  $('rows').replaceChildren(...items.map(x => { const li = el('li'), dot = el('i'); dot.style.background = C[x.i];
    li.append(dot, el('b', x.name), el('strong', span(x.low, x.high)), el('span', x.portion));
    if (x.protein != null) li.append(el('em', `${Math.round(x.protein)} g protein`));
    if (x.extra.length) li.append(el('span', 'Includes ' + x.extra.map(([t, lo, hi]) => `${t} (${lo < 0 ? '−' + round(-lo) : '+' + span(lo, hi)})`).join('; '), 'ex'));
    li.append(cross(x)); return li; }));
  $('note').textContent = known && items.some(x => x.protein == null) ? 'Protein leaves out foods where you typed only the calories.' : '';
  $('out').className = stale ? 'old' : '';
}
/* recount after a change of country or place, still treating the example as an example */
function recheck() { const was = example, note = $('msg').textContent; check(); example = was; if (was) $('msg').textContent = note; }
function check() {
  const s = read(), miss = [], left = []; example = false; items = []; stale = false;
  N.forEach(i => { const t = s.foods[i].trim(); if (!t) return; const e = estimate(t, s.sizes[i], s.country, s.place); if (!e) return miss.push(t); items.push({ i, ...e }); left.push(...e.skipped); });
  $('msg').textContent = miss.length ? `Not in the list: ${miss.join(', ')}. Try a simpler name, or add the calories yourself, like "${miss[0].slice(0, 30)} 300 kcal".` : left.length ? `Not counted: ${left.join(', ')}. Put it in its own box with its calories if it matters.` : !items.length ? 'Type at least one food first.' : '';
  draw(); save();
}
$('form').addEventListener('submit', e => { e.preventDefault(); document.activeElement?.blur(); check(); if (items.length && !$('msg').textContent && innerWidth < 680) $('plate').scrollIntoView(); });
$('form').addEventListener('input', () => { example = false; stale = items.length > 0; draw(); save(); });
$('clear').addEventListener('click', () => { N.forEach(i => { $('food' + i).value = ''; $('size' + i).value = 'Normal'; }); items = []; stale = false; $('msg').textContent = ''; draw(); save(); });

/* tabs */
function show(t) { tab = t; for (const [id, b] of [['meal', 'tabMeal'], ['code', 'tabCode']]) { $(id).hidden = id !== t; $(b).setAttribute('aria-selected', id === t); } }
$('tabMeal').addEventListener('click', () => show('meal')); $('tabCode').addEventListener('click', () => show('code'));

/* barcode */
let zx, run = 0, last = null;
const cmsg = t => $('cmsg').textContent = t;
const loadReader = () => zx ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/zbar.js'; s.onload = ok; s.onerror = () => { zx = null; no(Object.assign(new Error, { kind: 'net' })); }; document.head.append(s); });
const valid = c => { if (!/^(\d{8}|\d{12,14})$/.test(c)) return false; const d = [...c].map(Number), k = d.pop(); return (10 - d.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0) % 10) % 10 === k; };
/* short US codes (UPC-E) become the full 12 digits the database uses */
const expand = c => { if (c.length !== 8) return c; const [n, a, b, x, d, e, l, k] = c; return n + (l < 3 ? a + b + l + '0000' + x + d + e : l == 3 ? a + b + x + '00000' + d + e : l == 4 ? a + b + x + d + '00000' + e : a + b + x + d + e + '0000' + l) + k; };
async function decode(file) {
  await loadReader();
  const img = await createImageBitmap(file).catch(() => { throw Object.assign(new Error, { kind: 'img' }); });
  /* longest side, turn in degrees: the reader handles most tilts itself but not close to 45 */
  for (const [max, deg] of [[1600, 0], [1000, 0], [1600, 45], [2600, 0], [1000, 45], [2600, 45]]) {
    const k = Math.min(1, max / Math.max(img.width, img.height)), w = img.width * k, h = img.height * k, t = deg * Math.PI / 180, c = document.createElement('canvas');
    c.width = Math.round(w * Math.cos(t) + h * Math.sin(t)); c.height = Math.round(h * Math.cos(t) + w * Math.sin(t));
    const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.translate(c.width / 2, c.height / 2); g.rotate(t); g.imageSmoothingQuality = 'high'; g.drawImage(img, -w / 2, -h / 2, w, h);
    for (const s of await zbarWasm.scanImageData(g.getImageData(0, 0, c.width, c.height))) {
      if (!/EAN|UPC|ISBN/.test(s.typeName)) continue;
      let x = s.decode(); if (/UPCE/.test(s.typeName)) x = expand(x);
      if (valid(x)) return x;
    }
    await new Promise(q => setTimeout(q));
  }
  return null;
}
async function photo(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const my = ++run; $('prod').replaceChildren(); cmsg('Reading the barcode...');
  try { const c = await decode(f); if (my !== run) return;
    if (!c) return cmsg("Couldn't find a barcode in that photo. Move closer, avoid glare, or type the number.");
    $('num').value = c; lookup(c);
  } catch (err) { if (my === run) cmsg(err.kind === 'net' ? "The barcode reader didn't load. Check your internet and try again." : err.kind === 'img' ? "Couldn't open that photo. Try a JPG, or type the number." : "Couldn't read that photo. Type the number instead."); }
}
$('cam').addEventListener('change', photo); $('pic').addEventListener('change', photo);
$('look').addEventListener('submit', e => { e.preventDefault(); document.activeElement?.blur(); let c = $('num').value.replace(/\D/g, '');
  if (!valid(c) && c.length === 8 && valid(expand(c))) c = expand(c);
  valid(c) ? lookup(c) : (run++, $('prod').replaceChildren(), cmsg("That number doesn't check out. Copy all 8, 12 or 13 digits under the bars.")); });

async function lookup(code) {
  const my = ++run, cc = $('country').value.toLowerCase(); $('prod').replaceChildren(); cmsg('Looking up the product...');
  const ctl = new AbortController, timer = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?cc=${cc}&lc=en&fields=code,product_name,product_name_en,generic_name,brands,quantity,product_quantity,product_quantity_unit,serving_size,serving_quantity,nutriments,nova_group,countries_tags,ingredients_text_en,ingredients_text`, { signal: ctl.signal });
    if (!r.ok && r.status !== 404) throw Object.assign(new Error, { status: r.status });
    const d = await r.json(); if (my !== run) return;
    if (!d.product || d.status === 0) { last = null; cmsg(''); return missing(code); }
    last = { code, p: d.product }; cmsg(''); product();
  } catch (err) { if (my === run) cmsg(err.status === 429 ? 'Too many lookups right now. Wait a minute and try again.' : "Couldn't reach the product database. Check your internet and try again."); }
  finally { clearTimeout(timer); }
}
function link(text, code) { const a = el('a', text); a.href = `https://world.openfoodfacts.org/product/${encodeURIComponent(code)}`; a.target = '_blank'; a.rel = 'noopener'; return a; }
function missing(code) {
  const c = el('div', null, 'card'), p = el('p', `Barcode ${code} isn't in the database yet. This happens a lot with local products. Read the calories off the pack and type them in the Meal tab, like "crackers 180 kcal". `);
  p.append(link('Add this product to Open Food Facts', code)); c.append(el('h2', 'Product not found'), p); $('prod').replaceChildren(c);
}
const NOVA = { 1: ['Unprocessed or barely processed', '#2f7d3e'], 2: ['Cooking ingredient, like oil, sugar or salt', '#7d7a16'], 3: ['Processed', '#b35a00'], 4: ['Ultra-processed', '#c62a18'] };
const num = v => v === '' || v == null || !isFinite(v) ? null : +v;
function product() {
  const { code, p } = last, n = p.nutriments || {}, nova = NOVA[p.nova_group] ? +p.nova_group : 0;
  const kj = num(n['energy_100g']), per = num(n['energy-kcal_100g']) ?? (kj == null ? null : kj / 4.184);
  const name = p.product_name_en || p.product_name || p.generic_name || 'Unnamed product';
  const unit = p.product_quantity_unit === 'ml' || /\d\s*(ml|cl|l)\b/i.test(p.serving_size || p.quantity || '') ? 'ml' : 'g';
  const serve = num(p.serving_quantity), pack = num(p.product_quantity);
  const c = el('div', null, 'card'), head = el('div'); head.append(el('h2', name), el('p', [p.brands, p.quantity].filter(Boolean).join(', '))); c.append(head);

  let kcal = null, grams = null, amount;
  if (per != null) {
    const big = el('p', null, 'kcal'), num1 = document.createTextNode(''), pro = num(n['proteins_100g']), proLine = el('p', null, 'pro'), box = el('div'), lab = el('label', `Amount you eat (${unit})`); big.append(num1, el('small', ' calories'));
    amount = el('input'); amount.id = 'amount'; amount.type = 'number'; amount.min = 0; amount.inputMode = 'decimal'; amount.value = serve > 0 ? serve : 100; lab.htmlFor = 'amount';
    const set = () => { kcal = Math.max(0, +amount.value || 0) * per / 100; num1.data = Math.round(kcal); grams = pro == null ? null : Math.max(0, +amount.value || 0) * pro / 100; proLine.textContent = grams == null ? 'Protein not listed' : `${+grams.toFixed(1)} g protein`; };
    amount.addEventListener('input', set); set(); box.append(lab, amount);
    const quick = el('div', null, 'two'); const q = (t, v) => { const b = el('button', t, 'alt'); b.type = 'button'; b.onclick = () => { amount.value = v; set(); }; quick.append(b); };
    if (serve > 0) q('1 serving', serve); q(`100 ${unit}`, 100); if (pack > 0 && pack !== serve && pack !== 100) q('Whole pack', pack);
    const facts = el('div', null, 'facts');
    for (const [t, k] of [['Protein', 'proteins_100g'], ['Carbs', 'carbohydrates_100g'], ['Sugar', 'sugars_100g'], ['Fat', 'fat_100g']]) { const v = num(n[k]), d = el('div'); d.append(el('b', v == null ? '?' : `${+v.toFixed(1)} g`), t); facts.append(d); }
    const top = el('div'); top.append(big, proLine); c.append(top, box, quick, el('p', `${Math.round(per)} calories per 100 ${unit}. In each 100 ${unit}:`), facts);
  } else c.append(el('p', 'No calories listed for this product yet. Check the label on the pack.'));

  const lv = el('div'); lv.append(el('p', nova ? `Processed level ${nova} of 4: ${NOVA[nova][0]}` : 'Processed level: not rated yet', 'lab'));
  if (nova) { const bar = el('div', null, 'nova'); bar.setAttribute('aria-hidden', 'true'); for (const i of [1, 2, 3, 4]) { const s = el('span', i); if (i === nova) { s.className = 'on'; s.style.background = NOVA[i][1]; } bar.append(s); } lv.append(bar); }
  else lv.append(el('p', 'The database needs a full ingredient list to rate it. A quick clue: ingredients you would never keep in a kitchen, such as flavourings, emulsifiers or sweeteners, usually mean ultra-processed.'));
  c.append(lv);

  const slug = cname().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z]+/g, '-'), tags = Array.isArray(p.countries_tags) ? p.countries_tags : [];
  c.append(el('p', tags.includes('en:' + slug) || tags.includes('en:world') ? `Listed as sold in ${cname()}.` : tags.length ? `Not listed for ${cname()} (listed for ${tags.slice(0, 3).map(t => t.replace(/^\w+:/, '').replace(/-/g, ' ').replace(/(^| )\w/g, m => m.toUpperCase())).join(', ')}). The recipe can differ by country, so compare with your pack.` : `No country listed, so compare with your pack.`));
  if (per != null) { const b = el('button', 'Add to my meal'); b.type = 'button'; b.onclick = () => {
    const i = N.find(i => !$('food' + i).value.trim()); if (i == null) return cmsg('All four food boxes are full. Clear one in the Meal tab first.');
    $('food' + i).value = `${name.replace(/\d+([.,]\d+)?\s*(k?cals?|calories)\b/gi, '').slice(0, 80)} ${Math.round(kcal)} kcal${grams == null ? '' : ` ${Math.round(grams)} g protein`}`; $('size' + i).value = 'Normal'; show('meal'); check(); scrollTo(0, 0); }; c.append(b); }
  const more = el('p'); more.append(link('See or fix this product on Open Food Facts', code)); c.append(more);
  $('prod').replaceChildren(c);
}
$('place').addEventListener('change', () => { if (items.length) recheck(); });
$('country').addEventListener('change', () => { all = false; local(); save(); if (items.length && !stale) recheck(); if (last && $('prod').firstChild) product(); });

/* start */
let d; try { d = JSON.parse(localStorage.getItem(KEY)); } catch {}
const fresh = !d?.foods; if (fresh) d = { country: 'TH', foods: ['Shrimp in tamarind sauce', 'Steamed rice', '', ''], sizes: [] };
$('country').value = d.country; if (!$('country').value) $('country').value = 'TH';
$('place').value = d.place || 'street'; if (!$('place').value) $('place').value = 'street'; local();
N.forEach(i => { $('food' + i).value = d.foods[i] || ''; $('size' + i).value = d.sizes?.[i] || 'Normal'; });
if (d.foods.some(Boolean)) check(); else draw();
if (fresh) { example = true; $('msg').textContent = 'This is an example. Change it to your own meal.'; }
if (location.hash === '#barcode') show('code');
}
