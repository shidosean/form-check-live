/* Turns typed text into an estimate. Needs FOODS (foods.js) and REGION, WORLD, LOCAL, SAUCES (world.js). */
if (typeof require !== 'undefined' && typeof FOODS === 'undefined') Object.assign(globalThis, require('./foods.js'), require('./world.js'));

/* Country size. Lab-measured restaurant meals in Brazil, Finland, Ghana and India were not smaller than in the US; only China was
   (719 v 1088 kcal, Roberts 2018, BMJ 363:k4864). So this stays close to 1. */
const COUNTRY = { US: 1.15, CA: 1.1, AU: 1.1, NZ: 1.1, CN: .9 };
/* Where it was cooked, against a street stall or local eatery. Same study: fast food 33% below full service, canteens 25% below. */
const PLACE = { street: 1, restaurant: 1.2, fast: .8, canteen: .9, home: .9 };
const SIZE = { Small: .7, Normal: 1, Large: 1.4 };

{ const by = new Map(FOODS.map(f => [f.name, f]));
  for (const c in LOCAL) for (const n of LOCAL[c].split(',')) { const f = by.get(n); (f.cc ||= new Set()).add(c); f.star = (f.star || new Set()).add(c); }
  FOODS.push(...WORLD); }

/* plain foods: cooking method and oil are not included yet, so they are added from the words used */
const PLAIN = new Set(FOODS.slice(0, FOODS.findIndex(f => f.name === 'Shrimp in tamarind sauce')).map(f => f.name).filter(n => !/fried|crispy/i.test(n))
  .concat('Grilled shrimp,Salmon,White fish,Roast chicken,Tofu,Steamed vegetables,Boiled potatoes,Halloumi grilled,Taro boiled,Boiled egg'.split(',')));
const STARCH = /^(Steamed rice|Brown rice|Sticky rice|Boiled potatoes|Mashed potato|Baked potato|Steamed vegetables|Green salad|Toast|Naan|Chapati|Injera|Fufu|Eba|Pounded yam|Taro boiled|French fries)$/;
/* added kcal per 100 g of cooked food. Fried chicken and fries hold about 14% fat, fried fish 10% (JAOCS survey of US fried foods). */
const TECH = [
  [/\b(breaded|battered|crumbed|katsu|tempura|schnitzel)\b/i, 120, 'coating and frying oil'],
  [/\bair[ -]?fr(ied|yer)\b/i, 10, 'light oil'],
  [/\b(deep[ -]?fried|crispy)\b/i, 80, 'deep-frying oil'],
  [/\b(stir[ -]?fr(ied|y)|pan[ -]?fr(ied|y)|saut[eé]e?d|fried|seared)\b/i, 45, 'pan oil'],
  [/\b(steamed|boiled|poached|grilled|bbq|barbecued|roast(ed)?|baked|smoked|braised|stewed)\b/i, 0, '']
];

const STOP = new Set('a an the of in on with and some big fresh my plate bowl cup glass piece pieces homemade top over style small large'.split(' '));
const SAME = { prawn: 'shrimp', prawns: 'shrimp', goong: 'shrimp', yoghurt: 'yogurt', veggies: 'vegetable', veg: 'vegetable', chilli: 'chili', chile: 'chili', barbecue: 'grilled', bbq: 'grilled' };
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/['’]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const stem = w => { w = SAME[w] || w; if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y'; if (w.length > 4 && /(ch|sh|ss|to)es$/.test(w)) return w.slice(0, -2); return w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w; };
const words = s => norm(s).split(' ').filter(w => w && !STOP.has(w)).map(stem);
const THAI = /[\u0e00-\u0e7f]/;
/* true when a and b differ by at most one typed letter */
function near(a, b) {
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let x = a.length - 1, y = b.length - 1; while (x >= i && y >= i && a[x] === b[y]) { x--; y--; }
  return Math.max(x - i, y - i) <= 0 || (x - i === 1 && y - i === 1 && a[i] === b[y] && a[x] === b[i]);
}
const index = list => list.flatMap(f => [f.name, ...f.alt].map(n => ({ f, raw: norm(n), w: words(n) })));
const INDEX = index(FOODS), SAUCE = index(SAUCES);
const QTY = /\d+([.,]\d+)?\s*(g|grams?|ml|x)?(?![\p{L}\p{N}])/giu;
const untech = s => TECH.reduce((t, [r]) => t.replace(new RegExp(r.source, 'gi'), ' '), s);

