{
// ---------- basics
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], DAYN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const todayKey = DAYS[(new Date().getDay() + 6) % 7];
const MNAME = { quads: 'Quads', hams: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', adductors: 'Inner thighs', hipflexors: 'Hip flexors', chest: 'Chest', abs: 'Abs', obliques: 'Obliques', serratus: 'Serratus', lats: 'Lats', upperback: 'Upper back', lowerback: 'Lower back', traps: 'Traps', delts: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms' };
const LIVE = !window.claude ? 'live/' : 'https://shidosean.github.io/form-check-live/live/', LIVE_EX = ['squat', 'bw-squat', 'goblet-squat', 'lunge', 'pushup', 'plank', 'rdl', 'deadlift', 'ohp', 'curl'];
const NO_LIVE = new Set(['kb-halo', 'kb-windmill', 'kb-turkish-get-up', 'kb-suitcase-carry', 'kb-waiter-walk', 'kb-rack-carry', 'kb-around-the-world', 'kb-figure-8', 'kb-side-bend', 'kb-lateral-lunge', 'kb-cossack-squat', 'kb-pullover']);   // moves the live coach can't count
const canLive = id => !!BY[id] && !NO_LIVE.has(id);
const liveLink = (id, cls = 'btn') => canLive(id) ? `<a class="${cls}" href="${LIVE}?ex=${encodeURIComponent(id)}"${STANDALONE ? '' : ' target="_blank" rel="noopener"'}>● Go live</a>` : '';
const liveWorkoutHref = (day, from = 0, set = 1) => { const all = week[day].items.filter(it => BY[it.id]), its = all.filter(it => canLive(it.id)), nxt = all.slice(from).find(it => canLive(it.id)), i = Math.max(0, its.indexOf(nxt));
  return `${LIVE}?w=${encodeURIComponent(its.map(it => `${it.id}:${it.sets}:${it.reps}:${it.secs}`).join(','))}&day=${day}&date=${dateOf(day)}${fuel.kg > 0 ? `&kg=${fuel.kg}` : ''}${from ? `&i=${i}` : ''}${set > 1 ? `&s=${set}` : ''}`; };
const liveWorkoutLink = (day, cls = 'btn', from = 0, set = 1, label = '● Live workout') => `<a class="${cls}" href="${liveWorkoutHref(day, from, set)}"${STANDALONE ? '' : ' target="_blank" rel="noopener"'}>${label}</a>`;
const MINFO = { quads: 'Front of the thigh. Straightens the knee to drive you up.', hams: 'Back of the thigh. Bends the knee and pulls the hips through.', glutes: 'Your bum. The strongest hip muscle: drives the hips forward and up.', calves: 'Lower leg. Points the foot and pushes you onto your toes.', adductors: 'Inner thigh. Helps power you out of the bottom and keeps the knees steady.', hipflexors: 'Front of the hip. Lifts the knees and legs.', chest: 'Pecs. Push the arms forward and bring them together.', abs: 'Six-pack. Brace the trunk and curl the ribs toward the hips.', obliques: 'Sides of the waist. Brace and stop the trunk twisting.', serratus: 'Along the ribs under the armpit. Moves and steadies the shoulder blades.', lats: 'The wide back muscles. Pull the arms down and back.', upperback: 'Between the shoulder blades. Squeezes them together and holds posture.', lowerback: 'Spinal erectors. Keep the spine straight under load.', traps: 'Top of the shoulders. Shrug and steady the shoulder blades.', delts: 'Shoulder caps. Lift and press the arms.', biceps: 'Front of the upper arm. Bends the elbow.', triceps: 'Back of the upper arm. Straightens the elbow.', forearms: 'Grip and wrist strength.' };
const GROUPS = [['Chest', ['chest']], ['Back', ['lats', 'upperback']], ['Shoulders', ['delts']], ['Biceps', ['biceps']], ['Triceps', ['triceps']], ['Quads', ['quads']], ['Hamstrings', ['hams']], ['Glutes', ['glutes']], ['Calves', ['calves']], ['Core', ['abs', 'obliques']]];
const ICON = {
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 14l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 10l6 6 6-6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  swap: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7"/></svg>',
};
let LIB = [], BY = {}, SRC = {}, CAMS = {};
let week = Object.fromEntries(DAYS.map(d => [d, { rest: false, items: [] }]));
let log = { done: [] };
// Workout history: [{t (ms id), d (YYYY-MM-DD), day, src: 'live'|'player', mins, kc, ex: [{id, sets: [{r reps | h secs, s form score}]}]}]
let hist = [];
const HMAX = 150;
function mergeHist(a, b) { const m = new Map(); for (const x of [...(a || []), ...(b || [])]) if (x && x.t && x.d && Array.isArray(x.ex)) m.set(x.t, x); return [...m.values()].sort((x, y) => x.t - y.t).slice(-HMAX); }
function addHist(entry) { hist = mergeHist(hist, [entry]); store.save('hist'); }
// Calories: MET × body weight (kg) × hours, using 2024 Adult Compendium values for a whole session (sets + rests).
const MET_HEAVY = new Set(['squat', 'front-squat', 'deadlift', 'rdl', 'hip-thrust', 'kb-deadlift', 'kb-sumo-deadlift', 'kb-suitcase-deadlift', 'kb-goblet-squat', 'kb-front-squat', 'kb-good-morning']); // 02052 squats/deadlift: 5.0
const MET_CORE = new Set(['plank', 'crunch', 'leg-raise', 'dead-bug', 'back-ext', 'glute-bridge', 'kb-situp', 'kb-dead-bug', 'kb-glute-bridge', 'kb-side-bend']); // 02024 calisthenics light: 2.8
const MET_CARDIO = new Set(['mountain-climber', 'jumping-jack', 'kb-clean', 'kb-high-pull', 'kb-push-press', 'kb-clean-press', 'kb-thruster', 'kb-figure-8']); // 02020 / 02040 (kettlebell circuits) vigorous: 7.5
const MET_SWING = new Set(['kb-swing', 'kb-swing-1arm', 'kb-american-swing', 'kb-snatch']);       // 02058 kettlebell swings: 9.8
const MET_BWHARD = new Set(['pullup', 'chinup', 'dips']);
const metOf = id => MET_SWING.has(id) ? 9.8 : MET_HEAVY.has(id) ? 5 : MET_CARDIO.has(id) ? 7.5 : MET_CORE.has(id) ? 2.8 : MET_BWHARD.has(id) ? 3.5 : (BY[id] && BY[id].eq === 'Bodyweight') ? 3 : 3.5; // 02056 bodyweight 3.0, 02054 weights 3.5
const kcalOf = (id, ms) => metOf(id) * (fuel.kg > 0 ? fuel.kg : 75) * ms / 3600000;
// planned kcal for sets x reps (or timed sets): each rep takes the move's tempo; 60 s rest after each set (MET values cover the rests too)
const SET_REST = 60;
const itemKcal = (id, sets, reps, secs) => { const ex = BY[id]; if (!ex) return 0; const work = ex.note ? (secs || 30) : (reps || 10) * ex.tempo.reduce((a, b) => a + b, 0); return Math.max(1, Math.round(kcalOf(id, sets * (work + SET_REST) * 1000))); };
const kcalTxt = k => `≈ ${k} kcal`;
const weekKcal = () => { const a = dateOf('mon'), b = dateOf('sun'); return Math.round(Object.entries(log.kc || {}).reduce((t, [d, k]) => d >= a && d <= b ? t + k : t, 0)); };   // dates (YYYY-MM-DD) of completed sessions
const ymd = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
const dateOf = d => { const t = new Date(); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() - ((t.getDay() + 6) % 7) + DAYS.indexOf(d)); return ymd(t); };
const isDone = d => log.done.includes(dateOf(d));
let fuel = { sex: 'm', age: 35, cm: 178, kg: 82, act: 1.55, units: 'metric', days: 3, where: 'gym', goalId: null, bf: 0 };
let selDay = todayKey, adding = null;

// ---------- storage: the viewer's Claude account when available, else this phone
const store = {
  db: null, uid: null, mode: 'local', timers: {},
  local(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('fc:' + k) || 'null'); localStorage.setItem('fc:' + k, JSON.stringify(v)); } catch (e) { return null; } },
  async init() {
    const cached = DAYS.map(d => this.local(d)); cached.forEach((v, i) => { if (v) week[DAYS[i]] = v; });
    const f = this.local('fuel'); if (f) fuel = Object.assign(fuel, f);
    const lg = this.local('log'); if (lg && Array.isArray(lg.done)) log = lg;
    const hs = this.local('hist'); if (hs && Array.isArray(hs.list)) hist = mergeHist(hs.list);
    note(); renderAll();
    try {
      if (!window.claude || !claude.use) return;
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      if (!db || !user) return;
      const uid = await user.id(); if (!uid) return;
      this.db = db; this.uid = uid;
      const got = await Promise.race([
        Promise.all([...DAYS, 'fuel', 'log', 'hist'].map(k => db.doc(`data/users/${uid}/${k}`).get())),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))]);
      got.forEach((snap, i) => {
        const k = [...DAYS, 'fuel', 'log', 'hist'][i];
        if (k === 'hist') { const v = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : null; const n0 = hist.length; hist = mergeHist(v && Array.isArray(v.list) ? v.list : [], hist); this.local('hist', { list: hist }); if (hist.length > (v && v.list ? v.list.length : 0)) this.save('hist'); return; }
        if (snap.exists) { const v = JSON.parse(JSON.stringify(snap.data())); if (k === 'log') { if (Array.isArray(v.done)) log = { done: v.done.filter(x => typeof x === 'string') }; if (Array.isArray(v.w)) log.w = v.w; if (v.kc && typeof v.kc === 'object') log.kc = v.kc; const lk = this.local('log'); if (lk && lk.kc) log.kc = Object.assign({}, lk.kc, log.kc); this.local('log', log); return; } if (k === 'fuel') fuel = Object.assign(fuel, v); else week[k] = { rest: !!v.rest, items: v.items || [], ...(Array.isArray(v.extra) ? { extra: v.extra } : {}), ...(typeof v.wk === 'string' ? { wk: v.wk } : {}), ...(Array.isArray(v.alt) ? { alt: v.alt, mode: v.mode === 'home' ? 'home' : 'gym' } : {}) }; this.local(k, k === 'fuel' ? fuel : week[k]); }
      });
      if (this.local('fig') == null && window.FormFigure) FormFigure.setBody(fuel.sex, false);   // figure follows the Goal tab's sex until picked
      this.mode = 'account'; note(); renderAll();
    } catch (e) { this.db = null; note(); }
  },
  save(k) {
    const v = k === 'fuel' ? fuel : k === 'log' ? log : k === 'hist' ? { list: hist } : week[k]; this.local(k, v);
    if (!this.db) return;
    clearTimeout(this.timers[k]);
    this.timers[k] = setTimeout(() => { this.db.doc(`data/users/${this.uid}/${k}`).set(JSON.parse(JSON.stringify(v))).catch(() => { this.db = null; this.mode = 'local'; note(); }); }, 600);
  },
};
function note() { $('#saveNote').textContent = store.mode === 'account' ? 'Saved to your Claude account' : 'Saved on this phone'; }

// ---------- routing (tabs are driven in script; the hash only mirrors them where the viewer allows)
const TABS = ['plan', 'library', 'check', 'fuel'];
let tab = TABS.includes((location.hash || '').slice(1)) ? location.hash.slice(1) : 'plan';
function go(t) { tab = t; try { if (location.hash !== '#' + t) location.hash = t; } catch (e) {} route(); }
function route() {
  $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + tab));
  $$('.tabs button').forEach(a => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (tab === 'plan') renderPlan();
  if (tab === 'library') renderLib();
  if (tab === 'check') renderCheck();
  if (tab === 'fuel') renderFuel();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== tab) { tab = h; route(); } });
$('.tabs').addEventListener('click', e => { const a = e.target.closest('[data-tab]'); if (!a) return; e.preventDefault(); go(a.dataset.tab); });

function thumb(canvas, ex, mix = .62) { FormFigure.animate(canvas, ex, { mix, offset: 0 }); }

// ---------- PLAN
let uidN = Date.now();
// Optional extra activity per day (cardio etc.), MET values for a rough kcal estimate
const EXTRA = { swim: ['Swim', 6], run: ['Run', 8], cycle: ['Cycle', 7], walk: ['Walk', 3.5], row: ['Rowing', 7], hike: ['Hike', 6], yoga: ['Yoga', 2.5], sport: ['Sport', 7] };
function extraHtml(w) {
  const kg = fuel.kg > 0 ? fuel.kg : 75, xs = w.extra || [];
  return `<div class="extra"><div class="xhead"><h3>Extra activity</h3><small class="muted">Optional, separate from the workout</small></div>
    ${xs.map((x, j) => { const e = EXTRA[x.t] || ['Activity', 5]; return `<div class="xrow" data-x="${j}"><div><b>${esc(e[0])}</b> <small>≈ ${Math.round(e[1] * kg * x.mins / 60)} kcal</small></div><button class="icon" data-xrm aria-label="Remove ${esc(e[0])}">${ICON.x}</button>
      <div class="xmins">${[15, 30, 45, 60].map(m => `<button class="chip" data-xm="${m}" aria-pressed="${x.mins === m}">${m} min</button>`).join('')}<span class="step"><button data-xd="-5" aria-label="5 minutes less">−</button><output>${x.mins}</output><small>min</small><button data-xd="5" aria-label="5 minutes more">+</button></span></div></div>`; }).join('')}
    <div class="xadd scroll">${Object.entries(EXTRA).map(([k, e]) => `<button class="chip" data-xadd="${k}">+ ${esc(e[0])}</button>`).join('')}</div></div>`;
}
// ---------- TODAY: the first thing you see, a reason to come back every day
const TIPS = ['Sleep is the best recovery tool there is: aim for 7 to 9 hours.', 'Stop most sets with 1 to 3 reps left in the tank. Close to failure builds muscle; grinding every set just adds fatigue.',
  'Protein: about 1.6 g per kg of body weight a day, spread over 3 to 5 meals.', 'Skip the ice bath straight after lifting: it blunts muscle growth. Save it for game days.',
  'Add weight or a rep each week, a little at a time. Small, steady jumps win.', 'Big lifts: rest 2 to 3 minutes. Small moves: 60 to 90 seconds.',
  'Lift before cardio, or split them by 6 hours, to keep your power.', 'In the heat, drink water and add a pinch of salt. Losing 2% body weight in sweat costs performance.',
  'Creatine, 3 to 5 g a day, is the best-proven supplement for strength and muscle.', 'Sore? Light movement eases it faster than sitting still.',
  'Every 4 to 8 weeks, take an easy week: same weights, half the sets.', 'Hips drive the kettlebell swing. The arms are just ropes.',
  'Full range of motion builds more muscle than half reps.', 'Consistency beats intensity. The workout you do beats the perfect one you skip.'];
function streakDays() {
  let n = 0; const d = new Date();
  for (let i = 0; i < 180; i++) {
    const dt = new Date(d); dt.setDate(d.getDate() - i);
    const key = DAYS[(dt.getDay() + 6) % 7], planned = week[key] && !week[key].rest && week[key].items.length;
    if (log.done.includes(ymd(dt))) { n++; continue; }
    if (i === 0 || !planned) continue;   // today isn't over yet; rest and empty days don't break a streak
    break;
  }
  return n;
}
function renderToday() {
  const el = $('#todayCard'); if (!el) return;
  const w = week[todayKey], items = w.rest ? [] : w.items.filter(it => BY[it.id]), done = isDone(todayKey) && items.length;
  const planned = DAYS.filter(d => !week[d].rest && week[d].items.length), doneN = planned.filter(isDone).length, pct = planned.length ? doneN / planned.length : 0;
  const mins = Math.round(items.reduce((a, it) => a + it.sets * (BIG.has(it.id) ? 2.6 : 1.8), 0));
  const title = w.rest ? 'Rest day' : !items.length ? 'Nothing planned yet' : w.wk && KBW[w.wk] ? KBW[w.wk].name : `${items.length} exercise${items.length > 1 ? 's' : ''} · about ${mins} min`;
  const sub = w.rest ? 'Recovery is when you get stronger. A walk or a stretch is perfect.' : !items.length ? 'Add exercises below, or pick a ready-made workout.' : done ? 'Done today. That\u2019s how it\u2019s built.' : `First up: ${BY[items[0].id].name}`;
  const st = streakDays(), day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 864e5), tip = TIPS[day % TIPS.length];
  const showId = items.length ? items[0].id : w.rest ? 'plank' : 'kb-swing';
  el.innerHTML = `<div class="t-fig"><canvas id="todayFig"></canvas></div>
    <div class="t-main"><small>Today · ${DAYN[DAYS.indexOf(todayKey)]}</small><h2>${esc(title)}</h2><p>${esc(sub)}</p>
      <div class="t-stats"><div><b>${st}</b><span>day streak${st ? ' 🔥' : ''}</span></div><div class="t-ring" style="--p:${Math.round(pct * 100)}"><b>${doneN}/${planned.length || 0}</b><span>this week</span></div></div>
      ${items.length && !done ? `<div class="t-btns"><button class="btn hot" data-today="start">▶ Start today</button>${liveWorkoutLink(todayKey, 'btn t-live')}</div>` : ''}</div>
    <p class="t-tip"><b>Tip</b> ${esc(tip)}</p>`;
  const c = $('#todayFig'); if (c && BY[showId]) FormFigure.animate(c, BY[showId], { slow: SPEEDS[1][1], view3d: true });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-today="start"]'); if (b) { selDay = todayKey; startWorkout(todayKey); } });