function score(e, raw, q) {
  if (e.raw === raw) return 2;
  if (THAI.test(e.raw)) return raw.replace(/ /g, '').includes(e.raw) ? .7 + e.raw.length / 100 : 0;
  if (!q.length || !e.w.length) return 0;
  let hit = 0; for (const w of e.w) { if (q.includes(w)) hit += 1; else if (q.some(v => near(v, w))) hit += .85; }
  return 2 * hit / (q.length + e.w.length);
}
/* best match: {f, s}. Dishes of the chosen country win close calls. */
function find(text, country, list = INDEX) {
  const t = text.replace(QTY, ' '), raw = norm(t), q = words(t), raw2 = norm(untech(t)), q2 = words(untech(t));
  let f = null, s = 0, top = 0;
  for (const e of list) {
    const a = score(e, raw, q), b = raw2 !== raw ? score(e, raw2, q2) * .85 : 0, v = Math.max(a, Math.min(b, 1.5));
    const r = v >= .6 && e.f.cc?.has(country) ? v + .08 : v;
    if (r > top) { top = r; f = e.f; s = v; }
  }
  return s >= .6 ? { f, s } : null;
}

const CHANGE = /\b(no|without|less|low|extra|more|double)\s+(rice|oil|sugar|sauce|mayo|mayonnaise|cheese)\b/gi;
const FREE = /^(skin|bones?|lime|lemon|chil+i(es)?|herbs?|onions?|garlic|ginger|lettuce|cucumber|tomato(es)?|salt|pepper|spices?|coriander|cilantro|basil|mint|pickles?|kimchi|ice|water)$/i;

/* one food without extras */
function one(part, m, size, country, place) {
  const f = m.f, wt = part.match(/(\d+(?:[.,]\d+)?)\s*(?:g|grams?|ml)(?![\p{L}])/iu), n = part.match(/^\s*(\d{1,2})\s*x?\s+\D/i);
  let k, portion = f.portion;
  if (wt) { const g = parseFloat(wt[1].replace(',', '.')); k = g / f.g; portion = `${g} g or ml, as you typed`; }
  else {
    k = SIZE[size] || 1;
    if (f.home === '-') { if (n && +n[1] > 0) { k *= +n[1]; portion = `${n[1]} × ${f.portion.toLowerCase()}`; } }
    else k *= (COUNTRY[country] || 1) * (PLACE[place] || 1);
    portion += `, about ${Math.round(f.g * k / 5) * 5} g`;
  }
  const r = { name: f.name, portion, low: f.low * k, high: f.high * k, protein: f.protein * k, extra: [] };
  if (PLAIN.has(f.name)) { const t = TECH.find(t => t[0].test(part)); if (t && t[1] && !t[0].test(f.name)) { const add = t[1] * f.g * k / 100; r.low += add * .75; r.high += add * 1.25; r.extra.push([t[2], add * .75, add * 1.25]); } }
  return r;
}