function renderPlan() {
  renderToday();
  $('#week').innerHTML = DAYS.map((d, i) => {
    const w = week[d], n = w.items.length;
    return `<button class="day ${d === todayKey ? 'is-today' : ''} ${isDone(d) && n && !w.rest ? 'done' : ''}" data-day="${d}" aria-pressed="${d === selDay}"><b>${DAYN[i].slice(0, 3)}</b><span>${w.rest ? 'Rest' : isDone(d) && n ? '✓ Done' : n ? n + ' ex' : '–'}</span></button>`;
  }).join('');
  const w = week[selDay], di = DAYS.indexOf(selDay);
  let body;
  if (w.rest) body = `<div class="rest"><h3>Rest day</h3><p class="muted">Recovery is when you get stronger. A walk or light stretching is fine.</p></div>`;
  else if (!w.items.length) body = `<div class="empty"><p>Nothing planned for ${DAYN[di]} yet.</p><button class="btn hot" data-act="workouts">Pick a ready-made workout</button>${DAYS.every(d => !week[d].items.length) ? '<button class="btn" data-act="starter">Load a starter week (3 days, full body)</button>' : ''}</div>`;
  else body = (w.wk && KBW[w.wk] ? `<details class="notice kbw-note"><summary><b>${esc(KBW[w.wk].name)}</b><span>How to do it</span></summary><p>${esc(KBW[w.wk].how)}</p></details>` : '') + `<ul class="items">${w.items.map((it, i) => {
    const ex = BY[it.id]; if (!ex) return '';
    const timed = !!ex.note;
    return `<li class="item" data-i="${i}"><div class="stage"><canvas data-thumb="${esc(ex.id)}"></canvas></div>
      <div><button class="linklike" data-open="${esc(ex.id)}" style="all:unset;cursor:pointer"><h3>${esc(ex.name)}</h3></button>
      <div class="m">${ex.primary.map(m => MNAME[m]).join(', ')} · <b class="kc">${kcalTxt(itemKcal(ex.id, it.sets, it.reps, it.secs))}</b></div>
      <div class="steppers"><span class="step"><button data-st="sets" data-d="-1" aria-label="Fewer sets">−</button><output>${it.sets}</output><small>sets</small><button data-st="sets" data-d="1" aria-label="More sets">+</button></span>
      <span class="step"><button data-st="${timed ? 'secs' : 'reps'}" data-d="-1" aria-label="Less">−</button><output>${timed ? it.secs : it.reps}</output><small>${timed ? 'sec' : 'reps'}</small><button data-st="${timed ? 'secs' : 'reps'}" data-d="1" aria-label="More">+</button></span></div></div>
      <div class="row-act"><button class="icon" data-mv="-1" aria-label="Move up">${ICON.up}</button><button class="icon" data-mv="1" aria-label="Move down">${ICON.down}</button><button class="icon" data-rm aria-label="Remove">${ICON.x}</button></div></li>`;
  }).join('')}</ul>`;
  const swap = w.alt && !w.rest ? `<button class="chip" data-act="swap" aria-label="${w.mode === 'home' ? 'Home' : 'Gym'} workout, switch to ${w.mode === 'home' ? 'gym' : 'home'}">${ICON.swap}${w.mode === 'home' ? 'Home' : 'Gym'}</button>` : '';
  $('#dayCard').innerHTML = `<div class="dayhead"><h2>${DAYN[di]}</h2>${swap}
    <button class="chip" data-act="rest" aria-pressed="${w.rest}">Rest day</button></div>
    ${!w.rest && w.items.length ? `<div class="startbar"><button class="btn hot pstart" data-act="start">▶ Start workout</button>${liveWorkoutLink(selDay, 'btn pstart plive')}<small>${w.items.length} exercises · ${w.items.reduce((a, it) => a + it.sets, 0)} sets · ${kcalTxt(w.items.reduce((a, it) => a + itemKcal(it.id, it.sets, it.reps, it.secs), 0))}</small></div>` : ''}${body}
    ${!w.rest && w.items.length ? (isDone(selDay) ? `<div class="donebar on"><button class="btn donebtn" data-act="undone" aria-pressed="true"><span>✓</span> Session completed</button><small>Tap to undo</small></div>`
      : dateOf(selDay) > ymd(new Date()) ? `<div class="donebar"><button class="btn donebtn" disabled>Mark completed on ${DAYN[di]}</button></div>`
      : `<div class="donebar"><button class="btn hot donebtn" data-act="done"><span>✓</span> Mark session completed</button></div>`) : ''}
    ${extraHtml(w)}
    <div class="dayfoot">${w.rest ? '' : '<button class="btn" data-act="add">+ Add exercise</button>'}
    <select id="copyTo" aria-label="Copy this day to" style="width:auto"><option value="">Copy this day to…</option>${DAYS.filter(d => d !== selDay).map(d => `<option value="${d}">${DAYN[DAYS.indexOf(d)]}</option>`).join('')}</select></div>`;
  $$('#dayCard canvas[data-thumb]').forEach(c => thumb(c, BY[c.dataset.thumb]));
  renderVolume();
}
$('#volCard').addEventListener('click', e => { if (e.target.closest('[data-act=checkin]')) { go('fuel'); setTimeout(() => { const p = $('#progress'); if (p) p.scrollIntoView({ block: 'start' }); }, 120); } });
function renderVolume() {
  const sets = Object.fromEntries(GROUPS.map(g => [g[0], 0]));
  for (const d of DAYS) if (!week[d].rest) for (const it of week[d].items) {
    const ex = BY[it.id]; if (!ex) continue;
    for (const [g, ms] of GROUPS) { if (ex.primary.some(m => ms.includes(m))) sets[g] += it.sets; else if (ex.secondary.some(m => ms.includes(m))) sets[g] += it.sets / 2; }
  }
  const days = DAYS.filter(d => !week[d].rest && week[d].items.length).length;
  const planned = DAYS.filter(d => !week[d].rest && week[d].items.length), doneN = planned.filter(isDone).length, mon = dateOf('mon');
  const weeksIn = (() => { let n = 0; const t = new Date(mon + 'T12:00:00'); for (;;) { const a = ymd(t), e = new Date(t); e.setDate(e.getDate() + 6); const b = ymd(e); if (log.done.some(x => x >= a && x <= b)) { n++; t.setDate(t.getDate() - 7); } else break; } return n; })();
  const lastW = (log.w || []).map(x => x[0]).sort().pop(), dueIn = lastW ? daysAgo(lastW) : null;
  $('#volCard').innerHTML = `${dueIn == null || dueIn >= 7 ? `<button class="checkin" data-act="checkin"><b>Weekly check-in ${dueIn == null ? '' : 'due'}</b><span>${dueIn == null ? 'Log your weight and progress photos to track change.' : `Last one ${dueIn} days ago.`} Open →</span></button>` : ''}<h2>This week</h2><div class="prog"><b>${doneN}<small>/${planned.length}</small></b><span>sessions done${doneN && doneN === planned.length ? ' · full week ✓' : ''}</span></div>${weekKcal() ? `<p class="kcalw">🔥 <b>${weekKcal()}</b> kcal burned in workouts this week</p>` : ''}
    <div class="vbar" style="margin:6px 0 4px"><i style="width:${planned.length ? doneN / planned.length * 100 : 0}%"></i></div>
    <p class="muted small" style="margin:6px 0 16px">${log.done.length} session${log.done.length === 1 ? '' : 's'} completed in total${weeksIn > 1 ? ` · ${weeksIn} weeks in a row` : ''}.</p>
    <h2>Weekly sets per muscle</h2><p class="muted small">${days} training day${days === 1 ? '' : 's'}. Aim for about 10–20 hard sets per muscle a week for growth (half credit for secondary muscles). Marks show 10 and 20.</p>
    ${GROUPS.map(([g]) => { const v = sets[g]; return `<div class="vrow"><span>${g}</span><span class="vbar"><i style="width:${Math.min(100, v / 20 * 100)}%;${v < 10 ? 'opacity:.55' : ''}"></i></span><b>${+v.toFixed(1)}</b></div>`; }).join('')}
    <p class="muted small">Source: ${esc(SRC.schoen17)}</p>`;
  renderHist();
}
const fdate = d => { const x = new Date(d + 'T12:00:00'); return x.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
const setTxt = st => st.h != null ? `${Math.round(st.h)}s` : `${st.r}`;
const avgS = sets => { const v = sets.map(x => x.s).filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
const scCol = v => v == null ? 'var(--mute)' : v >= 85 ? '#16A34A' : v >= 65 ? '#D97706' : '#DC2626';
function renderHist() {
  const el = $('#histCard'); if (!el) return;
  if (!hist.length) { el.innerHTML = `<h2>Workout history</h2><p class="muted small">Finish a workout (▶ Start workout or ● Live workout) and every set is saved here: reps, holds and, with the live coach, a form score for each set.</p>`; return; }
  const list = hist.slice().reverse().slice(0, 12);
  el.innerHTML = `<h2>Workout history</h2><p class="muted small">${hist.length} workout${hist.length === 1 ? '' : 's'} saved. Tap one for every set.</p>
    ${list.map(h => `<details class="hrow"><summary><div><b>${fdate(h.d)}</b><span class="htag ${h.src}">${h.src === 'live' ? '● Live' : '▶ Player'}</span></div><small>${h.ex.length} exercise${h.ex.length === 1 ? '' : 's'} · ${h.ex.reduce((a, x) => a + x.sets.length, 0)} sets · ${h.mins} min${h.kc ? ` · 🔥 ${h.kc} kcal` : ''}</small></summary>
      ${h.ex.map(x => { const ex = BY[x.id], a = avgS(x.sets); return `<div class="hex"><span>${esc(ex ? ex.name : x.id)}</span><span class="hsets">${x.sets.map(st => `<i style="border-color:${scCol(st.s)}">${setTxt(st)}</i>`).join('')}</span>${a != null ? `<b style="color:${scCol(a)}">${a}</b>` : '<b></b>'}</div>`; }).join('')}
      <p class="muted small" style="margin:6px 0 0">${h.src === 'live' ? 'Reps counted by the live coach; ring colour is the form score for that set.' : 'Sets ticked off in the player at the planned reps.'}</p></details>`).join('')}`;
}
function exProgress(id) {
  const rows = hist.map(h => { const x = h.ex.find(e => e.id === id); return x && x.sets.length ? { d: h.d, src: h.src, sets: x.sets } : null; }).filter(Boolean).slice(-10);
  if (!rows.length) return '';   // nothing to show yet: keep the page clean
  const hold = rows.some(r => r.sets.some(st => st.h != null)), tot = r => r.sets.reduce((a, st) => a + (hold ? (st.h || 0) : (st.r || 0)), 0);
  const mx = Math.max(...rows.map(tot), 1), best = Math.max(...rows.flatMap(r => r.sets.map(st => hold ? (st.h || 0) : (st.r || 0))));
  const sc = rows.map(r => avgS(r.sets)).filter(v => v != null), first = rows[0], last = rows[rows.length - 1];
  const W = 300, H = 110, T = 16, bw = W / Math.max(rows.length, 5);
  return `<h3>Your progress</h3><p class="muted small" style="margin:0 0 6px">Total ${hold ? 'seconds held' : 'reps'} per workout, last ${rows.length}. Best single set: <b>${Math.round(best)}${hold ? ' s' : ' reps'}</b>${sc.length ? ` · latest form score <b style="color:${scCol(sc[sc.length - 1])}">${sc[sc.length - 1]}</b>` : ''}.</p>
    <svg class="pchart" viewBox="0 0 ${W} ${H + T + 18}" role="img" aria-label="Progress chart">${rows.map((r, k) => { const v = tot(r), h = Math.max(3, v / mx * H), a = avgS(r.sets); return `<rect x="${k * bw + 4}" y="${T + H - h}" width="${bw - 8}" height="${h}" rx="4" fill="${a != null ? scCol(a) : '#FF5A1F'}" opacity=".9"/><text x="${k * bw + bw / 2}" y="${T + H - h - 4}" text-anchor="middle" font-size="11" fill="currentColor">${Math.round(v)}</text><text x="${k * bw + bw / 2}" y="${T + H + 14}" text-anchor="middle" font-size="9" fill="currentColor" opacity=".6">${r.d.slice(8)}/${r.d.slice(5, 7)}</text>`; }).join('')}</svg>
    ${rows.length > 1 ? `<p class="muted small">${tot(last) > tot(first) ? `Up from ${Math.round(tot(first))} to ${Math.round(tot(last))} since ${fdate(first.d)}. Keep going.` : tot(last) < tot(first) ? `Down from ${Math.round(tot(first))} to ${Math.round(tot(last))}. If you added weight, that's expected.` : 'Holding steady. Try one more rep or a little more weight next time.'}</p>` : ''}`;
}
const STARTER = {
  mon: [['squat', 3, 8], ['bench-press', 3, 8], ['bent-row', 3, 10], ['plank', 3, 0, 30]],
  wed: [['rdl', 3, 8], ['ohp', 3, 8], ['lat-pulldown', 3, 10], ['lunge', 3, 10], ['crunch', 3, 15]],
  fri: [['leg-press', 3, 10], ['pushup', 3, 12], ['cable-row', 3, 10], ['curl', 3, 12], ['pushdown', 3, 12]],
};
// Full-body kettlebell workouts: [id, sets, reps, secs]. Reps marked "each side" in `how` are per side.
const KBW = {
  'kb-daily': { name: 'Daily full body (one bell)', level: 'Beginner+', mins: 25, days: 'Every day: 2 rounds most days, 3 rounds on fresh days',
    how: 'Made for one 20 kg bell. A circuit: one set of each move in order, rest 60 s, repeat for 2 rounds (3 on days you feel fresh). Rows, presses, lunges and carries: reps on each side. Pushes and pulls are balanced, every muscle group gets work, and the hinge and core moves protect the back. If you cannot press 20 kg strictly 5 times a side, do the half-kneeling press as holds at the top for 10 s instead, and build up. Skip a day or do 1 easy round if you are sore or your back grumbles; stop any move that hurts.',
    items: [['kb-swing', 3, 15], ['kb-goblet-squat', 3, 10], ['kb-row', 3, 10], ['kb-floor-press', 3, 8], ['kb-half-kneeling-press', 3, 5], ['kb-lateral-lunge', 3, 6], ['kb-suitcase-carry', 3, 0, 30], ['kb-dead-bug', 3, 8], ['kb-calf-raise', 3, 15]] },
  'kb-start': { name: 'Beginner full body', level: 'Beginner', mins: 30, days: '3 days a week, a rest day between',
    how: 'Straight sets: finish all sets of one exercise, then move on. Rest 60–90 s between sets. Presses, rows and carries: do the reps on each side. Pick a bell you could lift 3–4 more times at the end of each set.',
    items: [['kb-goblet-squat', 3, 10], ['kb-deadlift', 3, 10], ['kb-press', 3, 8], ['kb-row', 3, 10], ['kb-swing', 3, 15], ['kb-suitcase-carry', 2, 0, 30]] },
  'kb-ss': { name: 'Simple & Sinister', level: 'All levels', mins: 20, days: '5–6 days a week (Pavel Tsatsouline)',
    how: '100 one-arm swings: 10 every 30 s, switching hands each set (about 5 min). Rest 1 min. Then 10 get-ups: 1 each minute, alternating sides (about 10 min). Move up a bell size once this feels strong on most days.',
    items: [['kb-swing-1arm', 10, 10], ['kb-turkish-get-up', 10, 1]] },
  'kb-strength': { name: 'Full-body strength', level: 'Intermediate', mins: 40, days: '2–3 days a week',
    how: 'Heavier bell, lower reps. Rest 2 min between sets. Clean, squat, press, single-leg deadlift and windmill: reps on each side. Stop a set if your form slips.',
    items: [['kb-clean', 4, 5], ['kb-front-squat', 4, 6], ['kb-press', 4, 5], ['kb-gorilla-row', 4, 8], ['kb-single-leg-rdl', 3, 8], ['kb-windmill', 2, 5]] },
  'kb-burn': { name: 'Fat-burn circuit', level: 'Beginner+', mins: 25, days: '2–4 days a week',
    how: 'Best as a circuit: one set of each move back to back, rest 60–90 s, repeat for 4 rounds. Renegade rows and lunges: reps on each side. Use a lighter bell than for strength work and keep moving.',
    items: [['kb-swing', 4, 20], ['kb-goblet-squat', 4, 12], ['kb-renegade-row', 4, 8], ['kb-thruster', 4, 10], ['kb-high-pull', 4, 12], ['kb-racked-lunge', 4, 8]] },
  'kb-power': { name: 'Power & conditioning', level: 'Advanced', mins: 35, days: '2 days a week',
    how: 'Explosive work first while you are fresh. Snatch, clean & press and get-up: reps on each side. Rest 60–90 s between sets, 2 min before the get-ups. Only do snatches once your swing and clean are solid.',
    items: [['kb-swing', 5, 15], ['kb-snatch', 5, 5], ['kb-clean-press', 4, 5], ['kb-push-press', 3, 6], ['kb-turkish-get-up', 3, 1]] },
};
function workoutKcal(k) { return KBW[k].items.reduce((a, [id, st, r, sec]) => a + itemKcal(id, st, r, sec), 0); }
function openWorkouts() {
  const kg = fuel.kg > 0 ? fuel.kg : 75;
  $('#sheetIn').innerHTML = `<div class="sheet-top"><h2 id="sheetTitle">Ready-made workouts</h2><button class="icon" data-close aria-label="Close">${ICON.x}</button></div>
  <div class="wk-wrap"><p class="muted small">Full-body kettlebell sessions. Open one to see the moves, then put it on a day (or every day). Calories are estimates for ${Math.round(kg)} kg, including rests.</p>
  ${Object.entries(KBW).map(([k, w]) => `<details class="kbw-card"><summary><div><b>${esc(w.name)}</b><small>${esc(w.level)} · ${w.mins} min · ${kcalTxt(workoutKcal(k))}</small></div><span class="kbw-n">${w.items.length} moves</span></summary>
    <p class="small muted">${esc(w.days)}</p><details class="how"><summary>How to do it</summary><p class="small">${esc(w.how)}</p></details>
    <ol class="kbw-list">${w.items.map(([id, st, r, sec], n) => `<li><button class="linkish" data-wopen="${k}" data-n="${n}">${esc(BY[id] ? BY[id].name : id)}</button><span>${st} × ${r ? r + (r === 1 ? ' rep' : ' reps') : sec + ' s'}<small>${kcalTxt(itemKcal(id, st, r, sec))}</small></span></li>`).join('')}</ol>
    <button class="btn wk-view" data-wopen="${k}" data-n="0">▶ Walk through the moves</button>
    <div class="kbw-add"><select data-kbday="${k}" aria-label="Day for ${esc(w.name)}"><option value="all">Every day (Mon–Sun)</option>${DAYS.map((d, i) => `<option value="${d}" ${d === selDay ? 'selected' : ''}>${DAYN[i]}${week[d].items.length && !week[d].rest ? ' (replaces ' + week[d].items.length + ')' : ''}</option>`).join('')}</select><button class="btn hot" data-kbput="${k}">Put on this day</button></div></details>`).join('')}</div>`;
  $('#sheet').classList.add('on'); $('#sheetIn').scrollTop = 0; document.body.style.overflow = 'hidden';
  $('#sheetIn').onclick = ev => {
    if (ev.target.closest('[data-close]')) return closeSheet();
    const wo = ev.target.closest('[data-wopen]');
    if (wo) { const k = wo.dataset.wopen, w = KBW[k]; openDetail(w.items[+wo.dataset.n][0], { from: w.name, list: w.items.map(([id, st, r, sec]) => [id, st, r || 0, sec || 0]), i: +wo.dataset.n, back: 'workouts' }); return; }
    const kp = ev.target.closest('[data-kbput]');
    if (kp) { const k = kp.dataset.kbput, w = KBW[k], v = $(`#sheetIn [data-kbday="${k}"]`).value, ds = v === 'all' ? DAYS : [v];
      for (const d of ds) { week[d] = { rest: false, wk: k, items: w.items.map(([id, st, r, sec]) => newItem(id, st, r || 10, sec || 30)), ...(week[d].extra ? { extra: week[d].extra } : {}) }; store.save(d); }
      selDay = v === 'all' ? todayKey : v; closeSheet(); go('plan'); }
  };
}

function newItem(id, sets = 3, reps = 10, secs = 30) { return { k: 'i' + (uidN++), id, sets, reps, secs }; }
$('#week').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (!b) return; selDay = b.dataset.day; renderPlan(); });
$('#dayCard').addEventListener('click', e => {
  const w = week[selDay], t = e.target.closest('button'); if (!t) return;
  const li = t.closest('[data-i]'), i = li ? +li.dataset.i : -1;
  if (t.dataset.act === 'rest') { w.rest = !w.rest; store.save(selDay); }
  else if (t.dataset.act === 'swap') { [w.items, w.alt] = [w.alt, w.items]; w.mode = w.mode === 'home' ? 'gym' : 'home'; store.save(selDay); }
  else if (t.dataset.act === 'start') { startWorkout(selDay); return; }
  else if (t.dataset.act === 'done') { const dt = dateOf(selDay); if (!log.done.includes(dt)) log.done.push(dt); log.done = log.done.slice(-400); store.save('log'); if (navigator.vibrate) try { navigator.vibrate([30, 40, 60]); } catch (e) {} }
  else if (t.dataset.act === 'undone') { log.done = log.done.filter(x => x !== dateOf(selDay)); store.save('log'); }
  else if (t.dataset.act === 'add') { adding = selDay; go('library'); return; }
  else if (t.dataset.xadd) { (w.extra = w.extra || []).push({ k: 'x' + (uidN++), t: t.dataset.xadd, mins: 30 }); store.save(selDay); }
  else if (t.dataset.xm || t.dataset.xd || 'xrm' in t.dataset) { const j = +t.closest('[data-x]').dataset.x, x = w.extra[j]; if ('xrm' in t.dataset) w.extra.splice(j, 1); else if (t.dataset.xm) x.mins = +t.dataset.xm; else x.mins = Math.max(5, Math.min(300, x.mins + +t.dataset.xd)); store.save(selDay); }
  else if (t.dataset.act === 'starter') { for (const d in STARTER) { week[d].items = STARTER[d].map(([id, s, r, sec]) => newItem(id, s, r || 10, sec || 30)); store.save(d); } }
  else if (t.dataset.open) { openDetail(t.dataset.open, { from: DAYN[DAYS.indexOf(selDay)], list: w.items.filter(it => BY[it.id]).map(it => [it.id, it.sets, it.reps, it.secs]) }); return; }
  else if (t.dataset.act === 'workouts') { openWorkouts(); return; }
  else if (t.dataset.st) { const it = w.items[i], k = t.dataset.st, step = k === 'secs' ? 5 : 1; it[k] = Math.max(k === 'secs' ? 5 : 1, Math.min(k === 'secs' ? 600 : 100, it[k] + step * +t.dataset.d)); store.save(selDay); }
  else if (t.dataset.mv) { const j = i + +t.dataset.mv; if (j < 0 || j >= w.items.length) return; [w.items[i], w.items[j]] = [w.items[j], w.items[i]]; store.save(selDay); }
  else if ('rm' in t.dataset) { w.items.splice(i, 1); store.save(selDay); }
  else return;
  renderPlan();
});
$('#dayCard').addEventListener('change', e => {
  if (e.target.id !== 'copyTo' || !e.target.value) return;
  const to = e.target.value; const src = week[selDay]; week[to] = { rest: src.rest, ...(src.wk ? { wk: src.wk } : {}), items: src.items.map(it => ({ ...it, k: 'i' + (uidN++) })), ...(src.extra && src.extra.length ? { extra: src.extra.map(x => ({ ...x, k: 'x' + (uidN++) })) } : {}), ...(src.alt ? { mode: src.mode, alt: src.alt.map(it => ({ ...it, k: 'i' + (uidN++) })) } : {}) };
  store.save(to); selDay = to; renderPlan();
});

// ---------- FIGURE BODY (male / female), used by every 3D figure
const figSexHtml = () => { const b = window.FormFigure && FormFigure.body ? FormFigure.body() : 'm';
  return `<div class="seg figsex" role="group" aria-label="Figure body"><button data-fig="m" aria-pressed="${b === 'm'}">Male</button><button data-fig="f" aria-pressed="${b === 'f'}">Female</button></div>`; };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fig]'); if (!b || !window.FormFigure) return;
  FormFigure.setBody(b.dataset.fig);
  $$('.figsex [data-fig]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.fig === b.dataset.fig)));
});
// ---------- LIBRARY
let cat = 'All';
// body-area chips also find moves from other groups (e.g. kettlebell) that train that area
const AREA = { Legs: ['quads', 'hams', 'glutes', 'calves', 'adductors', 'hipflexors'], Chest: ['chest'], Back: ['lats', 'upperback', 'lowerback', 'traps'],
  Shoulders: ['delts'], Arms: ['biceps', 'triceps', 'forearms'], Core: ['abs', 'obliques', 'serratus'] };
const inCat = (e, c) => c === 'All' || e.cat === c || (AREA[c] || []).some(m => e.primary.includes(m));
function renderLib() {
  const cats = ['All', ...new Set(LIB.map(e => e.cat))], eqs = ['All equipment', ...new Set(LIB.map(e => e.eq))];
  if (!$('#eq').options.length) $('#eq').innerHTML = eqs.map(q => `<option>${esc(q)}</option>`).join('');
  $('#cats').innerHTML = cats.map(c => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(c)}</button>`).join('');
  const q = $('#q').value.trim().toLowerCase(), eq = $('#eq').value;
  const list = LIB.filter(e => inCat(e, cat) && (eq === 'All equipment' || e.eq === eq) &&
    (!q || (e.name + ' ' + e.primary.concat(e.secondary).map(m => MNAME[m]).join(' ') + ' ' + e.eq).toLowerCase().includes(q)));
  $('#libCount').textContent = `${list.length} of ${LIB.length}`; $('#libFig').innerHTML = figSexHtml();
  const banner = adding ? `<div class="notice" style="grid-column:1/-1;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span style="margin-right:auto">Adding to <b>${DAYN[DAYS.indexOf(adding)]}</b>. Tap + on as many as you like.</span><button class="btn" data-done>Done</button></div>` : '';
  $('#lib').innerHTML = banner + list.map(e => `<div class="ex"><button style="all:unset;cursor:pointer;display:flex;flex-direction:column;gap:8px" data-open="${esc(e.id)}">
    <div class="stage"><canvas data-thumb="${esc(e.id)}"></canvas></div><h3>${esc(e.name)}</h3></button>
    <div class="m"><span>${esc(e.eq)} · ${e.primary.map(m => MNAME[m]).join(', ')}</span>${adding ? `<button class="icon" data-add="${esc(e.id)}" aria-label="Add ${esc(e.name)}" style="font-size:20px;font-weight:700">+</button>` : `<span class="badge ${e.check}">${e.check === 'full' ? 'Full check' : 'Guide'}</span>`}</div></div>`).join('');
  $$('#lib canvas[data-thumb]').forEach(c => thumb(c, BY[c.dataset.thumb]));
}
$('#wkBanner').addEventListener('click', () => openWorkouts());
setTimeout(() => { if (window.FormFigure && FormFigure.warm) FormFigure.warm(LIB); }, 2500);   // work out weight fixes in idle time
$('#q').addEventListener('input', renderLib); $('#eq').addEventListener('change', renderLib);
$('#cats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; renderLib(); } });
$('#lib').addEventListener('click', e => {
  const a = e.target.closest('[data-add]'), o = e.target.closest('[data-open]');
  if (e.target.closest('[data-done]')) { selDay = adding; adding = null; go('plan'); return; }
  if (a) { addTo(adding, a.dataset.add); a.textContent = '✓'; return; }
  if (o) openDetail(o.dataset.open);
});
function addTo(day, id) { const ex = BY[id]; week[day].rest = false; week[day].items.push(newItem(id, 3, ex.cat === 'Core' ? 15 : 10, 30)); store.save(day); renderPlan(); }

const short = d => d.replace(/^About /, '').replace(/\s*\(.*\)/, '');
// camera diagrams: one from above (which way you face), one from the side (height and distance)
function camTop(c) {
  const k = c.kind, side = k !== 'front', lying = k === 'floor' || k === 'bench';
  let you;
  if (lying) you = `${k === 'bench' ? '<rect x="40" y="26" width="80" height="14" rx="3" fill="currentColor" opacity=".18"/>' : ''}<rect x="44" y="28" width="66" height="10" rx="5" fill="#FF5A1F"/><circle cx="117" cy="33" r="7" fill="#FF5A1F"/>`;
  else if (side) you = `${k === 'machine' ? '<rect x="62" y="18" width="36" height="34" rx="4" fill="currentColor" opacity=".15"/>' : ''}<ellipse cx="80" cy="35" rx="7" ry="17" fill="#FF5A1F"/><circle cx="80" cy="35" r="7" fill="#FFB596"/><path d="M90 35 L100 35 M96 31 L100 35 L96 39" stroke="#FF5A1F" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  else you = `<ellipse cx="80" cy="35" rx="18" ry="7" fill="#FF5A1F"/><circle cx="80" cy="35" r="7" fill="#FFB596"/><path d="M80 45 L80 55 M76 51 L80 55 L84 51" stroke="#FF5A1F" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 160 150" role="img" aria-label="From above: phone ${esc(c.distance)} ${side ? 'to your side' : 'in front of you'}" style="width:100%;height:auto">
    <text x="4" y="11" font-size="11" font-weight="700" fill="currentColor" opacity=".6">From above</text>
    <path d="M80 128 L50 60 L110 60 Z" fill="#FF5A1F" opacity=".1"/>
    <line x1="80" y1="122" x2="80" y2="${lying ? 44 : 56}" stroke="currentColor" stroke-dasharray="3 3" opacity=".7"/>
    ${side && !lying ? '<path d="M80 60 h6 v-6" fill="none" stroke="currentColor" opacity=".6"/>' : ''}
    ${you}
    <rect x="73" y="122" width="14" height="22" rx="3" fill="currentColor"/><rect x="76" y="125" width="8" height="14" rx="1" fill="#FF5A1F" opacity=".7"/>
    <text x="86" y="95" font-size="13" font-weight="700" fill="currentColor">${esc(short(c.distance))}</text>
    <text x="${lying ? 126 : 104}" y="${lying ? 36 : 24}" font-size="13" font-weight="700" fill="currentColor">You</text>
    <text x="92" y="140" font-size="13" font-weight="700" fill="currentColor">Phone</text></svg>`;
}
function camSide(c) {
  const k = c.kind, low = k === 'floor', h = { stand: 66, floor: 112, bench: 92, machine: 70, hang: 52, front: 52 }[k] || 66;
  const portrait = /Portrait/.test(c.orient), pw = portrait ? 9 : 16, ph = portrait ? 16 : 9;
  let you;
  if (k === 'floor') you = '<path d="M96 116 L146 116" stroke="#FF5A1F" stroke-width="7" stroke-linecap="round"/><circle cx="92" cy="114" r="6" fill="#FF5A1F"/>';
  else if (k === 'bench') you = '<rect x="96" y="100" width="50" height="6" fill="currentColor" opacity=".35"/><path d="M98 96 L140 96" stroke="#FF5A1F" stroke-width="7" stroke-linecap="round"/><circle cx="96" cy="92" r="6" fill="#FF5A1F"/><path d="M140 96 L146 120" stroke="#FF5A1F" stroke-width="5" stroke-linecap="round"/>';
  else if (k === 'machine') you = '<rect x="104" y="86" width="26" height="6" fill="currentColor" opacity=".35"/><path d="M110 86 L108 52 M110 86 L134 86 L136 120" stroke="#FF5A1F" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="108" cy="44" r="7" fill="#FF5A1F"/>';
  else if (k === 'hang') you = '<path d="M100 14 H140" stroke="currentColor" stroke-width="3"/><path d="M120 16 V30 M120 38 V80 L116 118 M120 80 L124 118" stroke="#FF5A1F" stroke-width="5" stroke-linecap="round"/><circle cx="120" cy="32" r="6" fill="#FF5A1F"/>';
  else you = '<circle cx="120" cy="30" r="7" fill="#FF5A1F"/><path d="M120 38 V80 L114 120 M120 80 L126 120 M120 48 L128 70" stroke="#FF5A1F" stroke-width="5" stroke-linecap="round" fill="none"/>';
  return `<svg viewBox="0 0 160 150" role="img" aria-label="From the side: phone at ${esc(c.height)}" style="width:100%;height:auto">
    <text x="4" y="11" font-size="11" font-weight="700" fill="currentColor" opacity=".6">From the side</text>
    <line x1="4" y1="122" x2="156" y2="122" stroke="currentColor" opacity=".35"/>
    <path d="M${22 + pw / 2} ${h} L150 ${low ? 104 : 20} L150 122 Z" fill="#FF5A1F" opacity=".1"/>
    <rect x="${22 - pw / 2}" y="${h - ph / 2}" width="${pw}" height="${ph}" rx="2" fill="currentColor"/>
    ${low ? '' : `<line x1="22" y1="${h + ph / 2}" x2="22" y2="122" stroke="currentColor" stroke-width="2"/>`}
    <path d="M8 ${h} V122" stroke="#FF5A1F" stroke-width="1.5"/><path d="M5 ${h} h6 M5 122 h6" stroke="#FF5A1F" stroke-width="1.5"/>
    <text x="30" y="${low ? h - 12 : h + 4}" font-size="13" font-weight="700" fill="#FF5A1F">${esc(c.height.split(',')[0])}</text>
    ${you}
    <path d="M24 136 H96" stroke="currentColor" marker-start="url(#ar)" marker-end="url(#ar)"/>
    <text x="40" y="148" font-size="13" font-weight="700" fill="currentColor">${esc(short(c.distance))}</text>
    <defs><marker id="ar" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L6 3 L0 6z" fill="currentColor"/></marker></defs></svg>`;
}
function camCard(ex) {
  const c = CAMS[ex.cam];
  return `<div class="camfig"><div>${camTop(c)}</div><div>${camSide(c)}</div></div>
    <div class="camchips"><span><b>Distance</b>${esc(c.distance)}</span><span><b>Height</b>${esc(c.height)}</span><span><b>Phone</b>${esc(c.orient)}</span></div>
    <ol class="steps">${c.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
    <p class="small muted">${esc(c.tip)} Good light, and nothing behind you the same colour as your clothes.</p>`;
}

function openDetail(id, nav) {
  ['#bigFig', '#bigFig3'].forEach(q => { const c = $(q); if (c) FormFigure.stop(c); });
  const ex = BY[id];
  if (nav && nav.list) { nav.i = nav.i != null ? nav.i : Math.max(0, nav.list.findIndex(x => x[0] === id)); }
  const cur = nav && nav.list ? nav.list[nav.i] : null, nxt = cur ? nav.list[nav.i + 1] : null;
  const ctx = cur ? `<div class="navctx"><span>${esc(nav.from)} · ${nav.i + 1} of ${nav.list.length}</span><b>${cur[1]} × ${ex.note ? (cur[3] || 30) + ' s' : (cur[2] || 10) + ' reps'} · ${kcalTxt(itemKcal(id, cur[1], cur[2], cur[3]))}</b></div>` : '';
  const navBar = cur ? `<div class="sheet-nav"><button class="btn" data-nav="-1" ${nav.i === 0 && !nav.back ? 'disabled' : ''}>‹ ${nav.i === 0 && nav.back ? 'Workouts' : 'Back'}</button><button class="btn hot nextb" data-nav="1">${nxt ? `<small>Next ›</small><span>${esc(BY[nxt[0]] ? BY[nxt[0]].name : nxt[0])}</span>` : 'Finish ✓'}</button></div>` : '';
  $('#sheetIn').innerHTML = `<div class="sheet-top"><h2 id="sheetTitle">${esc(ex.name)}</h2>${figSexHtml()}<button class="icon" data-close aria-label="Close">${ICON.x}</button></div>${ctx}
  <div class="det"><div><div class="views">
      <div><div class="vlabel">Side view</div><div class="stage"><canvas id="bigFig"></canvas></div></div>
      ${ex.view === 'side' ? '<div><div class="vlabel">3/4 view</div><div class="stage"><canvas id="bigFig3"></canvas></div></div>' : ''}</div>
    <p class="phase" id="phaseCap"><i></i><span>Watch the orange: brighter = working harder</span></p>
    <h3>Muscles worked</h3>
    <div class="mlist">${ex.primary.map(m => `<div class="mi p"><b>${MNAME[m]}</b><span class="badge full">Main mover</span><p>${esc(MINFO[m] || '')}</p></div>`).join('')}</div>
    ${ex.secondary.length ? `<p class="msec"><span class="badge guide">Secondary</span>${ex.secondary.map(m => `<b>${MNAME[m]}</b>`).join('<i>·</i>')}</p>` : ''}
    ${ex.reels.length ? `<h3>Watch the study</h3><div class="reels scroll">${ex.reels.map(r => `<video src="reels/${esc(r)}.mp4" poster="reels/${esc(r)}.jpg" controls playsinline preload="none"></video>`).join('')}</div>` : ''}
  </div><div>
    <h3 style="margin-top:0">How to do it</h3><ul>${ex.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
    <h3>Common mistakes</h3><ul class="bad">${ex.mistakes.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
    <details class="camd"><summary>Filming for a form check: where to put your phone</summary>${camCard(ex)}</details>
    <div class="actions"><select id="addDay" aria-label="Day" style="width:auto">${DAYS.map((d, i) => `<option value="${d}" ${d === (adding || selDay) ? 'selected' : ''}>${DAYN[i]}</option>`).join('')}</select>
      <button class="btn" data-addday>Add to day</button>
      ${ex.check === 'full' ? `<button class="btn hot" data-checkit>Check my form</button>` : ''}${liveLink(ex.id)}</div>
      <div class="exprog">${exProgress(ex.id)}</div>
    <details class="src"><summary>Sources</summary><ul>${ex.src.map(s => `<li>${esc(SRC[s])}</li>`).join('')}</ul></details>
  </div></div>${navBar}`;
  $('#sheet').classList.add('on'); $('#sheetIn').scrollTop = 0; document.body.style.overflow = 'hidden';
  // calm commentary: only the two main phases, each shown for at least 1.8 s, fading between them
  const cap = $('#phaseCap span'), PH = { lift: ['Lifting', 'muscles shortening, working hardest'], lower: ['Lowering', 'lengthening, slow and controlled'] };
  let shown = null, since = 0;
  const onPhase = d => { if (!cap || !PH[d] || d === shown) return; const now = performance.now(); if (shown && now - since < 1800) return;
    shown = d; since = now; cap.style.opacity = 0; setTimeout(() => { cap.innerHTML = `<b>${PH[d][0]}</b> · ${PH[d][1]}`; cap.style.opacity = 1; }, 180); };
  FormFigure.animate($('#bigFig'), ex, { slow: 1.9, labels: true, onPhase });
  if ($('#bigFig3')) FormFigure.animate($('#bigFig3'), ex, { slow: 1.9, view3d: true });
  $('#sheetIn').onclick = ev => {
    if (ev.target.closest('[data-close]')) closeSheet();
    const nb = ev.target.closest('[data-nav]');
    if (nb && nav) { const j = nav.i + +nb.dataset.nav;
      if (j < 0) { if (nav.back === 'workouts') openWorkouts(); return; }
      if (j >= nav.list.length) { closeSheet(); return; }
      openDetail(nav.list[j][0], { ...nav, i: j }); return; }
    if (ev.target.closest('[data-addday]')) { const d = $('#addDay').value; addTo(d, id); ev.target.closest('[data-addday]').textContent = 'Added ✓'; }
    if (ev.target.closest('[data-checkit]')) { checkEx = id; closeSheet(); go('check'); }
  };
}
function closeSheet() { ['#bigFig', '#bigFig3'].forEach(q => { const c = $(q); if (c) FormFigure.stop(c); }); $('#sheet').classList.remove('on'); document.body.style.overflow = ''; $$('#sheetIn video').forEach(v => v.pause()); }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheet').classList.contains('on')) closeSheet(); });

// ---------- FORM CHECK
let checkEx = 'squat', lastResult = null;
const CHECKS = {
  squat: { kind: 'squat', issues: ['heels_lift', 'back_rounding', 'knees_cave', 'bar_path_forward'] },
  'bw-squat': { kind: 'squat', issues: ['heels_lift', 'back_rounding', 'knees_cave'] },
  'goblet-squat': { kind: 'squat', issues: ['heels_lift', 'back_rounding', 'weight_drifts_forward'] },
  pushup: { kind: 'pushup', issues: ['head_drops', 'elbows_flare', 'hands_too_far_forward'] },
  lunge: { kind: 'lunge', issues: ['front_heel_lifts', 'knee_caves', 'torso_twists'] },
};
function renderCheck() {
  const fulls = LIB.filter(e => e.check === 'full'), ex = BY[checkEx];
  $('#checkSetup').innerHTML = `<div class="livecard"><div><b>Live coach</b><span>Your phone tracks you as you train, counts reps and calls out fixes.</span></div>${liveLink(checkEx, 'btn hot')}</div>
    <h2>1. Pick the exercise</h2>
    <div class="pick"><select id="cePick" aria-label="Exercise">${[...new Set(LIB.map(e => e.cat))].map(c => `<optgroup label="${esc(c)}">${LIB.filter(e => e.cat === c).map(e => `<option value="${esc(e.id)}" ${e.id === checkEx ? 'selected' : ''}>${esc(e.name)}${CHECKS[e.id] ? ' · auto check' : ''}</option>`).join('')}</optgroup>`).join('')}</select></div>
    ${CHECKS[checkEx] ? '<p class="small muted">Every exercise from the library is here, with the same demo and camera guide.</p>' : '<p class="notice small">Automatic marking for this exercise is still being built. Use the demo and camera guide below for now.</p>'}
    <h2 style="margin-top:18px">2. Set up your phone</h2>${camCard(ex)}
    <h2 style="margin-top:18px">3. Film 3–5 reps</h2>
    <ol class="steps"><li>Start recording, step into place, do 3–5 steady reps.</li><li>Keep the clip under 12 seconds (only the first 12 seconds are checked).</li><li>Only you in shot, whole body visible.</li></ol>
    ${CHECKS[checkEx] ? `<div class="upl"><label class="btn hot">Film now<input type="file" accept="video/*" data-file></label>
      <label class="btn">Upload a clip<input type="file" accept="video/*" data-file></label></div>` : ''}
    <p class="small muted" style="margin-top:12px"><b>Film now</b> opens your phone's picker: choose <b>Camera</b> (or Camcorder). If it doesn't offer one, film in your camera app first, then tap <b>Upload a clip</b>.</p><p class="small muted">${STANDALONE ? 'Your clip is checked on your phone by the body tracker. Nothing is uploaded.' : 'About 4 small frames a second (around 15 KB each, under 1 MB per check) are sent to Claude to find your joints. Your video itself stays on your phone.'}</p>`;
  if (!lastResult || lastResult.exId !== checkEx) $('#checkOut').innerHTML = `<div class="card panel"><h2>What you'll get</h2>
    <div class="stage" style="aspect-ratio:4/3"><canvas id="checkDemo"></canvas><span class="legend"><i></i>Working muscles</span></div>
    <ul class="tips" style="margin-top:12px"><li>Skeleton and joint angles drawn over your frames</li><li>Each rep's depth, back angle and body line measured against coaching standards</li><li>A green "correct way" figure over you at the bottom of the rep</li><li>Simple fixes, and why they matter</li></ul></div>`;
  const dc = $('#checkDemo'); if (dc) FormFigure.animate(dc, ex, { slow: 1.6 });
}
$('#checkSetup').addEventListener('click', e => { const b = e.target.closest('[data-ce]'); if (b) { checkEx = b.dataset.ce; renderCheck(); } });
$('#checkSetup').addEventListener('change', e => { if (e.target.id === 'cePick') { checkEx = e.target.value; renderCheck(); return; } if (e.target.matches('[data-file]') && e.target.files[0]) runCheck(e.target.files[0]); e.target.value = ''; });

// frames for Claude: small JPEGs (about 15 KB) at FPS per second; the video itself never leaves the phone
const FPS = 4, MAXSEC = 12;
async function openVideo(url) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  await new Promise((ok, bad) => { v.onloadeddata = ok; v.onerror = () => bad(new Error('This video could not be opened. Try filming again in your camera app.')); setTimeout(() => bad(new Error('The video took too long to open.')), 20000); });
  if (!(v.duration > 0)) throw new Error('This clip has no length we can read.');
  return v;
}
async function grabFrames(v, onFrame) {
  const dur = Math.min(v.duration, MAXSEC), n = Math.max(6, Math.round(dur * FPS)), out = [];
  const W = v.videoWidth, H = v.videoHeight, k = Math.min(1, 400 / Math.max(W, H));
  for (let i = 0; i < n; i++) {
    const t = dur * (i + .5) / n;
    await new Promise(ok => { v.onseeked = ok; v.currentTime = t; setTimeout(ok, 3000); });
    const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    const small = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .7));
    out.push({ t, small, w: W, h: H, thumb: i % 3 === 0 ? c.toDataURL('image/jpeg', .5) : null }); onFrame && onFrame(i + 1, n, out[i].thumb);
  }
  return out;
}