/* text + size + country + place -> {name, portion, low, high, protein, extra, skipped} or null */
function estimate(text, size, country, place) {
  const own = text.match(/(\d+(?:[.,]\d+)?)\s*(?:k?cals?|calories|kilocalories)\b/i);
  if (own) { const k = parseFloat(own[1].replace(',', '.')); const pr = text.match(/(\d+(?:[.,]\d+)?)\s*g(?:rams?)?\s+(?:of\s+)?protein\b/i); return { name: text.replace(own[0], '').replace(pr ? pr[0] : '', '').replace(/[\s,(]+$/, '').trim() || 'My food', portion: 'Your own number', low: k, high: k, protein: pr ? parseFloat(pr[1].replace(',', '.')) : null, extra: [], skipped: [] }; }
  const exact = find(text, country);
  let changes = [], rest = text;
  if (!(exact?.s === 2)) rest = text.replace(CHANGE, (all, how, what) => { how = how.toLowerCase(); what = what.toLowerCase(); if (/extra|more|double/.test(how) && what !== 'sauce') return `+ ${what}`; changes.push([how, what]); return ' '; });
  /* longest opening stretch that is a known dish is the main food; what follows is added on top */
  const bits = rest.split(/(\s*(?:\+|,|&|\/)\s*|\s+(?:with|and|in)\s+)/i);
  let main = null, used = 0;
  for (let n = bits.length; n >= 1; n -= 2) { const t = bits.slice(0, n).join(''), m = find(t, country); if (m && (m.s >= .9 || (n === 1 && !main))) { main = { m, t }; used = n; break; } }
  if (!main) { const m = find(rest, country); if (!m) return null; main = { m, t: rest }; used = bits.length; }
  const r = one(main.t, main.m, size, country, place), skipped = [], S = SIZE[size] || 1, base = main.m.f;
  for (let i = used + 1; i < bits.length; i += 2) {
    const b = bits[i].trim(); if (!b) continue;
    const s = find(b, null, SAUCE), g = find(b, country), num = b.match(/^(\d{1,2})\s/);
    if (s && s.s >= .8 && !(g && g.s === 2 && s.s < 2)) { const k = S * (num ? +num[1] : 1); r.low += s.f.low * k; r.high += s.f.high * k; r.extra.push([`${s.f.name}${k === 1 ? `, ${s.f.amount}` : ''}`, s.f.low * k, s.f.high * k]); }
    else if (g) {
      const e = one(b, g, size, country, place); let k = 1;
      if (PLAIN.has(g.f.name) && !PLAIN.has(base.name) && !STARCH.test(base.name)) { if (/meat|chicken|pork|beef|shrimp|fish|lamb|egg|mutton|goat/i.test(base.portion)) k = 0; else k = .5; }
      if (k) { r.low += e.low * k; r.high += e.high * k; r.protein += e.protein * k; r.extra.push([e.name.toLowerCase(), e.low * k, e.high * k]); }
    } else if (!FREE.test(b.replace(/^(a|some|the|fresh|side of)\s+/i, ''))) skipped.push(b);
  }
  for (const [how, what] of changes) {
    const none = /no|without/.test(how); let d = 0;
    if (what === 'rice' && /\brice\b/i.test(base.portion + base.name) && !/no rice/i.test(base.portion)) d = Math.min(none ? 250 : 125, r.low * .5);
    else if (what === 'oil' && !PLAIN.has(base.name)) d = r.low * (none ? .2 : .1);
    else if (what === 'sugar' && /tea|coffee|juice|smoothie|shake|latte|chai|lassi|horchata|cocktail/i.test(base.name)) d = r.low * (none ? .55 : .25);
    else if (/sauce|mayo|cheese/.test(what) && !STARCH.test(base.name)) d = r.low * (none ? .12 : .06);
    if (d) { r.low -= d; r.high -= d; r.extra.push([`${how} ${what}`, -d, -d]); }
  }
  r.skipped = skipped; return r;
}
/* dishes to suggest for a country, best known first */
const popular = c => FOODS.filter(f => f.cc?.has(c)).sort((a, b) => (b.star?.has(c) || 0) - (a.star?.has(c) || 0) || (a.cc.size > 12) - (b.cc.size > 12));
const region = c => Object.keys(REGION).find(r => REGION[r].includes(c));
if (typeof module !== 'undefined') module.exports = { FOODS, find, estimate, popular, region, INDEX };