function prompt(ex, n) {
  const C = CHECKS[ex.id];
  return `You are a precise pose annotator for a strength coach. The ${n} images are frames 0 to ${n - 1}, in time order, from one phone clip of a person doing: ${ex.name}. The camera should be side-on.
For EVERY frame, give the positions of these body points as fractions of the image (x from 0 at the left to 1 at the right, y from 0 at the top to 1 at the bottom), measured on the side of the body NEAREST the camera: ear, shoulder, elbow, wrist, hip, knee, ankle, heel, toe. Also give far_knee and far_ankle (the other leg's knee and ankle; important for lunges). Use null for a point you cannot see. Place each point at the joint centre, not the skin edge. Be careful and consistent between frames.
Also report:
- view: "side", "front", "angled" or "unclear" (how the camera sees the person)
- person_visible: true if one person's whole body is in shot in most frames
- facing: "left" or "right" (the direction the person's toes / head point in the image)
- observations: only things you can clearly see, each {"issue": one of ${JSON.stringify(C.issues)} or "other", "frame": number, "detail": "under 15 words"}
Round every number to 3 decimals. Reply with JSON only, no prose:
{"view":"side","person_visible":true,"facing":"right","frames":[{"i":0,"pts":{"ear":[x,y],"shoulder":[x,y],"elbow":[x,y],"wrist":[x,y],"hip":[x,y],"knee":[x,y],"ankle":[x,y],"heel":[x,y],"toe":[x,y],"far_knee":[x,y],"far_ankle":[x,y]}}],"observations":[]}`;
}

const ang = (a, b, c) => { const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]]; const d = (v1[0] * v2[0] + v1[1] * v2[1]) / ((Math.hypot(...v1) * Math.hypot(...v2)) || 1); return Math.acos(Math.max(-1, Math.min(1, d))) * 180 / Math.PI; };
const fromVert = (lo, hi) => Math.abs(Math.atan2(hi[0] - lo[0], lo[1] - hi[1]) * 180 / Math.PI);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ok = (...ps) => ps.every(p => Array.isArray(p) && p.length === 2 && isFinite(p[0]) && isFinite(p[1]));
function stat(v, good, warn) { return good(v) ? 'green' : warn(v) ? 'amber' : 'red'; }
function countReps(series) {
  const v = series.filter(x => x != null); if (v.length < 3) return null;
  const lo = Math.min(...v), hi = Math.max(...v), mid = (lo + hi) / 2; if (hi - lo < 25) return null;
  let reps = 0, down = false; for (const x of v) { if (!down && x < mid) { down = true; reps++; } else if (down && x > mid + 5) down = false; }
  return reps;
}

function analyse(ex, frames, ans) {
  const kind = CHECKS[ex.id].kind, f = ans.facing === 'left' ? -1 : 1;
  const F = frames.map((fr, i) => { const a = (ans.frames || []).find(x => x.i === i) || ans.frames?.[i] || {}; const P = {}; for (const [k, v] of Object.entries(a.pts || {})) if (ok(v)) P[k] = [v[0] * fr.w, v[1] * fr.h]; return P; });
  const R = { kind, f, F, measures: [], faults: [], frameStatus: F.map(() => 'green'), notes: [] };
  const obs = (ans.observations || []).filter(o => o && typeof o.issue === 'string');
  const add = (st, title, cue, why, src, frame) => { R.faults.push({ st, title, cue, why, src }); if (frame != null && st !== 'green') R.frameStatus[frame] = st === 'red' || R.frameStatus[frame] === 'red' ? 'red' : 'amber'; };
  if (kind === 'squat') {
    const kneeA = F.map(P => ok(P.hip, P.knee, P.ankle) ? ang(P.hip, P.knee, P.ankle) : null);
    const valid = kneeA.map((v, i) => [v, i]).filter(x => x[0] != null); if (valid.length < 3) return null;
    const bi = valid.reduce((a, b) => b[0] < a[0] ? b : a)[1], B = F[bi], top = Math.max(...valid.map(x => x[0]));
    R.bottom = bi; R.reps = countReps(kneeA); R.series = kneeA; R.anchorOf = i => R.F[i].ankle;
    const body = dist(B.ankle, B.knee) + dist(B.knee, B.hip) + (B.shoulder ? dist(B.hip, B.shoulder) : 0);
    const below = B.hip[1] >= B.knee[1] - .03 * body, kA = kneeA[bi];
    const dSt = below ? 'green' : kA <= 105 ? 'amber' : 'red';
    R.measures.push({ label: 'Depth (knee angle at the bottom)', val: `${Math.round(kA)}°`, target: 'hip crease at or below the knee', st: dSt, joint: 'knee' });
    if (dSt !== 'green') add(dSt, dSt === 'red' ? 'Half squat' : 'Nearly there on depth', 'Sit your hips down until your thighs are parallel or lower.', 'Full-depth squats built about 3× more glute growth than half squats in a 10-week study.', 'kubo19', bi);
    else add('green', 'Good depth', 'Hip crease reached knee height.', '', 'nsca');
    if (ok(B.shoulder)) {
      const lean = fromVert(B.hip, B.shoulder), shin = fromVert(B.ankle, B.knee), gap = lean - shin;
      const tSt = stat(gap, g => g <= 15, g => g <= 25);
      R.measures.push({ label: 'Back angle vs shin angle', val: `${Math.round(lean)}° vs ${Math.round(shin)}°`, target: 'back roughly parallel to the shins', st: tSt, joint: 'hip' });
      if (tSt !== 'green') add(tSt, 'Chest dropping', 'Brace hard and drive your chest up as you stand.', 'Leaning far forward shifts load onto the lower back and pushes the bar ahead of your feet.', 'nsca', bi);
    }
    const lSt = top >= 165 ? 'green' : 'amber';
    R.measures.push({ label: 'Lockout at the top', val: `${Math.round(top)}°`, target: 'stand fully tall (about 170°)', st: lSt, joint: 'knee' });
    if (lSt !== 'green') add('amber', 'Not standing all the way up', 'Finish each rep standing tall with glutes squeezed.', 'Full range means full work for the muscles.', 'nsca');
    if (obs.some(o => o.issue === 'heels_lift')) add('amber', 'Heels lifting', 'Keep your whole foot down; sit back more, or raise your heels on small plates.', 'Lifting heels shifts weight to the toes and loads the knees.', 'nsca', obs.find(o => o.issue === 'heels_lift').frame);
    if (obs.some(o => o.issue === 'back_rounding')) add('red', 'Lower back rounding', 'Stop the descent where your back stays flat, brace before each rep.', 'A flat back keeps load on the hips and legs.', 'nsca', obs.find(o => o.issue === 'back_rounding').frame);
    R.correct = P => correctSquat(P, f);
  }
  if (kind === 'pushup') {
    const elA = F.map(P => ok(P.shoulder, P.elbow, P.wrist) ? ang(P.shoulder, P.elbow, P.wrist) : null);
    const valid = elA.map((v, i) => [v, i]).filter(x => x[0] != null); if (valid.length < 3) return null;
    const bi = valid.reduce((a, b) => b[0] < a[0] ? b : a)[1], top = Math.max(...valid.map(x => x[0]));
    R.bottom = bi; R.reps = countReps(elA); R.series = elA; R.anchorOf = i => R.F[i].ankle; R.correctTop = P => correctPushupTop(P);
    const eB = elA[bi], dSt = stat(eB, v => v <= 95, v => v <= 115);
    R.measures.push({ label: 'Depth (elbow angle at the bottom)', val: `${Math.round(eB)}°`, target: '90° or deeper', st: dSt, joint: 'elbow' });
    if (dSt !== 'green') add(dSt, 'Half reps', 'Lower until your chest is a fist from the floor.', 'Full range builds more strength and muscle than partial reps.', 'pinto12', bi);
    else add('green', 'Good depth', 'Elbows reached 90° or deeper.', '', 'nsca');
    let worst = 180, wi = bi, sign = 0;
    F.forEach((P, i) => { if (!ok(P.shoulder, P.hip, P.ankle)) return; const a = ang(P.shoulder, P.hip, P.ankle); if (a < worst) { worst = a; wi = i; const t = (P.hip[0] - P.ankle[0]) / ((P.shoulder[0] - P.ankle[0]) || 1), ly = P.ankle[1] + t * (P.shoulder[1] - P.ankle[1]); sign = P.hip[1] > ly ? 1 : -1; } });
    const bSt = stat(worst, v => v >= 165, v => v >= 155);
    R.measures.push({ label: 'Body line (shoulder–hip–ankle)', val: `${Math.round(worst)}°`, target: 'straight, 165–180°', st: bSt, joint: 'hip' });
    if (bSt !== 'green') add(bSt, sign > 0 ? 'Hips sagging' : 'Hips piked up', sign > 0 ? 'Squeeze glutes and brace your stomach to hold a straight line.' : 'Lower your hips until you are one straight line head to heels.', 'A straight body makes the chest and arms do the work and protects the lower back.', 'nsca', wi);
    const lSt = top >= 155 ? 'green' : 'amber';
    R.measures.push({ label: 'Lockout at the top', val: `${Math.round(top)}°`, target: 'arms straight (about 170°)', st: lSt, joint: 'elbow' });
    if (lSt !== 'green') add('amber', 'Not pushing all the way up', 'Press until your arms are straight each rep.', 'Full range means full work.', 'nsca');
    if (obs.some(o => o.issue === 'head_drops')) add('amber', 'Head dropping', 'Look at the floor a little ahead of your hands; keep your neck in line.', 'A dropped head often comes with a sagging body line.', 'ace', obs.find(o => o.issue === 'head_drops').frame);
    if (obs.some(o => o.issue === 'elbows_flare')) add('amber', 'Elbows flaring', 'Point elbows back about 45° from your body.', 'Flared elbows put more stress on the front of the shoulders.', 'nsca');
    R.correct = P => correctPushup(P, f);
  }
  if (kind === 'lunge') {
    const legs = F.map(P => {
      const a = ok(P.hip, P.knee, P.ankle) ? { k: P.knee, a: P.ankle } : null, b = ok(P.hip, P.far_knee, P.far_ankle) ? { k: P.far_knee, a: P.far_ankle } : null;
      if (!a) return null; if (!b) return { front: a, back: null };
      return (a.a[0] - b.a[0]) * f > 0 ? { front: a, back: b } : { front: b, back: a };
    });
    const kA = F.map((P, i) => legs[i] ? ang(P.hip, legs[i].front.k, legs[i].front.a) : null);
    const valid = kA.map((v, i) => [v, i]).filter(x => x[0] != null); if (valid.length < 3) return null;
    const bi = valid.reduce((a, b) => b[0] < a[0] ? b : a)[1], B = F[bi], L = legs[bi];
    R.bottom = bi; R.reps = countReps(kA); R.legs = legs; R.series = kA; R.anchorOf = i => legs[i] && legs[i].front.a;
    const v = kA[bi], dSt = v < 75 ? 'amber' : stat(v, x => x <= 105, x => x <= 125);
    R.measures.push({ label: 'Front knee at the bottom', val: `${Math.round(v)}°`, target: 'about 90° (80–105°)', st: dSt, joint: 'knee' });
    if (dSt !== 'green') add(dSt, v < 75 ? 'Front foot too close' : 'Not dropping low enough', v < 75 ? 'Take a longer step so the front shin stays more upright.' : 'Drop your back knee straight down toward the floor.', 'A deep lunge works the glutes and quads through their full range.', 'nsca', bi);
    else add('green', 'Good depth', 'Front knee reached about 90°.', '', 'nsca');
    if (ok(B.shoulder)) {
      const lean = fromVert(B.hip, B.shoulder), tSt = stat(lean, x => x <= 15, x => x <= 25);
      R.measures.push({ label: 'Torso lean', val: `${Math.round(lean)}°`, target: 'upright, under 15°', st: tSt, joint: 'hip' });
      if (tSt !== 'green') add(tSt, 'Leaning forward', 'Keep your chest tall, shoulders over hips.', 'An upright torso keeps the work in the legs and eases the lower back.', 'ace', bi);
    }
    if (L.back) {
      const body = dist(L.front.a, L.front.k) * 4.2, h = (L.front.a[1] - L.back.k[1]) / body;
      const bSt = stat(h, x => x <= .1, x => x <= .18);
      R.measures.push({ label: 'Back knee height', val: `${Math.round(h * 100)}% of height`, target: 'a few cm off the floor', st: bSt, joint: 'far_knee' });
      if (bSt !== 'green') add(bSt, 'Back knee stopping high', 'Lower until the back knee nearly touches the floor.', 'Short lunges miss most of the glute and quad stretch.', 'ace', bi);
    }
    if (obs.some(o => o.issue === 'front_heel_lifts')) add('amber', 'Front heel lifting', 'Push through the whole front foot; lengthen your step.', 'Weight on the toes loads the knee.', 'ace');
    if (obs.some(o => o.issue === 'knee_caves')) add('red', 'Front knee caving in', 'Push the front knee out over your middle toes.', 'Knee collapse is a common cause of knee pain.', 'nsca');
    R.correct = P => correctLunge(P, f, L);
  }
  { const v = R.series.filter(x => x != null), hi = Math.max(...v), lo = Math.min(...v); R.phase = a => hi > lo ? Math.max(0, Math.min(1, (hi - a) / (hi - lo))) : 0; }
  const reds = R.faults.filter(x => x.st === 'red').length, ambers = R.faults.filter(x => x.st === 'amber').length;
  R.score = Math.max(20, 100 - reds * 25 - ambers * 10);
  R.verdict = reds ? 'Fix first: ' + R.faults.find(x => x.st === 'red').title.toLowerCase() : ambers ? `Good set, ${ambers} thing${ambers > 1 ? 's' : ''} to tidy up` : 'Great form. Keep it up.';
  R.faults.sort((a, b) => ({ red: 0, amber: 1, green: 2 }[a.st] - { red: 0, amber: 1, green: 2 }[b.st]));
  R.notes = obs.filter(o => o.issue === 'other').map(o => o.detail);
  return R;
}
// "correct way" figures, built from the person's own limb lengths, feet kept where they are
const P2 = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];
const vdir = (deg, f) => [f * Math.sin(deg * Math.PI / 180), -Math.cos(deg * Math.PI / 180)];
function armsFollow(P, C) { if (ok(P.shoulder) && ok(C.shoulder)) { const d = [C.shoulder[0] - P.shoulder[0], C.shoulder[1] - P.shoulder[1]]; for (const k of ['elbow', 'wrist']) if (ok(P[k])) C[k] = [P[k][0] + d[0], P[k][1] + d[1]]; } }
function correctSquat(P, f) {
  if (!ok(P.ankle, P.knee, P.hip, P.shoulder)) return null;
  const shin = Math.min(35, Math.max(20, fromVert(P.ankle, P.knee))), sl = dist(P.ankle, P.knee), tl = dist(P.knee, P.hip), bl = dist(P.hip, P.shoulder);
  const C = { ankle: P.ankle, toe: P.toe, heel: P.heel };
  C.knee = P2(P.ankle, vdir(shin, f), sl);
  C.hip = P2(C.knee, [-f * Math.cos(.12), Math.sin(.12)], tl);
  C.shoulder = P2(C.hip, vdir(shin + 6, f), bl);
  C.ear = P2(C.shoulder, vdir(shin + 6, f), bl * .3);
  armsFollow(P, C); return C;
}
function correctPushup(P, f) {
  if (!ok(P.ankle, P.shoulder, P.wrist, P.hip, P.elbow)) return null;
  const ua = dist(P.shoulder, P.elbow), fa = dist(P.elbow, P.wrist), legs = dist(P.ankle, P.hip), tr = dist(P.hip, P.shoulder);
  const sh = [P.wrist[0] - f * ua * .45, P.wrist[1] - fa * .78];
  const d = [sh[0] - P.ankle[0], sh[1] - P.ankle[1]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L];
  const C = { ankle: P.ankle, toe: P.toe, heel: P.heel, wrist: P.wrist, shoulder: sh, hip: P2(P.ankle, u, legs * L / (legs + tr)) };
  C.knee = P2(P.ankle, u, legs * L / (legs + tr) / 2);
  C.ear = P2(sh, u, tr * .35);
  const m = [(sh[0] + P.wrist[0]) / 2, (sh[1] + P.wrist[1]) / 2], dd = dist(sh, P.wrist) / 2, h = Math.sqrt(Math.max(0, ua * ua - dd * dd));
  const n = [-(P.wrist[1] - sh[1]) / (2 * dd), (P.wrist[0] - sh[0]) / (2 * dd)], e1 = P2(m, n, h), e2 = P2(m, n, -h);
  C.elbow = (e1[1] < e2[1]) ? e1 : e2; if ((C.elbow[0] - P.wrist[0]) * f > 0) C.elbow = e1 === C.elbow ? e2 : e1;
  return C;
}
function correctPushupTop(P) {
  if (!ok(P.ankle, P.shoulder, P.hip)) return P;
  const d = [P.shoulder[0] - P.ankle[0], P.shoulder[1] - P.ankle[1]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L], legs = dist(P.ankle, P.hip), tr = dist(P.hip, P.shoulder);
  const C = { ...P }; C.hip = P2(P.ankle, u, L * legs / (legs + tr)); C.knee = P2(P.ankle, u, L * legs / (legs + tr) / 2); C.ear = P2(P.shoulder, u, tr * .35);
  return C;
}
function correctLunge(P, f, L) {
  if (!L || !ok(P.hip, P.shoulder)) return null;
  const sl = dist(L.front.a, L.front.k), tl = dist(L.front.k, P.hip), bl = dist(P.hip, P.shoulder);
  const C = { ankle: L.front.a, toe: P.toe, heel: P.heel };
  C.knee = [L.front.a[0], L.front.a[1] - sl]; C.hip = [C.knee[0] - f * tl, C.knee[1]];
  C.shoulder = [C.hip[0] + f * bl * .05, C.hip[1] - bl]; C.ear = [C.shoulder[0], C.shoulder[1] - bl * .3];
  C.far_knee = [C.hip[0], C.hip[1] + tl]; if (L.back) C.far_ankle = L.back.a;
  armsFollow(P, C); return C;
}

const STC = { green: '#16A34A', amber: '#F59E0B', red: '#EF4444' };
const SEGS = [['ear', 'shoulder'], ['shoulder', 'hip'], ['hip', 'knee'], ['knee', 'ankle'], ['ankle', 'heel'], ['heel', 'toe'], ['ankle', 'toe'], ['shoulder', 'elbow'], ['elbow', 'wrist'], ['hip', 'far_knee'], ['far_knee', 'far_ankle']];
const SEGM = { 'hip-knee': ['quads', 'hams', 'glutes', 'adductors'], 'knee-ankle': ['calves'], 'shoulder-hip': ['chest', 'abs', 'lats', 'upperback', 'lowerback', 'obliques', 'serratus'], 'shoulder-elbow': ['triceps', 'biceps', 'delts'], 'elbow-wrist': ['forearms'], 'hip-far_knee': ['quads', 'glutes'], 'ear-shoulder': ['traps'] };

// ---- poses over time: smooth Claude's points, blend between samples, build the "correct" pose for every sample
function lerpPts(A, B, f) {
  const o = {}; if (!A) return B || null; if (!B) return A;
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    if (ok(A[k]) && ok(B[k])) o[k] = [A[k][0] + (B[k][0] - A[k][0]) * f, A[k][1] + (B[k][1] - A[k][1]) * f];
    else if (ok(A[k]) && f < .5) o[k] = A[k]; else if (ok(B[k]) && f >= .5) o[k] = B[k];
  }
  return o;
}
function smoothF(F) {
  return F.map((P, i) => {
    const o = {};
    for (const k of Object.keys(P)) {
      let sx = 0, sy = 0, sw = 0;
      [[i - 1, 1], [i, 2], [i + 1, 1]].forEach(([j, w]) => { const q = F[j] && F[j][k]; if (ok(q)) { sx += q[0] * w; sy += q[1] * w; sw += w; } });
      o[k] = [sx / sw, sy / sw];
    }
    return o;
  });
}
const shiftPts = (P, dx, dy) => P && Object.fromEntries(Object.entries(P).filter(([, v]) => ok(v)).map(([k, v]) => [k, [v[0] + dx, v[1] + dy]]));
function buildCorrect(R) {
  if (!R.correct || !R.series) return null;
  const vals = R.series.filter(x => x != null); if (vals.length < 3) return null;
  const hi = Math.max(...vals), lo = Math.min(...vals), ti = R.series.indexOf(hi);
  const top = R.correctTop ? R.correctTop(R.F[ti]) : R.F[ti], bot = R.correct(R.F[R.bottom]);
  const aT = R.anchorOf(ti), aB = R.anchorOf(R.bottom); if (!top || !bot || !ok(aT, aB)) return null;
  return R.F.map((P, i) => {
    const a = R.series[i], an = R.anchorOf(i); if (a == null || !ok(an)) return null;
    const p = hi > lo ? Math.max(0, Math.min(1, (hi - a) / (hi - lo))) : 0;
    return lerpPts(shiftPts(top, an[0] - aT[0], an[1] - aT[1]), shiftPts(bot, an[0] - aB[0], an[1] - aB[1]), p);
  });
}
function poseAt(R, frames, t) {
  let i = 0; while (i < frames.length - 1 && frames[i + 1].t <= t) i++;
  const j = Math.min(frames.length - 1, i + 1), span = frames[j].t - frames[i].t, f = span > 0 ? Math.max(0, Math.min(1, (t - frames[i].t) / span)) : 0;
  const near = f < .5 ? i : j;
  return { i: near, P: lerpPts(R.F[i], R.F[j], f), C: R.C ? lerpPts(R.C[i], R.C[j], f) : null, phase: R.series && R.series[near] != null ? R.phase(R.series[near]) : 0 };
}

// ---- drawing: lines on a transparent canvas laid over the video (same pixel size as the video)
function drawLayer(ctx, W, H, R, pose, mode, glow, ex) {
  const { P, C, phase } = pose, u = Math.max(W, H) / 160, lw = u * 1.6;
  const line = (a, b, w, col, dash) => { ctx.setLineDash(dash || []); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.setLineDash([]); };
  const lab = (txt, p, col) => { ctx.font = `700 ${Math.round(u * 5.2)}px Inter,sans-serif`; const w = ctx.measureText(txt).width + u * 3, h = u * 7.4; let x = p[0] + u * 4, y = p[1] - h / 2; if (x + w > W) x = p[0] - u * 4 - w; ctx.fillStyle = 'rgba(14,17,22,.85)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, u * 1.5); ctx.fill(); ctx.fillStyle = col; ctx.fillText(txt, x + u * 1.5, y + h * .72); };
  if (C && mode !== 'yours') {
    ctx.save(); ctx.shadowColor = '#22C55E'; ctx.shadowBlur = u * 3;
    for (const [a, b] of SEGS) if (ok(C[a], C[b])) line(C[a], C[b], lw * 1.1, '#22C55E', mode === 'both' ? [u * 3, u * 2] : []);
    ctx.restore();
    for (const p of Object.values(C)) if (ok(p)) { ctx.fillStyle = '#22C55E'; ctx.beginPath(); ctx.arc(...p, u * 1.5, 0, 7); ctx.fill(); }
  }
  if (!P || mode === 'correct') return;
  if (glow) { ctx.save(); ctx.shadowColor = '#FF5A1F'; ctx.shadowBlur = u * 4; for (const [a, b] of SEGS) { const ms = SEGM[a + '-' + b] || []; const w = ex.primary.some(m => ms.includes(m)) ? 1 : ex.secondary.some(m => ms.includes(m)) ? .45 : 0; if (w && ok(P[a], P[b])) line(P[a], P[b], u * 5, `rgba(255,90,31,${(.35 + .4 * phase) * w})`); } ctx.restore(); }
  for (const [a, b] of SEGS) if (ok(P[a], P[b])) { line(P[a], P[b], lw + u * 1.2, 'rgba(0,0,0,.55)'); line(P[a], P[b], lw, '#fff'); }
  const jst = {}; if (phase > .6) for (const m of R.measures) if (!m.label.startsWith('Lockout')) jst[m.joint] = m.st;
  for (const [k, p] of Object.entries(P)) { if (!ok(p)) continue; ctx.fillStyle = STC[jst[k]] || '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = u * .6; ctx.beginPath(); ctx.arc(...p, u * (jst[k] ? 2.4 : 1.5), 0, 7); ctx.fill(); ctx.stroke(); }
  if (R.kind === 'squat' && ok(P.hip, P.knee, P.ankle)) lab(`${Math.round(ang(P.hip, P.knee, P.ankle))}°`, P.knee, '#fff');
  if (R.kind === 'pushup' && ok(P.shoulder, P.elbow, P.wrist)) { lab(`${Math.round(ang(P.shoulder, P.elbow, P.wrist))}°`, P.elbow, '#fff'); if (ok(P.ankle, P.hip)) lab(`${Math.round(ang(P.shoulder, P.hip, P.ankle))}°`, P.hip, '#fff'); }
  if (R.kind === 'lunge') { const fk = (R.F.length && pose.front) || (ok(P.knee) ? { k: P.knee, a: P.ankle } : null); if (fk && ok(P.hip, fk.k, fk.a)) lab(`${Math.round(ang(P.hip, fk.k, fk.a))}°`, fk.k, '#fff'); }
  if (R.kind !== 'pushup' && ok(P.hip, P.shoulder)) { line(P.hip, [P.hip[0], P.hip[1] - dist(P.hip, P.shoulder)], u * .5, 'rgba(255,255,255,.5)', [u * 2, u * 2]); lab(`${Math.round(fromVert(P.hip, P.shoulder))}° lean`, P.shoulder, '#C9CED6'); }
  if (R.kind === 'pushup' && ok(P.shoulder, P.ankle)) line(P.ankle, P.shoulder, u * .5, 'rgba(255,255,255,.5)', [u * 2, u * 2]);
}
function legend(ctx, W, H, mode) {
  const u = Math.max(W, H) / 160; ctx.font = `700 ${Math.round(u * 5)}px Inter,sans-serif`;
  const items = mode === 'yours' ? [['#fff', 'You']] : mode === 'correct' ? [['#22C55E', 'Correct way']] : [['#fff', 'You'], ['#22C55E', 'Correct way']];
  let x = u * 4; const y = H - u * 5;
  for (const [c, t] of items) { ctx.fillStyle = 'rgba(14,17,22,.75)'; const w = ctx.measureText(t).width + u * 9; ctx.beginPath(); ctx.roundRect(x - u * 2, y - u * 5.5, w, u * 7.5, u * 2); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + u * 1.2, y - u * 1.7, u * 1.6, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, x + u * 4.5, y); x += w + u * 3; }
}

// ---- run a check
// ---- standalone website: find joints on the phone with MediaPipe (same answer shape as Claude's)
const STANDALONE = !window.claude;
const MPV = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3';
let imgTracker = null;
async function localSample() {
  if (window.__FAKE_IMG_SAMPLE) return window.__FAKE_IMG_SAMPLE;
  if (!imgTracker) {
    const { FilesetResolver, PoseLandmarker } = await import(`${MPV}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${MPV}/wasm`);
    const opts = d => ({ baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task', delegate: d }, runningMode: 'IMAGE', numPoses: 1 });
    try { imgTracker = await PoseLandmarker.createFromOptions(files, opts('GPU')); } catch (e) { imgTracker = await PoseLandmarker.createFromOptions(files, opts('CPU')); }
  }
  const IDX = { L: { ear: 7, shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31 }, R: { ear: 8, shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32 } };
  return {
    limits: async () => ({ images: { maxCount: 1000 } }),
    json: async (_prompt, { images }) => {
      const frames = [], facing = { left: 0, right: 0 }; let seen = 0, frontish = 0;
      for (let i = 0; i < images.length; i++) {
        const bmp = await createImageBitmap(images[i]); const res = imgTracker.detect(bmp); const lm = res.landmarks && res.landmarks[0]; bmp.close && bmp.close();
        if (!lm) { frames.push({ i, pts: {} }); continue; }
        seen++;
        const vis = s => Object.values(IDX[s]).reduce((a, k) => a + (lm[k].visibility ?? 1), 0), side = vis('L') >= vis('R') ? 'L' : 'R', far = side === 'L' ? 'R' : 'L', pts = {};
        for (const [name, k] of Object.entries(IDX[side])) if ((lm[k].visibility ?? 1) > .3) pts[name] = [lm[k].x, lm[k].y];
        for (const n of ['knee', 'ankle']) { const k = IDX[far][n]; if ((lm[k].visibility ?? 1) > .3) pts['far_' + n] = [lm[k].x, lm[k].y]; }
        if (pts.toe && pts.heel) facing[pts.toe[0] > pts.heel[0] ? 'right' : 'left']++;
        else if (pts.shoulder && pts.ankle && ['pushup', 'plank'].includes(checkEx)) facing[pts.shoulder[0] > pts.ankle[0] ? 'right' : 'left']++;
        const shW = Math.abs(lm[11].x - lm[12].x), torso = Math.abs((lm[11].y + lm[12].y) / 2 - (lm[23].y + lm[24].y) / 2) || 1;
        if (shW / torso > .45 && !['pushup', 'plank'].includes(checkEx)) frontish++;
        frames.push({ i, pts });
      }
      return { view: frontish > images.length / 2 ? 'front' : frontish > images.length / 4 ? 'angled' : 'side', person_visible: seen >= images.length / 2, facing: facing.left > facing.right ? 'left' : 'right', frames, observations: [] };
    },
  };
}

async function runCheck(file) {
  const ex = BY[checkEx], out = $('#checkOut');
  const fail = (msg, code) => { out.innerHTML = `<div class="card panel"><div class="notice">${esc(msg)}</div>${code ? `<p class="small muted">Error code: ${esc(code)}</p>` : ''}</div>`; };
  if (file.size > 400 * 1024 * 1024) return fail('That clip is very large. Please film a shorter set (under 15 seconds).');
  if (lastResult && lastResult.url) URL.revokeObjectURL(lastResult.url);
  lastResult = null;
  out.innerHTML = `<div class="card panel"><h2>Checking your ${esc(ex.name.toLowerCase())}</h2><p class="muted" id="ckMsg">Opening your clip…</p><div class="bar"><i id="ckBar"></i></div><div class="progress" id="ckFrames"></div></div>`;
  const setP = (p, m) => { const b = $('#ckBar'); if (b) b.style.width = p + '%'; if (m && $('#ckMsg')) $('#ckMsg').textContent = m; };
  const url = URL.createObjectURL(file);
  let v; try { v = await openVideo(url); } catch (e) { URL.revokeObjectURL(url); return fail(e.message); }
  let sample = null; try { sample = window.claude && await claude.use('sample'); } catch (e) {}
  if (!sample && STANDALONE) { setP(1, 'Loading the body tracker (first time about 10 MB)…'); try { sample = await localSample(); } catch (e) { return fail("Couldn't load the body tracker. Check your internet connection and try again."); } }
  if (!sample) return fail('The form check uses Claude to find your joints, so open this page while signed in to your Claude account. Your plan, the demos and Fuel all work without it.');
  let lim = null; try { lim = await sample.limits(); } catch (e) {}
  if (!lim || !lim.images) return fail("Claude can't look at images in this view of the page. Open MuscleSire on claude.ai in your phone's web browser (like Chrome), or on a computer, and try again.", 'images_unavailable');
  setP(2, 'Pulling small frames from your clip…');
  let frames = await grabFrames(v, (k, n, th) => { setP(k / n * 35); if (th) $('#ckFrames') && $('#ckFrames').insertAdjacentHTML('beforeend', `<img src="${th}" alt="">`); });
  const per = Math.max(1, lim.images.maxCount || 10), maxTotal = Math.min(frames.length, per * 5);
  if (frames.length > maxTotal) { const st = frames.length / maxTotal; frames = [...Array(maxTotal)].map((_, i) => frames[Math.floor(i * st)]); }
  const tiers = lim.modelTiers || ['default', 'complex', 'quick'], tier = tiers.includes('complex') ? 'complex' : 'default';
  const batches = []; for (let o = 0; o < frames.length; o += per) batches.push([o, frames.slice(o, o + per)]);
  let done = 0; setP(38, `Finding your joints in ${frames.length} frames… (about 30–90 seconds)`);
  let tick = 38; const iv = setInterval(() => { tick = Math.min(38 + 56 * (done + 1) / batches.length, tick + .6); setP(tick); }, 700);
  const answers = new Array(batches.length);
  try {
    let next = 0;
    const worker = async () => { while (next < batches.length) { const b = next++; const [, fr] = batches[b]; answers[b] = await sample.json(prompt(ex, fr.length), { images: fr.map(f => f.small), modelTier: tier }); done++; } };
    await Promise.all([worker(), worker()]);
  } catch (e) {
    clearInterval(iv); URL.revokeObjectURL(url);
    const c = e && e.code, M = {
      rate_limited: e && e.reason === 'usage_limit' ? "You've reached your Claude usage limit for now. Try again later." : 'Too many checks in a short time. Wait a minute and try again.',
      not_granted: 'The check needs your OK to ask Claude. Reload the page, try again, and allow it when asked.',
      images_unavailable: "Claude can't look at images in this view of the page. Open MuscleSire on claude.ai in your phone's web browser, or on a computer.",
      image_rejected: 'One of the frames was refused. Try a shorter clip, filmed in normal video mode.',
      invalid_json: "Claude's answer came back in the wrong shape. Try the clip once more.",
      session_expired: 'Your Claude sign-in has expired. Sign in again, then retry.',
      sampling_disabled: "Claude isn't available to this page for your account.",
      refused: 'Claude would not check this clip. Try filming again with just you in shot.',
      empty_completion: 'Claude returned nothing. Try again with a shorter clip.',
    };
    return fail(M[c] || 'The check could not finish. Please try again.', c || 'unknown');
  }
  clearInterval(iv); setP(100, 'Measuring angles…');
  const merged = { frames: [], observations: [] }, votes = { left: 0, right: 0 }, views = [];
  answers.forEach((a, b) => {
    if (!a || !Array.isArray(a.frames)) return;
    const off = batches[b][0];
    a.frames.forEach((f, j) => { const i = Number.isInteger(f.i) && f.i < batches[b][1].length ? f.i : j; merged.frames.push({ i: off + i, pts: f.pts || {} }); });
    (a.observations || []).forEach(o => merged.observations.push({ ...o, frame: Number.isInteger(o.frame) ? off + o.frame : null }));
    if (a.facing in votes) votes[a.facing]++; views.push(a.view); if (a.person_visible === false) merged.hidden = (merged.hidden || 0) + 1;
  });
  merged.facing = votes.left > votes.right ? 'left' : 'right';
  const view = views.filter(x => x === 'side' || x === 'angled').length >= views.length / 2 ? (views.includes('angled') ? 'angled' : 'side') : (views[0] || 'unclear');
  if (!merged.frames.length) { URL.revokeObjectURL(url); return fail('The check came back empty. Please try again.'); }
  if (merged.hidden > batches.length / 2 || view === 'front' || view === 'unclear') {
    URL.revokeObjectURL(url);
    out.innerHTML = `<div class="card panel"><h2>Can't check this clip</h2><div class="notice">${merged.hidden ? 'Your whole body needs to be in shot.' : 'The camera needs to be side-on to you.'} Move the phone as shown, then film again.</div>${camCard(ex)}</div>`; return;
  }
  const R = analyse(ex, frames, merged);
  if (!R) { URL.revokeObjectURL(url); return fail("We couldn't see your hips, knees and ankles clearly enough. Film side-on in good light with your whole body in shot."); }
  R.F = smoothF(R.F);
  R.C = buildCorrect(R);
  if (view === 'angled') R.notes.unshift('The camera was a little angled, so the angles may be a few degrees off.');
  lastResult = { exId: ex.id, R, frames, url, mode: 'both', glow: true, slow: false };
  renderResult();
}

function ring(score) {
  const c = score >= 85 ? STC.green : score >= 65 ? STC.amber : STC.red, r = 36, L = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 84 84"><circle cx="42" cy="42" r="${r}" fill="none" stroke="currentColor" opacity=".12" stroke-width="8"/><circle cx="42" cy="42" r="${r}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${L * score / 100} ${L}" transform="rotate(-90 42 42)"/><text x="42" y="50" text-anchor="middle" font-family="Barlow Condensed" font-weight="700" font-size="28" fill="currentColor">${score}</text></svg>`;
}
let rafV = 0;
function renderResult() {
  const { R, frames } = lastResult, ex = BY[lastResult.exId];
  const thumbs = frames.map((f, i) => [f, i]).filter(([f]) => f.thumb);
  $('#checkOut').innerHTML = `<div class="card res">
    <div class="score">${ring(R.score)}<div><h2>${esc(R.verdict)}</h2><p class="muted small">${esc(ex.name)}${R.reps ? ` · ${R.reps} rep${R.reps > 1 ? 's' : ''} seen` : ''} · working: ${ex.primary.map(m => MNAME[m]).join(', ')}</p></div></div>
    <div class="viewer"><div class="vwrap"><video id="vid" playsinline muted loop src="${lastResult.url}"></video><canvas id="ov"></canvas></div></div>
    <div class="vtools"><button class="chip" data-play>Pause</button><button class="chip" data-slow>Slow-mo</button><button class="chip" data-bottom>Bottom of rep</button></div>
    <div class="vtools"><button class="chip" data-mode="yours">Yours</button><button class="chip" data-mode="correct">Correct way</button><button class="chip" data-mode="both">Both</button><button class="chip" data-glow>Muscles</button></div>
    <div class="strip scroll">${thumbs.map(([f, i]) => `<button data-fi="${i}" aria-label="Jump to ${f.t.toFixed(1)} seconds"><img src="${f.thumb}" alt=""><i style="background:${STC[R.frameStatus[i]]}"></i></button>`).join('')}</div>
    <h3 style="font-size:22px">Measured</h3><div class="meas">${R.measures.map(m => `<div class="mrow"><i style="background:${STC[m.st]}"></i><span>${esc(m.label)}<br><span class="small muted">Target: ${esc(m.target)}</span></span><b>${esc(m.val)}</b></div>`).join('')}</div>
    <h3 style="font-size:22px;margin-top:14px">Coaching</h3>${R.faults.map(x => `<div class="fault ${x.st === 'red' ? 'red' : x.st === 'green' ? 'green' : ''}"><h4>${esc(x.title)}</h4><p>${esc(x.cue)}</p>${x.why ? `<p class="small muted">${esc(x.why)}</p>` : ''}</div>`).join('')}
    ${R.notes.length ? `<p class="small muted">Also noticed: ${R.notes.map(esc).join(' · ')}</p>` : ''}
    <div class="actions"><button class="btn" data-save="img" hidden>Save report</button><button class="btn" data-save="vid" hidden>Save marked-up video</button></div>
    <details class="src"><summary>How this works and sources</summary><p>${STANDALONE ? 'The body tracker on your phone finds your joints' : 'Claude finds your joints'} in ${frames.length} small frames (about 4 a second); this page smooths them, measures the angles itself and compares them with coaching standards. The green figure is your own body with the target angles. Joint positions are approximate, so treat small differences (a few degrees) as noise.</p><ul>${[...new Set(R.faults.map(x => x.src).concat(ex.src))].map(s => `<li>${esc(SRC[s])}</li>`).join('')}</ul></details></div>`;
  const vid = $('#vid'), cv = $('#ov'), end = frames[frames.length - 1].t + .25;
  vid.addEventListener('play', syncTools); vid.addEventListener('pause', syncTools);
  vid.addEventListener('loadedmetadata', () => { cv.width = vid.videoWidth; cv.height = vid.videoHeight; vid.play().catch(() => { $('[data-play]').textContent = 'Play'; }); });
  cancelAnimationFrame(rafV);
  let lastT = -1;
  const loop = () => {
    if (!vid.isConnected) return;
    if (vid.currentTime > end) vid.currentTime = 0;
    if (vid.currentTime !== lastT || lastResult.dirty) { lastT = vid.currentTime; lastResult.dirty = false; paintAt(cv, vid.currentTime); }
    rafV = requestAnimationFrame(loop);
  };
  rafV = requestAnimationFrame(loop);
  syncTools();
  (async () => { let d = null; try { d = window.claude && await claude.use('downloads'); } catch (e) {} if (d || STANDALONE) $$('[data-save]').forEach(b => b.hidden = false); })();
}
function paintAt(cv, t) {
  const s = lastResult, ex = BY[s.exId], ctx = cv.getContext('2d'); if (!cv.width) return;
  ctx.clearRect(0, 0, cv.width, cv.height);
  const pose = poseAt(s.R, s.frames, t);
  if (s.R.legs && s.R.legs[pose.i]) pose.front = s.R.legs[pose.i].front;
  drawLayer(ctx, cv.width, cv.height, s.R, pose, s.mode, s.glow, ex); legend(ctx, cv.width, cv.height, s.mode);
}
function syncTools() {
  const s = lastResult, vid = $('#vid');
  $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === s.mode));
  $('[data-glow]').setAttribute('aria-pressed', s.glow); $('[data-slow]').setAttribute('aria-pressed', s.slow);
  if (vid) $('[data-play]').textContent = vid.paused ? 'Play' : 'Pause';
}
$('#checkOut').addEventListener('click', async e => {
  if (!lastResult) return; const s = lastResult, b = e.target.closest('button'), vid = $('#vid'); if (!b || !vid) return;
  if (b.dataset.mode) s.mode = b.dataset.mode;
  else if ('glow' in b.dataset) s.glow = !s.glow;
  else if ('slow' in b.dataset) { s.slow = !s.slow; vid.playbackRate = s.slow ? .35 : 1; }
  else if ('play' in b.dataset) { if (vid.paused) vid.play().catch(() => {}); else vid.pause(); }
  else if ('bottom' in b.dataset) { vid.pause(); vid.currentTime = s.frames[s.R.bottom].t; }
  else if (b.dataset.fi) { vid.pause(); vid.currentTime = s.frames[+b.dataset.fi].t; }
  else if (b.dataset.save) return saveOut(b.dataset.save, b);
  s.dirty = true; syncTools();
});

async function saveOut(kind, btn) {
  const s = lastResult, ex = BY[s.exId], d = STANDALONE ? { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); } } : await claude.use('downloads'); if (!d) return;
  const old = btn.textContent; btn.disabled = true; btn.textContent = 'Preparing…';
  const src = await openVideo(s.url).catch(() => null);
  try {
    if (!src) throw new Error('open');
    const k = Math.min(1, 720 / Math.max(src.videoWidth, src.videoHeight)), c = document.createElement('canvas');
    c.width = Math.round(src.videoWidth * k / 2) * 2; c.height = Math.round(src.videoHeight * k / 2) * 2;
    const x = c.getContext('2d'), lay = document.createElement('canvas'); lay.width = src.videoWidth; lay.height = src.videoHeight;
    const frame = (t, mode) => { const lc = lay.getContext('2d'); lc.clearRect(0, 0, lay.width, lay.height); const pose = poseAt(s.R, s.frames, t); if (s.R.legs && s.R.legs[pose.i]) pose.front = s.R.legs[pose.i].front; drawLayer(lc, lay.width, lay.height, s.R, pose, mode, true, ex); legend(lc, lay.width, lay.height, mode); x.drawImage(src, 0, 0, c.width, c.height); x.drawImage(lay, 0, 0, c.width, c.height); };
    if (kind === 'img') {
      await new Promise(ok => { src.onseeked = ok; src.currentTime = s.frames[s.R.bottom].t; setTimeout(ok, 3000); });
      const W = 900, H = Math.round(c.height * W / c.width) + 260, r = document.createElement('canvas'); r.width = W; r.height = H;
      frame(src.currentTime, 'both'); const y0 = r.getContext('2d'); y0.fillStyle = '#0C0E11'; y0.fillRect(0, 0, W, H); y0.drawImage(c, 0, 0, W, H - 260);
      y0.fillStyle = '#fff'; y0.font = '700 40px "Barlow Condensed",sans-serif'; y0.fillText(`${ex.name}  ·  ${s.R.score}/100`, 24, H - 205);
      y0.font = '500 22px Inter,sans-serif'; let yy = H - 165;
      for (const m of s.R.measures.slice(0, 4)) { y0.fillStyle = STC[m.st]; y0.beginPath(); y0.arc(32, yy - 7, 7, 0, 7); y0.fill(); y0.fillStyle = '#EEF1F5'; y0.fillText(`${m.label}: ${m.val}`, 50, yy); yy += 36; }
      const blob = await new Promise(ok => r.toBlob(ok, 'image/jpeg', .85));
      await d.save({ filename: `form-check-${ex.id}.jpg`, data: blob });
    } else {
      const mime = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
      if (!mime) throw new Error('nomr');
      const rec = new MediaRecorder(c.captureStream(30), { mimeType: mime, videoBitsPerSecond: 2000000 }), parts = [];
      rec.ondataavailable = ev => ev.data.size && parts.push(ev.data);
      const stopped = new Promise(ok => rec.onstop = ok), end = s.frames[s.frames.length - 1].t + .25;
      src.currentTime = 0; await new Promise(ok => { src.onseeked = ok; setTimeout(ok, 2000); });
      rec.start(); await src.play();
      await new Promise(ok => { const tick = () => { frame(src.currentTime, 'both'); btn.textContent = `Recording ${Math.round(src.currentTime / end * 100)}%`; if (src.currentTime >= end || src.ended) ok(); else requestAnimationFrame(tick); }; tick(); });
      src.pause(); rec.stop(); await stopped;
      const blob = new Blob(parts, { type: mime.split(';')[0] });
      await d.save({ filename: `form-check-${ex.id}.${mime.includes('mp4') ? 'mp4' : 'webm'}`, data: blob });
    }
    btn.textContent = 'Saved ✓';
  } catch (e) { btn.textContent = e && e.code === 'declined' ? old : e && e.message === 'nomr' ? 'Video saving not supported here' : 'Could not save'; }
  btn.disabled = false; setTimeout(() => { if (btn.textContent !== old) btn.textContent = old; }, 2500);
}

// ---------- GOAL: about you -> pick a goal body -> targets, calories and a training week
const ACT = [[1.2, 'Mostly sitting, little exercise'], [1.375, 'Light: training 1–3 days a week'], [1.55, 'Moderate: training 3–5 days a week'], [1.725, 'Very active: 6–7 days, or a physical job'], [1.9, 'Physical job plus hard training']];
// bf: target body fat % [men, women]; gain: lean mass to add over a year, kg (women ×0.6); build: drawing params
const BODIES = [
  { id: 'fit', name: 'Fit & healthy', blurb: 'Feel good, move well, look trim in clothes.', bf: [19, 26], gain: 0, style: 'tone', b: { sh: .95, wa: 1.0, limb: .95, def: .1 } },
  { id: 'toned', name: 'Lean & toned', blurb: 'Slim, flat stomach, light muscle shape.', bf: [14, 22], gain: 1, style: 'tone', b: { sh: .97, wa: .92, limb: .95, def: .4 } },
  { id: 'athletic', name: 'Athletic', blurb: 'Sporty and quick: visible muscle, strong legs.', bf: [12, 20], gain: 2.5, style: 'hyper', b: { sh: 1.04, wa: .9, limb: 1.05, def: .6 } },
  { id: 'model', name: 'Fitness model', blurb: 'Broad shoulders, small waist, clear abs.', bf: [10, 18], gain: 4, style: 'hyper', b: { sh: 1.12, wa: .86, limb: 1.12, def: .8 } },
  { id: 'strong', name: 'Strong & solid', blurb: 'Big and powerful, carries more size.', bf: [16, 24], gain: 6, style: 'strength', b: { sh: 1.2, wa: 1.02, limb: 1.25, def: .35 } },
  { id: 'shredded', name: 'Shredded', blurb: 'Stage-lean, every line shows. Hard to hold.', bf: [8, 15], gain: 2, style: 'hyper', b: { sh: 1.08, wa: .82, limb: 1.05, def: 1 } },
];
// goal-body illustration: smooth tapered shapes, proportions and muscle lines change with the goal
function taper(P, R) {
  const L = [], Rt = [];
  P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n; L.push([p[0] + nx * R[i], p[1] + ny * R[i]]); Rt.push([p[0] - nx * R[i], p[1] - ny * R[i]]); });
  const smooth = pts => { let d = `L${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`; for (let i = 1; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`; } const e = pts[pts.length - 1]; return d + ` L${e[0].toFixed(1)} ${e[1].toFixed(1)}`; };
  const r0 = R[0], rn = R[R.length - 1];
  return `M${L[0][0].toFixed(1)} ${L[0][1].toFixed(1)}` + smooth(L).slice(1).replace(/^[^QL]*/, '') + ` A${rn} ${rn} 0 0 1 ${Rt[Rt.length - 1][0].toFixed(1)} ${Rt[Rt.length - 1][1].toFixed(1)}` + smooth([...Rt].reverse()) + ` A${r0} ${r0} 0 0 1 ${L[0][0].toFixed(1)} ${L[0][1].toFixed(1)}Z`;
}
function bodySVG(B, sex) {
  const f = sex === 'f', b = B.b, d = b.def, k = b.limb, uid = B.id + sex;
  const base = f ? { sh: 26, ch: 22, wa: 16.5, hp: 24.5, ua: 4.6, fa: 3.7, th: 11, cf: 6.2 } : { sh: 32, ch: 27, wa: 20.5, hp: 21.5, ua: 5.8, fa: 4.6, th: 10.6, cf: 6.6 };
  const sh = base.sh * b.sh, ch = base.ch * b.sh, wa = base.wa * b.wa, hp = base.hp * (f ? 1 : (b.wa + 1) / 2), ua = base.ua * k, fa = base.fa * k, th = base.th * k, cf = base.cf * k;
  const ink = `rgba(40,48,58,${.18 + .5 * d})`, M = (x, s) => 60 + s * x;
  const tpath = (() => { const r = [[6, 37], [sh * .55, 40, 'Q', sh - 5, 45], [sh + 3, 48, 'Q', sh, 58], [ch, 66, 'L'], [wa + 1, 84, 'Q', wa, 97], [hp + 1, 106, 'Q', hp, 118], [4, 128, 'L']];
    const side = s => r.map((p, i) => i === 0 ? `${M(p[0], s)} ${p[1]}` : p[2] === 'Q' ? `Q${M(p[0], s)} ${p[1]} ${M(p[3], s)} ${p[4]}` : `L${M(p[0], s)} ${p[1]}`).join(' ');
    return `M${side(1)} L${M(-4, 1)} 128 L${M(4, -1)} 128 ` + [...r].reverse().map((p, i, arr) => { const nx = arr[i + 1]; if (!nx) return ''; if (p[2] === 'Q') return `Q${M(p[0], -1)} ${p[1]} ${M(nx[2] === 'Q' ? nx[3] : nx[0], -1)} ${nx[2] === 'Q' ? nx[4] : nx[1]}`; return `L${M(nx[2] === 'Q' ? nx[3] : nx[0], -1)} ${nx[2] === 'Q' ? nx[4] : nx[1]}`; }).join(' ') + ' Z'; })();
  const arm = s => taper([[M(sh - 1, s), 52], [M(sh + 3 + ua * .3, s), 70], [M(sh + 5, s), 88], [M(sh + 7, s), 102], [M(sh + 8, s), 118]], [ua, ua * 1.12, ua * .72, fa, fa * .62]);
  const leg = s => taper([[M(hp * .52, s), 116], [M(hp * .55, s), 136], [M(11, s), 162], [M(11.5, s), 176], [M(12, s), 198]], [th, th * .92, th * .55, cf, cf * .48]);
  const lines = [];
  if (!f && d > .1) lines.push(...[-1, 1].map(s => `<path d="M${M(2, s)} 73 Q${M(ch * .6, s)} 76 ${M(ch * .92, s)} 64"/>`));
  if (d > .3) { lines.push(`<path d="M60 ${f ? 76 : 74} V112"/>`); [80, 89, 98].forEach(y => lines.push(`<path d="M${M(wa * .55, -1)} ${y} Q60 ${y + 2} ${M(wa * .55, 1)} ${y}"/>`)); }
  if (d > .5) lines.push(...[-1, 1].map(s => `<path d="M${M(wa * .85, s)} 96 Q${M(wa * .55, s)} 110 ${M(7, s)} 122"/>`), ...[-1, 1].map(s => `<path d="M${M(sh + 1, s)} 50 Q${M(sh + 7, s)} 58 ${M(sh + 4, s)} 68"/>`));
  if (d > .55) lines.push(...[-1, 1].map(s => `<path d="M${M(hp * .3, s)} 140 Q${M(hp * .45, s)} 156 ${M(8, s)} 160"/>`), ...[-1, 1].map(s => `<path d="M${M(sh + 4, s)} 72 Q${M(sh + 6 + ua * .5, s)} 78 ${M(sh + 5, s)} 86"/>`));
  if (d > .8) lines.push(...[-1, 1].map(s => `<path d="M${M(10, s)} 168 Q${M(14 + cf * .4, s)} 176 ${M(11, s)} 188"/>`));
  const kit = f ? `<path d="M${M(ch * .95, -1)} 58 Q60 54 ${M(ch * .95, 1)} 58 L${M(ch * .9, 1)} 76 Q60 79 ${M(ch * .9, -1)} 76 Z" fill="#262B33"/><path d="M${M(hp - .5, -1)} 113 Q60 117 ${M(hp - .5, 1)} 113 L${M(hp - 2, 1)} 130 L60 126 L${M(hp - 2, -1)} 130 Z" fill="#262B33"/>`
    : `<path d="M${M(hp + .5, -1)} 112 Q60 115 ${M(hp + .5, 1)} 112 L${M(hp + 1, 1)} 142 L${M(2, 1)} 142 L60 130 L${M(2, -1)} 142 L${M(hp + 1, -1)} 142 Z" fill="#262B33"/>`;
  const hair = f ? `<ellipse cx="60" cy="16" rx="12.5" ry="9" fill="#3A3F47"/><path d="M69 18 Q80 26 74 42 Q70 34 67 26 Z" fill="#3A3F47"/>` : `<path d="M48.5 21 Q49 9 60 9 Q71 9 71.5 21 Q66 14 60 14 Q54 14 48.5 21 Z" fill="#3A3F47"/>`;
  return `<svg viewBox="0 0 120 214" role="img" aria-label="${esc(B.name)} body shape">
    <defs><linearGradient id="sk${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7F8FA"/><stop offset="1" stop-color="#BFC6CF"/></linearGradient></defs>
    <ellipse cx="60" cy="208" rx="30" ry="3.5" fill="rgba(255,255,255,.08)"/>
    <g fill="url(#sk${uid})">${[-1, 1].map(s => `<path d="${leg(s)}"/><ellipse cx="${M(13.5, s)}" cy="202" rx="6" ry="3.2"/>`).join('')}
    <path d="${tpath}"/><path d="M54.5 28 L65.5 28 L66 39 L54 39 Z"/><ellipse cx="60" cy="21" rx="10" ry="12"/>
    ${[-1, 1].map(s => `<path d="${arm(s)}"/><ellipse cx="${M(sh + 8.3, s)}" cy="122" rx="${fa * .7}" ry="${fa}"/>`).join('')}</g>
    ${hair}${kit}<g fill="none" stroke="${ink}" stroke-width="1.3" stroke-linecap="round">${lines.join('')}</g></svg>`;
}
function fuelStats() {
  const { sex, age, cm, kg, act } = fuel, m = sex === 'm' ? 1 : 0, bmi = kg / ((cm / 100) ** 2);
  const bf = fuel.bf > 0 ? +fuel.bf : Math.max(5, 1.2 * bmi + .23 * age - 10.8 * m - 5.4);
  const bmr = 10 * kg + 6.25 * cm - 5 * age + (m ? 5 : -161);
  return { bmi, bf, lbm: kg * (1 - bf / 100), bmr, tdee: bmr * act, m };
}
function goalFor(B) {
  const S = fuelStats(), tbf = B.bf[S.m ? 0 : 1], gain = B.gain * (S.m ? 1 : .6);
  const tw = (S.lbm + gain) / (1 - tbf / 100), fatLoss = Math.max(0, fuel.kg - S.lbm - (tw * tbf / 100));
  const cut = S.bf > tbf + 2.5, lean = !cut && tw > fuel.kg + 1;
  const cutWeeks = cut ? Math.ceil(fatLoss / (fuel.kg * .0065)) : 0, gainWeeks = Math.ceil(gain / (S.m ? .07 : .045));
  return { S, tbf, gain, tw, cut, lean, cutWeeks, gainWeeks, fatLoss };
}
const PLANS = {
  gym: {
    A: ['squat', 'bench-press', 'lat-pulldown', 'rdl', 'plank'], B: ['deadlift', 'incline-press', 'bent-row', 'lunge', 'crunch'], C: ['leg-press', 'db-press', 'pullup', 'hip-thrust', 'curl', 'pushdown'],
    U: ['bench-press', 'bent-row', 'ohp', 'lat-pulldown', 'curl', 'pushdown'], L: ['squat', 'rdl', 'leg-press', 'leg-curl', 'calf-raise', 'plank'],
    P: ['bench-press', 'incline-press', 'db-press', 'lateral-raise', 'pushdown', 'dips'], Q: ['pullup', 'lat-pulldown', 'cable-row', 'face-pull', 'curl', 'hammer-curl'], G: ['squat', 'rdl', 'leg-press', 'leg-extension', 'leg-curl', 'calf-raise'],
  },
  home: {
    A: ['goblet-squat', 'pushup', 'bent-row', 'glute-bridge', 'plank'], B: ['split-squat', 'db-press', 'rdl', 'mountain-climber', 'dead-bug'], C: ['lunge', 'db-bench', 'step-up', 'curl', 'oh-ext', 'crunch'],
    U: ['pushup', 'bent-row', 'db-press', 'lateral-raise', 'curl', 'oh-ext'], L: ['goblet-squat', 'rdl', 'split-squat', 'glute-bridge', 'calf-raise', 'plank'],
    P: ['pushup', 'db-bench', 'db-press', 'lateral-raise', 'oh-ext', 'bench-dip'], Q: ['bent-row', 'chinup', 'front-raise', 'curl', 'hammer-curl', 'dead-bug'], G: ['goblet-squat', 'rdl', 'split-squat', 'step-up', 'glute-bridge', 'calf-raise'],
  },
};
const SPLITS = { 2: { mon: 'A', thu: 'B' }, 3: { mon: 'A', wed: 'B', fri: 'C' }, 4: { mon: 'U', tue: 'L', thu: 'U', fri: 'L' }, 5: { mon: 'P', tue: 'Q', wed: 'G', fri: 'U', sat: 'L' }, 6: { mon: 'P', tue: 'Q', wed: 'G', thu: 'P', fri: 'Q', sat: 'G' } };
const SPLITNAME = { A: 'Full body A', B: 'Full body B', C: 'Full body C', U: 'Upper body', L: 'Lower body', P: 'Push', Q: 'Pull', G: 'Legs' };
function buildWeek(B) {
  const where = fuel.where === 'home' ? 'home' : 'gym', sp = SPLITS[fuel.days] || SPLITS[3], st = B.style;
  const big = new Set(['squat', 'deadlift', 'bench-press', 'ohp', 'front-squat', 'leg-press', 'rdl', 'bent-row', 'pullup', 'hip-thrust', 'goblet-squat', 'db-bench', 'db-press']);
  const W = {};
  for (const d of DAYS) {
    const k = sp[d]; if (!k) { W[d] = { rest: true, items: [] }; continue; }
    const mk = w2 => PLANS[w2][k].filter(id => BY[id]).map(id => {
      const ex = BY[id], comp = big.has(id);
      let sets = 3, reps = st === 'strength' ? (comp ? 5 : 8) : st === 'hyper' ? (comp ? 8 : 12) : (comp ? 10 : 15);
      if (st === 'strength' && comp) sets = 4; if (st === 'hyper' && comp) sets = 4; if (ex.cat === 'Core') reps = 15;
      return newItem(id, sets, reps, st === 'tone' ? 30 : 45);
    });
    W[d] = { rest: false, label: SPLITNAME[k], mode: where, items: mk(where), alt: mk(where === 'home' ? 'gym' : 'home') };
  }
  return W;
}
function renderFuel() {
  const imp = fuel.units === 'imperial';
  const ft = Math.floor(fuel.cm / 30.48), inch = Math.round((fuel.cm / 2.54) - ft * 12), lb = Math.round(fuel.kg * 2.2046);
  $('#fuelForm').innerHTML = `
    <div class="wide seg" role="group" aria-label="Units"><button data-u="metric" aria-pressed="${!imp}">kg · cm</button><button data-u="imperial" aria-pressed="${imp}">lb · ft</button></div>
    <div class="wide seg" role="group" aria-label="Sex"><button data-sex="m" aria-pressed="${fuel.sex === 'm'}">Male</button><button data-sex="f" aria-pressed="${fuel.sex === 'f'}">Female</button></div>
    <label>Age<input type="number" inputmode="numeric" id="fAge" value="${fuel.age}" min="14" max="90"></label>
    ${imp ? `<label>Weight (lb)<input type="number" inputmode="decimal" id="fLb" value="${lb}"></label><label>Height (ft)<input type="number" inputmode="numeric" id="fFt" value="${ft}"></label><label>Height (in)<input type="number" inputmode="numeric" id="fIn" value="${inch}"></label>`
      : `<label>Weight (kg)<input type="number" inputmode="decimal" id="fKg" value="${fuel.kg}"></label><label class="wide">Height (cm)<input type="number" inputmode="numeric" id="fCm" value="${fuel.cm}"></label>`}
    <label class="wide">Body fat % if you know it (optional)<input type="number" inputmode="decimal" id="fBf" value="${fuel.bf || ''}" placeholder="We'll estimate it"></label>
    <label class="wide">Activity<select id="fAct">${ACT.map(([v, t]) => `<option value="${v}" ${+fuel.act === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="wide">Training days a week<div class="seg" role="group">${[2, 3, 4, 5, 6].map(n => `<button data-days="${n}" aria-pressed="${+fuel.days === n}">${n}</button>`).join('')}</div></label>
    <label class="wide">Where you train<div class="seg" role="group"><button data-where="gym" aria-pressed="${fuel.where !== 'home'}">Gym</button><button data-where="home" aria-pressed="${fuel.where === 'home'}">Home (dumbbells)</button></div></label>`;
  renderGoals(); fuelOut(); renderProgress();
}
function renderGoals() {
  const S = fuelStats();
  $('#goalPick').innerHTML = `<h2>Pick the body you want</h2><p class="muted small">You now: about ${Math.round(S.bf)}% body fat${fuel.bf > 0 ? '' : ' (estimated from height, weight and age; a rough guide)'}, ${Math.round(S.lbm)} kg lean mass. Targets below are worked out for you.</p>
    <div class="bodies">${BODIES.map(B => { const g = goalFor(B); return `<button class="body" data-goal="${B.id}" aria-pressed="${fuel.goalId === B.id}">
      <div class="stage">${bodySVG(B, fuel.sex)}</div><b>${esc(B.name)}</b><span class="small muted">${esc(B.blurb)}</span>
      <span class="bstats"><span>${g.tbf}%<small>body fat</small></span><span>${wt(g.tw)}<small>target</small></span></span></button>`; }).join('')}</div>
    <p class="small muted">Illustrations, not photos. Everyone carries muscle and fat differently, so treat targets as a guide.</p>`;
}
const wt = kg => fuel.units === 'imperial' ? `${Math.round(kg * 2.2046)} lb` : `${Math.round(kg)} kg`;
function fuelOut() {
  const B = BODIES.find(x => x.id === fuel.goalId);
  if (!B) { $('#fuelOut').innerHTML = `<h2>Your plan</h2><p class="muted">Pick a goal body above and your targets, calories and training week appear here.</p>`; return; }
  const g = goalFor(B), S = g.S, kg = fuel.kg;
  const phase = g.cut ? 'cut' : g.lean ? 'build' : 'recomp';
  const kcal = Math.round(S.tdee * (phase === 'cut' ? .8 : phase === 'build' ? 1.1 : 1) / 10) * 10;
  const pPer = phase === 'cut' ? 2.2 : 1.8, prot = Math.round(kg * pPer), fat = Math.round(kcal * .25 / 9), carb = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
  const pk = prot * 4 / kcal * 100, fk = fat * 9 / kcal * 100, ck = Math.max(0, 100 - pk - fk), water = fuel.sex === 'm' ? 2.0 : 1.6, meal = Math.round(kg * .4);
  const months = w => w < 6 ? `${w} weeks` : `${Math.round(w / 4.3)} months`;
  const steps = [];
  if (g.cut) steps.push(`<b>Phase 1, lean out:</b> about ${months(g.cutWeeks)} losing about ${wt(g.fatLoss)} of fat, about 0.5–0.75% of body weight a week.`);
  if (g.gain > .5) steps.push(`<b>${g.cut ? 'Phase 2, build' : 'Build'}:</b> add about ${wt(g.gain)} of muscle, which takes roughly ${months(g.gainWeeks)} of steady training.`);
  if (!steps.length) steps.push('<b>Recomposition:</b> eat at maintenance, train hard, and your shape will shift over 3–6 months.');
  const W = buildWeek(B);
  lastPlan = W;
  $('#fuelOut').innerHTML = `<h2>Your plan: ${esc(B.name.toLowerCase())}</h2>
    <div class="tgt"><div><span class="small muted">Now</span><b>${wt(kg)}</b><span class="small muted">~${Math.round(S.bf)}% fat</span></div><i>→</i><div><span class="small muted">Target</span><b>${wt(g.tw)}</b><span class="small muted">${g.tbf}% fat</span></div></div>
    <ul class="tips">${steps.map(s => `<li>${s}</li>`).join('')}</ul>
    ${B.id === 'shredded' ? '<div class="notice small">Shredded is a short-term look (photo shoots, competitions). Most people feel and train better a few % higher.</div>' : ''}
    <h3 style="font-size:24px;margin-top:16px">Food, ${phase === 'cut' ? 'while leaning out' : phase === 'build' ? 'while building' : 'every day'}</h3>
    <div class="big">${kcal.toLocaleString()} <span style="font-size:.4em">kcal a day</span></div>
    <p class="small muted">You burn about ${Math.round(S.tdee).toLocaleString()} kcal a day (resting ${Math.round(S.bmr).toLocaleString()}). ${phase === 'cut' ? '20% below that.' : phase === 'build' ? '10% above that.' : 'Matched to it.'}</p>
    <div class="macros"><div class="macro"><b>${prot} g</b><span>Protein · ${pPer} g/kg</span></div><div class="macro"><b>${carb} g</b><span>Carbs</span></div><div class="macro"><b>${fat} g</b><span>Fat · 25%</span></div></div>
    <div class="split"><i style="width:${pk}%;background:var(--hot)"></i><i style="width:${ck}%;background:var(--mute)"></i><i style="width:${fk}%;background:var(--ink)"></i></div>
    <ul class="tips"><li>Protein over 3–5 meals: about ${meal} g each.</li><li>Water: about ${water} L a day, plus 0.5–1 L per hour of training.</li>${phase === 'cut' ? '<li>Walk 8,000–10,000 steps a day; it burns fat without hurting recovery.</li>' : ''}<li>Weigh yourself 3–4 mornings a week and use the weekly average. Adjust calories by 100–200 if it stalls for 2 weeks.</li></ul>
    <h3 style="font-size:24px;margin-top:16px">Training: ${fuel.days} days a week, ${fuel.where === 'home' ? 'at home' : 'in the gym'}</h3>
    <div class="weekprev">${DAYS.map((d, i) => { const w = W[d]; return `<div class="wp"><b>${DAYN[i].slice(0, 3)}</b>${w.rest ? '<span class="muted">Rest</span>' : `<span>${esc(w.label)}</span><small class="muted">${w.items.map(it => `${esc(BY[it.id].name)} ${it.sets}×${BY[it.id].note ? it.secs + 's' : it.reps}`).join(' · ')}</small>`}</div>`; }).join('')}</div>
    <p class="small muted">${B.style === 'strength' ? 'Heavy compound lifts for 4×5, accessories for 3×8. Rest 2–3 minutes on the big lifts.' : B.style === 'hyper' ? 'Muscle-building ranges: 4×8 on the big lifts, 3×12 on the rest. Last 1–2 reps should be hard.' : 'Moderate weights, 3×10–15 reps. Stop each set 1–2 reps before failure.'} Add a little weight or a rep each week. Each day also comes with a ${fuel.where === 'home' ? 'gym' : 'home'} version: switch with the arrows on the day in your week.</p>
    <div class="actions"><button class="btn hot" data-apply>Put this plan in my week</button></div>
    <p class="small muted">General guidance for healthy adults, not medical advice. If you have a health condition, are pregnant, or under 18, check with a doctor or dietitian.</p>
    <details class="src"><summary>Sources</summary><ul>${['deurenberg91', 'mifflin90', 'helms14', 'iraki19', 'morton18', 'issn17', 'schoen18', 'schoen17', 'acsm09', 'iom05', 'efsa10', 'acsm07'].map(s => `<li>${esc(SRC[s])}</li>`).join('')}</ul></details>`;
}
let lastPlan = null;
$('#v-fuel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('apply' in b.dataset) {
    if (!lastPlan) return;
    const had = DAYS.some(d => week[d].items.length);
    if (had && b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Tap again to replace your current week'; return; }
    for (const d of DAYS) { const p = lastPlan[d]; week[d] = { rest: p.rest, items: p.items.map(it => ({ ...it })), ...(p.alt ? { mode: p.mode, alt: p.alt.map(it => ({ ...it })) } : {}) }; store.save(d); }
    b.textContent = 'Added to your week ✓'; b.dataset.sure = ''; selDay = DAYS.find(d => !week[d].rest) || selDay; setTimeout(() => go('plan'), 700); return;
  }
  if (b.dataset.u) fuel.units = b.dataset.u; else if (b.dataset.sex) { fuel.sex = b.dataset.sex; if (window.FormFigure && store.local('fig') == null) FormFigure.setBody(fuel.sex, false); } else if (b.dataset.goal) fuel.goalId = b.dataset.goal;
  else if (b.dataset.days) fuel.days = +b.dataset.days; else if (b.dataset.where) fuel.where = b.dataset.where; else return;
  store.save('fuel');
  if (b.dataset.goal) { renderGoals(); fuelOut(); $('#fuelOut').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else renderFuel();
});
$('#fuelForm').addEventListener('input', e => {
  const n = id => parseFloat(($('#' + id) || {}).value);
  if (e.target.id === 'fAge' && n('fAge') > 0) fuel.age = n('fAge');
  if (e.target.id === 'fKg' && n('fKg') > 0) fuel.kg = n('fKg');
  if (e.target.id === 'fCm' && n('fCm') > 0) fuel.cm = n('fCm');
  if (e.target.id === 'fLb' && n('fLb') > 0) fuel.kg = Math.round(n('fLb') / 2.2046 * 10) / 10;
  if ((e.target.id === 'fFt' || e.target.id === 'fIn') && n('fFt') >= 0) fuel.cm = Math.round((n('fFt') * 12 + (n('fIn') || 0)) * 2.54);
  if (e.target.id === 'fBf') fuel.bf = n('fBf') > 2 && n('fBf') < 60 ? n('fBf') : 0;
  if (e.target.id === 'fAct') fuel.act = +e.target.value;
  store.save('fuel'); renderGoals(); fuelOut();
});

// ---------- WORKOUT PLAYER: demo of each exercise in turn, 3 speeds, sets, rest timer
const SPEEDS = [['0.5×', 3.2], ['1×', 1.6], ['1.5×', 1.07]];
const BIG = new Set(['squat', 'front-squat', 'deadlift', 'rdl', 'bench-press', 'ohp', 'leg-press', 'bent-row', 'pullup', 'chinup', 'hip-thrust', 'incline-press', 'db-bench', 'db-press', 'goblet-squat', 'split-squat', 'dips', 'lat-pulldown', 'cable-row']);
let P = null;   // { day, items, i, set, view, speed, phase: 'work'|'rest'|'timer'|'done', t0, restEnd, timerEnd, sets }
let pTick = 0, pWake = null;
function playerSpeed() { try { const v = +localStorage.getItem('fc:speed'); return SPEEDS[v] ? v : 1; } catch (e) { return 1; } }
async function startWorkout(day) {
  const items = week[day].items.filter(it => BY[it.id]); if (!items.length) return;
  P = { day, items, i: 0, set: 1, view: 'side', speed: playerSpeed(), phase: 'work', t0: Date.now(), sets: 0 };
  $('#player').classList.add('on'); document.body.style.overflow = 'hidden';
  try { if ('wakeLock' in navigator) pWake = await navigator.wakeLock.request('screen'); } catch (e) {}
  renderPlayer();
}
function stopFigs() { ['#pFig'].forEach(q => { const c = $(q); if (c) FormFigure.stop(c); }); }
function closePlayer() { stopFigs(); clearInterval(pTick); $('#player').classList.remove('on'); document.body.style.overflow = ''; try { pWake && pWake.release(); } catch (e) {} pWake = null; P = null; renderPlan(); }
const restFor = it => BY[it.id].note ? 45 : BIG.has(it.id) ? 90 : 60;
function renderPlayer() {
  if (!P) return;
  stopFigs(); clearInterval(pTick);
  const el = $('#playerIn'), it = P.items[P.i], ex = BY[it.id], timed = !!ex.note, n = P.items.length;
  const totalSets = P.items.reduce((a, x) => a + x.sets, 0), doneSets = P.items.slice(0, P.i).reduce((a, x) => a + x.sets, 0) + P.set - 1;
  { const now = Date.now(); if (P.lastI == null) { P.lastI = P.i; P.mark = P.t0; P.kc = 0; }
    if (P.lastI !== P.i || (P.phase === 'done' && !P.kcDone)) { P.kc += kcalOf(P.items[P.lastI].id, now - P.mark); P.lastI = P.i; P.mark = now; } }
  if (P.phase === 'done') {
    const mins = Math.max(1, Math.round((Date.now() - P.t0) / 60000));
    if (!P.kcDone && P.sets) { const dt0 = dateOf(P.day) <= ymd(new Date()) ? dateOf(P.day) : ymd(new Date());
      addHist({ t: Date.now(), d: dt0, day: P.day, src: 'player', mins, kc: Math.round(P.kc), ex: P.items.map((it, k) => ({ id: it.id, sets: (P.rec || {})[k] || [] })).filter(x => x.sets.length) }); }
    if (!P.kcDone) { P.kcDone = true; const dt = dateOf(P.day); if (dt <= ymd(new Date())) { log.kc = log.kc || {}; log.kc[dt] = Math.round((log.kc[dt] || 0) + P.kc); const ks = Object.keys(log.kc).sort(); for (const k of ks.slice(0, -120)) delete log.kc[k]; store.save('log'); } }
    el.innerHTML = `<div class="pfin"><div class="pbadge">✓</div><h2>Workout complete</h2><p>${n} exercise${n > 1 ? 's' : ''} · ${P.sets} set${P.sets === 1 ? '' : 's'} · ${mins} min</p><p class="pkcal">🔥 ≈ ${Math.round(P.kc)} kcal</p><p class="muted small">Estimate for ${fuel.kg > 0 ? fuel.kg + ' kg' : '75 kg (set your weight in Goal)'} from exercise and time, using 2024 Compendium MET values.</p>
      <p class="muted small">Logged as completed for ${DAYN[DAYS.indexOf(P.day)]}. Great work.</p><button class="btn hot" data-pl="close">Done</button></div>`;
    return;
  }
  const next = P.items[P.i + 1], nextEx = next && BY[next.id];
  el.innerHTML = `<div class="ptop"><button class="icon" data-pl="close" aria-label="Close workout">${ICON.x}</button>
      <div class="pprog"><span>Exercise ${P.i + 1} of ${n}</span><i><b style="width:${doneSets / totalSets * 100}%"></b></i></div></div>
    <div class="pstage stage"><canvas id="pFig"></canvas>
      ${P.phase === 'rest' ? `<div class="prest"><span>Rest</span><b id="pRest">${Math.max(0, Math.ceil((P.restEnd - Date.now()) / 1000))}</b><small>Next: ${P.set <= it.sets ? `set ${P.set} of ${esc(ex.name)}` : nextEx ? esc(nextEx.name) : 'finish'}</small>
        <div class="prow"><button class="btn" data-pl="more">+15 s</button><button class="btn hot" data-pl="skip">Skip rest</button></div></div>` : ''}
      ${P.phase === 'timer' ? `<div class="prest"><span>Hold</span><b id="pRest">${Math.max(0, Math.ceil((P.timerEnd - Date.now()) / 1000))}</b><small>${esc(ex.name)} · set ${P.set} of ${it.sets}</small><div class="prow"><button class="btn" data-pl="timerdone">Finish set</button></div></div>` : ''}
    </div>
    <div class="pctl"><div class="seg" role="group" aria-label="View">${ex.view === 'side' ? `<button data-pv="side" aria-pressed="${P.view === 'side'}">Side</button><button data-pv="3d" aria-pressed="${P.view === '3d'}">3/4</button>` : '<button aria-pressed="true">Front</button>'}</div>
      <div class="seg" role="group" aria-label="Demo speed">${SPEEDS.map(([l], k) => `<button data-ps="${k}" aria-pressed="${P.speed === k}">${l}</button>`).join('')}</div></div>
    <div class="pinfo"><h2>${esc(ex.name)}</h2>
      <div class="pset"><b>Set ${Math.min(P.set, it.sets)} of ${it.sets}</b><span>${timed ? `${it.secs} s hold` : `${it.reps} reps`}</span></div>
      <div class="mus">${ex.primary.map(m => `<span class="chip p">${MNAME[m]}</span>`).join('')}${ex.secondary.slice(0, 2).map(m => `<span class="chip">${MNAME[m]}</span>`).join('')}</div>
      <ul class="pcues">${ex.cues.slice(0, 3).map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>
    <div class="pfoot">
      ${P.phase === 'work' ? (timed ? `<button class="btn hot pbig" data-pl="timer">▶ Start ${it.secs} s hold</button>` : `<button class="btn hot pbig" data-pl="set">✓ Set done</button>`) : ''}
      <div class="prow"><button class="btn" data-pl="prev" ${P.i === 0 ? 'disabled' : ''}>‹ Previous</button>${canLive(ex.id) ? liveWorkoutLink(P.day, 'btn', P.i, P.set, '● Go live') : ''}<button class="btn" data-pl="next">${P.i === n - 1 ? 'Finish' : 'Next ›'}</button></div>
      ${nextEx ? `<p class="muted small" style="margin:8px 0 0">Up next: ${esc(nextEx.name)} · ${next.sets}×${nextEx.note ? next.secs + ' s' : next.reps}</p>` : ''}
    </div>`;
  FormFigure.animate($('#pFig'), ex, { slow: SPEEDS[P.speed][1], labels: P.view === 'side', view3d: P.view === '3d' && ex.view === 'side' });
  if (P.phase === 'rest' || P.phase === 'timer') pTick = setInterval(() => {
    const end = P.phase === 'rest' ? P.restEnd : P.timerEnd, left = Math.ceil((end - Date.now()) / 1000), b = $('#pRest'); if (b) b.textContent = Math.max(0, left);
    if (left <= 0) { clearInterval(pTick); if (navigator.vibrate) try { navigator.vibrate([80, 60, 80]); } catch (e) {} if (P.phase === 'rest') { P.phase = 'work'; renderPlayer(); } else finishSet(); }
  }, 250);
}
function finishSet() {
  const it = P.items[P.i]; P.sets++;
  P.rec = P.rec || {}; (P.rec[P.i] = P.rec[P.i] || []).push(BY[it.id] && BY[it.id].note ? { h: it.secs } : { r: it.reps });
  if (P.set < it.sets) { P.set++; P.phase = 'rest'; P.restEnd = Date.now() + restFor(it) * 1000; }
  else if (P.i < P.items.length - 1) { P.i++; P.set = 1; P.phase = 'rest'; P.restEnd = Date.now() + restFor(it) * 1000; }
  else return finishWorkout();
  renderPlayer();
}
function finishWorkout() {
  const dt = dateOf(P.day); if (dt <= ymd(new Date()) && !log.done.includes(dt)) { log.done.push(dt); store.save('log'); }
  P.phase = 'done'; renderPlayer();
}
$('#player').addEventListener('click', e => {
  if (!P) return; const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.pl;
  if (b.dataset.ps) { P.speed = +b.dataset.ps; try { localStorage.setItem('fc:speed', P.speed); } catch (err) {} return renderPlayer(); }
  if (b.dataset.pv) { P.view = b.dataset.pv; return renderPlayer(); }
  if (a === 'close') return closePlayer();
  if (a === 'set') return finishSet();
  if (a === 'timer') { P.phase = 'timer'; P.timerEnd = Date.now() + P.items[P.i].secs * 1000; return renderPlayer(); }
  if (a === 'timerdone') return finishSet();
  if (a === 'more') { P.restEnd += 15000; return; }
  if (a === 'skip') { P.phase = 'work'; return renderPlayer(); }
  if (a === 'prev' && P.i > 0) { P.i--; P.set = 1; P.phase = 'work'; return renderPlayer(); }
  if (a === 'next') { if (P.i < P.items.length - 1) { P.i++; P.set = 1; P.phase = 'work'; return renderPlayer(); } return finishWorkout(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && P) closePlayer(); });

// ---------- PROGRESS: weekly check-in photos (kept on this phone only) + weight trend
const pdb = {
  db: null,
  async open() {
    if (this.db) return this.db;
    if (!('indexedDB' in window)) throw new Error('no idb');
    this.db = await new Promise((ok, bad) => { const r = indexedDB.open('musclesire', 1); r.onupgradeneeded = () => r.result.createObjectStore('checkins', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); setTimeout(() => bad(new Error('idb timeout')), 4000); });
    return this.db;
  },
  async tx(mode, fn) { const db = await this.open(); return new Promise((ok, bad) => { const t = db.transaction('checkins', mode), st = t.objectStore('checkins'), r = fn(st); t.oncomplete = () => ok(r && r.result); t.onerror = () => bad(t.error); }); },
  all() { return this.tx('readonly', st => st.getAll()).then(a => (a || []).sort((x, y) => x.date < y.date ? -1 : 1)); },
  put(e) { return this.tx('readwrite', st => st.put(e)); },
  del(id) { return this.tx('readwrite', st => st.delete(id)); },
};
let checkins = [], pOK = true, pUrls = [], draft = null, cmp = { a: null, b: null, view: 'front', n: -1 };
const wt1 = kg => fuel.units === 'imperial' ? `${(Math.round(kg * 22.046) / 10).toString()} lb` : `${(Math.round(kg * 10) / 10).toString()} kg`;
const fd = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: d.slice(0, 4) === String(new Date().getFullYear()) ? undefined : '2-digit' });
const urlOf = b => { if (!b) return ''; const u = URL.createObjectURL(b); pUrls.push(u); return u; };
const daysAgo = d => Math.round((new Date(ymd(new Date()) + 'T12:00:00') - new Date(d + 'T12:00:00')) / 864e5);
async function shrink(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 900 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close && bmp.close();
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', .8));
}
function weights() {
  const m = new Map((log.w || []).map(([d, kg]) => [d, kg]));
  for (const e of checkins) if (e.kg) m.set(e.date, e.kg);
  return [...m.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1);
}
function weightChart(W, target) {
  if (W.length < 2) return `<p class="small muted">Your weight trend appears after two check-ins.</p>`;
  const w = 320, h = 140, pad = 26, xs = W.map(x => new Date(x[0] + 'T12:00:00').getTime()), ys = W.map(x => x[1]).concat(target ? [target] : []);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.floor(Math.min(...ys) - 1), y1 = Math.ceil(Math.max(...ys) + 1);
  const X = t => pad + (w - pad - 8) * (x1 > x0 ? (t - x0) / (x1 - x0) : .5), Y = v => 10 + (h - 34) * (1 - (v - y0) / ((y1 - y0) || 1));
  const pts = W.map((p, i) => `${X(xs[i]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" class="wchart" role="img" aria-label="Weight over time">
    <line x1="${pad}" x2="${w - 8}" y1="${h - 24}" y2="${h - 24}" stroke="currentColor" opacity=".2"/>
    <text x="0" y="${Y(y1) + 4}" font-size="10" fill="currentColor" opacity=".6">${wt(y1)}</text><text x="0" y="${Y(y0) + 4}" font-size="10" fill="currentColor" opacity=".6">${wt(y0)}</text>
    ${target ? `<line x1="${pad}" x2="${w - 8}" y1="${Y(target)}" y2="${Y(target)}" stroke="#16A34A" stroke-dasharray="4 3"/><text x="${w - 8}" y="${Y(target) - 4}" font-size="10" text-anchor="end" fill="#16A34A">target ${wt(target)}</text>` : ''}
    <polyline points="${pts}" fill="none" stroke="#FF5A1F" stroke-width="2.5" stroke-linejoin="round"/>
    ${W.map((p, i) => `<circle cx="${X(xs[i])}" cy="${Y(p[1])}" r="3.5" fill="#FF5A1F"/>`).join('')}
    <text x="${pad}" y="${h - 8}" font-size="10" fill="currentColor" opacity=".6">${esc(fd(W[0][0]))}</text><text x="${w - 8}" y="${h - 8}" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">${esc(fd(W[W.length - 1][0]))}</text></svg>`;
}
async function loadCheckins() { try { checkins = await pdb.all(); pOK = true; } catch (e) { checkins = []; pOK = false; } }
async function renderProgress() {
  const el = $('#progress'); if (!el) return;
  await loadCheckins();
  pUrls.forEach(u => URL.revokeObjectURL(u)); pUrls = [];
  const last = checkins[checkins.length - 1], ago = last ? daysAgo(last.date) : null, due = !last || ago >= 7;
  const B = BODIES.find(x => x.id === fuel.goalId), target = B ? goalFor(B).tw : null, W = weights();
  const withPhoto = checkins.filter(e => e.front || e.side);
  if (cmp.n !== withPhoto.length) { cmp.n = withPhoto.length; cmp.a = cmp.b = null; }
  if (!cmp.a || !withPhoto.find(e => e.id === cmp.a)) cmp.a = withPhoto[0] && withPhoto[0].id;
  if (!cmp.b || !withPhoto.find(e => e.id === cmp.b)) cmp.b = withPhoto[withPhoto.length - 1] && withPhoto[withPhoto.length - 1].id;
  const A = checkins.find(e => e.id === cmp.a), Z = checkins.find(e => e.id === cmp.b);
  const pic = (e, v) => e && e[v] ? `<img src="${urlOf(e[v])}" alt="${esc(v)} photo ${esc(e.date)}">` : `<div class="nopic">No ${esc(v)} photo</div>`;
  const diff = A && Z && A.kg && Z.kg ? Z.kg - A.kg : null;
  el.innerHTML = `<div class="phead"><h2>Weekly check-in</h2><span class="badge ${due ? 'full' : 'guide'}">${!last ? 'First one' : due ? 'Due now' : `Next in ${7 - ago} day${7 - ago === 1 ? '' : 's'}`}</span></div>
    <p class="muted small">Once a week: same day, same spot, same light, first thing in the morning. Photos stay on this phone only and are never uploaded.</p>
    ${!pOK ? '<div class="notice small">This view can\'t store photos. Open MuscleSire in your phone\'s browser (the website version) to keep progress photos; weights still save here.</div>' : ''}
    ${draft ? `<div class="draft">
      <div class="form"><label>Date<input type="date" id="pDate" value="${esc(draft.date)}" max="${ymd(new Date())}"></label><label>Weight (${fuel.units === 'imperial' ? 'lb' : 'kg'})<input type="number" inputmode="decimal" id="pKg" value="${draft.kg ? (fuel.units === 'imperial' ? Math.round(draft.kg * 2.2046 * 10) / 10 : draft.kg) : ''}"></label></div>
      ${pOK ? `<div class="pshots">${['front', 'side'].map(v => `<label class="pshot">${draft[v] ? `<img src="${urlOf(draft[v])}" alt="">` : `<span>+ ${v === 'front' ? 'Front' : 'Side'} photo</span>`}<input type="file" accept="image/*" data-shot="${v}"></label>`).join('')}</div>
      <details class="tips2"><summary>How to take them</summary><ul><li>Phone at chest height, 2–3 m away, propped or held by someone else.</li><li>Same clothes each week, relaxed, arms by your sides.</li><li>Front: face the camera. Side: turn left, look ahead.</li><li>Same light every time; a window in front of you works best.</li></ul></details>` : ''}
      <div class="actions"><button class="btn hot" data-p="save">Save check-in</button><button class="btn" data-p="cancel">Cancel</button></div></div>`
      : `<div class="actions" style="margin-top:8px"><button class="btn hot" data-p="new">+ New check-in</button></div>`}
    <h3 style="font-size:22px;margin-top:18px">Weight</h3>${weightChart(W, target)}
    ${W.length >= 2 ? `<p class="small muted">${W[W.length - 1][1] - W[0][1] <= 0 ? 'Down' : 'Up'} ${wt1(Math.abs(W[W.length - 1][1] - W[0][1]))} since ${esc(fd(W[0][0]))}${target ? ` · ${wt1(Math.abs(W[W.length - 1][1] - target))} to target` : ''}.</p>` : ''}
    ${withPhoto.length >= 2 ? `<h3 style="font-size:22px;margin-top:18px">Before and after</h3>
      <div class="cmpsel"><select data-cmp="a" aria-label="Before">${withPhoto.map(e => `<option value="${esc(e.id)}" ${e.id === cmp.a ? 'selected' : ''}>${esc(fd(e.date))}</option>`).join('')}</select><span>→</span><select data-cmp="b" aria-label="After">${withPhoto.map(e => `<option value="${esc(e.id)}" ${e.id === cmp.b ? 'selected' : ''}>${esc(fd(e.date))}</option>`).join('')}</select>
      <div class="seg"><button data-cv="front" aria-pressed="${cmp.view === 'front'}">Front</button><button data-cv="side" aria-pressed="${cmp.view === 'side'}">Side</button></div></div>
      <div class="cmp"><figure>${pic(A, cmp.view)}<figcaption>${esc(fd(A.date))}${A.kg ? ` · ${wt1(A.kg)}` : ''}</figcaption></figure><figure>${pic(Z, cmp.view)}<figcaption>${esc(fd(Z.date))}${Z.kg ? ` · ${wt1(Z.kg)}` : ''}</figcaption></figure></div>
      <p class="small muted">${daysAgo(A.date) - daysAgo(Z.date)} days apart${diff != null ? ` · ${diff <= 0 ? '−' : '+'}${wt1(Math.abs(diff))}` : ''}.</p>
      <div class="actions"><button class="btn" data-p="savecmp">Save side-by-side image</button></div>` : ''}
    ${checkins.length ? `<h3 style="font-size:22px;margin-top:18px">All check-ins</h3><div class="plist">${[...checkins].reverse().map(e => `<div class="pitem">${e.front || e.side ? `<img src="${urlOf(e.front || e.side)}" alt="">` : '<div class="nopic"></div>'}<span><b>${esc(fd(e.date))}</b><small>${e.kg ? wt1(e.kg) : 'No weight'}</small></span><button class="icon" data-pdel="${esc(e.id)}" aria-label="Delete check-in ${esc(e.date)}">${ICON.x}</button></div>`).join('')}</div>` : ''}`;
}
$('#v-fuel').addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.shot && t.files[0] && draft) { try { draft[t.dataset.shot] = await shrink(t.files[0]); } catch (err) { showPNote('That photo could not be read. Try another.'); } renderProgress(); }
  if (t.dataset.cmp) { cmp[t.dataset.cmp] = t.value; renderProgress(); }
  if (t.id === 'pDate' && draft) draft.date = t.value;
  if (t.id === 'pKg' && draft) { const v = parseFloat(t.value); draft.kg = v > 0 ? (fuel.units === 'imperial' ? Math.round(v / 2.2046 * 10) / 10 : v) : null; }
});
function showPNote(msg) { const n = document.createElement('div'); n.className = 'notice small'; n.textContent = msg; $('#progress').prepend(n); setTimeout(() => n.remove(), 3500); }
$('#v-fuel').addEventListener('click', async e => {
  const b = e.target.closest('[data-p],[data-cv],[data-pdel]'); if (!b) return;
  if (b.dataset.cv) { cmp.view = b.dataset.cv; return renderProgress(); }
  if (b.dataset.pdel) { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.style.borderColor = 'var(--bad)'; b.title = 'Tap again to delete'; return; } const id = b.dataset.pdel, e2 = checkins.find(x => x.id === id); try { await pdb.del(id); } catch (err) {} if (e2) { log.w = (log.w || []).filter(([d]) => d !== e2.date); store.save('log'); } return renderProgress(); }
  const p = b.dataset.p;
  if (p === 'new') { draft = { date: ymd(new Date()), kg: fuel.kg }; return renderProgress(); }
  if (p === 'cancel') { draft = null; return renderProgress(); }
  if (p === 'save' && draft) {
    const kgIn = parseFloat(($('#pKg') || {}).value); if (kgIn > 0) draft.kg = fuel.units === 'imperial' ? Math.round(kgIn / 2.2046 * 10) / 10 : kgIn;
    draft.date = ($('#pDate') || {}).value || draft.date;
    const entry = { id: 'c' + Date.now(), date: draft.date, kg: draft.kg || null, front: draft.front || null, side: draft.side || null };
    if (pOK && (entry.front || entry.side)) { try { await pdb.put(entry); } catch (err) { pOK = false; } }
    if (entry.kg) { log.w = (log.w || []).filter(([d]) => d !== entry.date).concat([[entry.date, entry.kg]]).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(-200); store.save('log'); if (entry.date === ymd(new Date()) || !(log.w.some(([d]) => d > entry.date))) { fuel.kg = entry.kg; store.save('fuel'); } }
    if (!pOK && !(entry.front || entry.side) && !entry.kg) return showPNote('Add a weight or a photo first.');
    if (!(entry.front || entry.side) && entry.kg && pOK) { try { await pdb.put(entry); } catch (err) {} }
    draft = null; renderFuel(); return;
  }
  if (p === 'savecmp') {
    const A = checkins.find(x => x.id === cmp.a), Z = checkins.find(x => x.id === cmp.b); if (!A || !Z) return;
    const load = async bl => bl ? createImageBitmap(bl) : null, ia = await load(A[cmp.view]), iz = await load(Z[cmp.view]);
    const H = 900, wOf = im => im ? Math.round(im.width * H / im.height) : 600, c = document.createElement('canvas'); c.width = wOf(ia) + wOf(iz) + 30; c.height = H + 90;
    const x = c.getContext('2d'); x.fillStyle = '#0C0E11'; x.fillRect(0, 0, c.width, c.height);
    if (ia) x.drawImage(ia, 10, 10, wOf(ia), H); if (iz) x.drawImage(iz, wOf(ia) + 20, 10, wOf(iz), H);
    x.fillStyle = '#fff'; x.font = '700 30px Inter,sans-serif'; x.fillText(`${fd(A.date)}${A.kg ? '  ' + wt1(A.kg) : ''}`, 20, H + 56); x.fillText(`${fd(Z.date)}${Z.kg ? '  ' + wt1(Z.kg) : ''}`, wOf(ia) + 30, H + 56);
    x.fillStyle = '#FF5A1F'; x.fillText('MuscleSire', c.width - 190, H + 56);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .88)), name = `musclesire-progress-${Z.date}.jpg`;
    try {
      if (STANDALONE) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
      else { const d = await claude.use('downloads'); if (!d) return showPNote('Saving files is not available in this view.'); await d.save({ filename: name, data: blob }); }
      b.textContent = 'Saved ✓';
    } catch (err) { if (!(err && err.code === 'declined')) showPNote('Could not save the image.'); }
  }
});

// ---------- start
function renderAll() { route(); }
window.addEventListener('focus', () => { if (window.claude) return; const hs = store.local('hist'), lg = store.local('log'); let ch = false;
  if (hs && Array.isArray(hs.list) && hs.list.length !== hist.length) { hist = mergeHist(hist, hs.list); ch = true; }
  if (lg && Array.isArray(lg.done)) { log = lg; ch = true; } if (ch) renderAll(); });
fetch('data/exercises.json').then(r => r.json()).then(d => {
  LIB = d.exercises; SRC = d.sources; CAMS = d.cams; BY = Object.fromEntries(LIB.map(e => [e.id, e]));
  route(); store.init();
}).catch(() => { $('#dayCard').innerHTML = '<div class="empty">The exercise library could not load. Please reload the page.</div>'; });
}
