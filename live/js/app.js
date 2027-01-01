// MuscleSire Live: camera, on-device body tracking (MediaPipe Pose Landmarker), overlay, voice and set summary.
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3';
const MODELS = {
  lite: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  full: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',
};
const FORM_CHECK_URL = '../';
const E = window.LiveEngine;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CATS = [
  ['Legs', ['squat', 'bw-squat', 'goblet-squat', 'front-squat', 'lunge', 'split-squat', 'step-up', 'rdl', 'hip-thrust', 'glute-bridge', 'calf-raise', 'leg-press', 'leg-extension', 'leg-curl', 'lying-leg-curl']],
  ['Chest', ['pushup', 'bench-press', 'incline-press', 'db-bench', 'chest-press', 'dips']],
  ['Back', ['pullup', 'chinup', 'lat-pulldown', 'cable-row', 'bent-row', 'back-ext']],
  ['Shoulders', ['ohp', 'db-press', 'lateral-raise', 'front-raise', 'shoulder-press-m', 'face-pull']],
  ['Arms', ['curl', 'hammer-curl', 'preacher-curl', 'pushdown', 'skullcrusher', 'oh-ext', 'bench-dip']],
  ['Core', ['plank', 'crunch', 'leg-raise', 'dead-bug', 'mountain-climber']],
  ['Full body', ['deadlift', 'jumping-jack']],
  ['Kettlebell', ['kb-swing', 'kb-swing-1arm', 'kb-american-swing', 'kb-deadlift', 'kb-sumo-deadlift', 'kb-suitcase-deadlift', 'kb-single-leg-rdl', 'kb-clean', 'kb-snatch', 'kb-high-pull', 'kb-press', 'kb-bottoms-up-press', 'kb-push-press', 'kb-clean-press', 'kb-floor-press', 'kb-goblet-squat', 'kb-front-squat', 'kb-thruster', 'kb-racked-lunge', 'kb-row', 'kb-gorilla-row', 'kb-renegade-row', 'kb-curl', 'kb-oh-ext', 'kb-calf-raise', 'kb-glute-bridge', 'kb-goblet-reverse-lunge', 'kb-half-kneeling-press', 'kb-situp', 'kb-good-morning', 'kb-dead-bug']],
];
const CAM = {
  side: ['Prop your phone at hip height (about 1 m), upright, on a bench, box or bag.', 'Stand 3 m away (4 big steps), side-on: one shoulder pointing at the phone.', 'Check you can see yourself head to feet, plus the weight, with space around you.', 'Tap Start, step into place during the countdown.'],
  floor: ['Put your phone low, 10–30 cm off the floor, turned sideways, leaning on a shoe or bottle.', 'Set up 2.5 m away (3 big steps) with your body running left to right across the screen.', 'Check you can see yourself head to heels.', 'Tap Start, get into position during the countdown.'],
  bench: ['Put your phone at bench height (about 50 cm), sideways, on a box or plate stack.', 'Place it 2.5 m (3 big steps) out from the middle of the bench, pointing straight at its side.', 'Check your head, feet and the weight are all in shot, even at the top of each rep.', 'Tap Start, get set during the countdown.'],
  machine: ['Walk round the machine and pick the open side, where no frame or weight stack hides you.', 'Put the phone 2–2.5 m (3 big steps) out, in line with your hips, at about 1 m high, sideways.', 'Check knees, hips, shoulders and elbows are all visible, plus the moving part of the machine.', 'Tap Start, get set during the countdown.'],
  hang: ['Prop your phone at chest height (about 1.3 m), upright.', 'Put it 3.5 m (5 big steps) from the bar, side-on to you.', 'Check the bar is at the top and your feet at the bottom of the screen.', 'Tap Start, get on the bar during the countdown.'],
  front: ['Prop your phone at chest height (about 1.3 m), upright.', 'Stand 3 m away (4 big steps), facing the phone, centred.', 'Check you can see head to feet with your arms fully out to the sides.', 'Tap Start, step into place during the countdown.'],
};
let cat = (CATS.find(([, ids]) => ids.includes(opt_ex0())) || CATS[0])[0];
function opt_ex0() { try { const q = new URLSearchParams(location.search).get('ex'); return q || JSON.parse(localStorage.getItem('fcl:ex') || '"squat"'); } catch (e) { return 'squat'; } }
const camKind = id => (E.EX[id] && E.EX[id].cam) || 'side';

// ---- settings (remembered on this phone)
const store = { get(k, d) { try { const v = localStorage.getItem('fcl:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('fcl:' + k, JSON.stringify(v)); } catch (e) {} } };
const qp = new URLSearchParams(location.search).get('ex');
const opt = { ex: E.EX[qp] ? qp : store.get('ex', 'squat'), voice: store.get('voice', true), rec: store.get('rec', false), facing: store.get('facing', 'environment'), acc: store.get('acc', 'lite') };
if (!E.EX[opt.ex]) opt.ex = 'squat';

// ---- workout mode: the day's plan from MuscleSire, ?w=id:sets:reps:secs,...&day=mon&date=YYYY-MM-DD
const WQ = new URLSearchParams(location.search);
const WK = (() => {
  const w = WQ.get('w'); if (!w) return null;
  const list = w.split(',').map(x => { const [id, s, r, t] = x.split(':'); return { id, sets: Math.max(1, Math.min(10, +s || 3)), reps: Math.max(1, Math.min(100, +r || 10)), secs: Math.max(5, Math.min(600, +t || 30)) }; }).filter(x => E.EX[x.id]);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(WQ.get('date') || '') ? WQ.get('date') : null;
  const i0 = Math.max(0, Math.min(list.length - 1, +WQ.get('i') || 0)), s0 = Math.max(1, Math.min(list[i0].sets, +WQ.get('s') || 1));
  return list.length ? { list, i0, s0, day: WQ.get('day'), date, i: i0, set: s0, results: [], t0: 0, restEnd: 0, tick: 0 } : null;
})();
let EXD = null; fetch('../data/exercises.json').then(r => r.json()).then(d => { EXD = {}; for (const x of d.exercises) EXD[x.id] = x; if (running && opt.ex) showPip(opt.ex); }).catch(() => {});
document.addEventListener('click', e => { const b = e.target.closest('#pip'); if (b) b.classList.toggle('big'); });
const MET_HEAVY = new Set(['squat', 'front-squat', 'deadlift', 'rdl', 'hip-thrust', 'kb-deadlift', 'kb-sumo-deadlift', 'kb-suitcase-deadlift', 'kb-goblet-squat', 'kb-front-squat', 'kb-good-morning']),
  MET_CORE = new Set(['plank', 'crunch', 'leg-raise', 'dead-bug', 'back-ext', 'glute-bridge', 'kb-situp', 'kb-dead-bug', 'kb-glute-bridge', 'kb-side-bend']),
  MET_CARDIO = new Set(['mountain-climber', 'jumping-jack', 'kb-clean', 'kb-high-pull', 'kb-push-press', 'kb-clean-press', 'kb-thruster', 'kb-figure-8']),
  MET_SWING = new Set(['kb-swing', 'kb-swing-1arm', 'kb-american-swing', 'kb-snatch']), MET_BWHARD = new Set(['pullup', 'chinup', 'dips']);
const metOf = id => MET_SWING.has(id) ? 9.8 : MET_HEAVY.has(id) ? 5 : MET_CARDIO.has(id) ? 7.5 : MET_CORE.has(id) ? 2.8 : MET_BWHARD.has(id) ? 3.5 : (EXD && EXD[id] && EXD[id].eq === 'Bodyweight') ? 3 : 3.5;
const KG = (() => { const q = +WQ.get('kg'); if (q > 25 && q < 300) return q; try { const f = JSON.parse(localStorage.getItem('fc:fuel') || '{}'); if (f.kg > 25 && f.kg < 300) return +f.kg; } catch (e) {} return 0; })();
const SPEEDS = [['0.5×', 3.2], ['1×', 1.6], ['1.5×', 1.07]];
const spd = () => { try { const v = +localStorage.getItem('fc:speed'); return SPEEDS[v] ? v : 1; } catch (e) { return 1; } };
const pick = a => a[Math.floor(Math.random() * a.length)];
function wkTime() { const now = Date.now(), id = WK.list[WK.lastI].id; WK.tt[id] = (WK.tt[id] || 0) + now - WK.mark; WK.mark = now; WK.lastI = WK.i; }
const wkKcal = () => Object.entries(WK.tt).reduce((t, [id, ms]) => t + metOf(id) * (KG || 75) * ms / 3600000, 0);
function restDemo(id) {
  const d = EXD && EXD[id], box = $('#restDemo'); if (!box) return;
  if (!d || !window.FormFigure) { box.hidden = true; return; }
  box.hidden = false; const c = box.querySelector('canvas'); try { FormFigure.stop(c); } catch (e) {}
  FormFigure.animate(c, d, { slow: SPEEDS[spd()][1], labels: true });
  box.querySelectorAll('[data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp === spd()));
}
const BIGL = new Set(['squat', 'front-squat', 'deadlift', 'rdl', 'bench-press', 'ohp', 'leg-press', 'bent-row', 'pullup', 'chinup', 'hip-thrust', 'incline-press', 'db-bench', 'db-press', 'goblet-squat', 'split-squat', 'dips', 'lat-pulldown', 'cable-row']);
const wkCur = () => WK.list[WK.i];
// small demo of the exercise in a corner during the set (tap to make it bigger)
let pipId = null;
function showPip(id) {
  const box = $('#pip'); if (!box) return;
  const d = EXD && EXD[id]; if (!d || !window.FormFigure) { box.hidden = true; return; }
  box.hidden = false; if (pipId === id) return; pipId = id;
  const c = box.querySelector('canvas'); try { FormFigure.stop(c); } catch (e) {}
  box.querySelector('span').textContent = d.name;
  requestAnimationFrame(() => FormFigure.animate(c, d, { slow: 1.6, labels: false, big: true }));
}
function hidePip() { const box = $('#pip'); if (!box) return; box.hidden = true; try { FormFigure.stop(box.querySelector('canvas')); } catch (e) {} pipId = null; }
window.__pip = { showPip, hidePip };
function wkHud() {
  if (!WK) return; const c = wkCur(), ex = E.EX[c.id];
  let el = $('#wkInfo'); if (!el) { el = document.createElement('div'); el.id = 'wkInfo'; el.className = 'wkinfo'; $('.hud').append(el); }
  el.textContent = `${ex.name} · set ${WK.set} of ${c.sets} · ${ex.hold ? c.secs + ' s' : c.reps + ' reps'}`;
}
async function countdownGo() {
  const C = $('#count'); C.classList.add('on');
  for (const n of ['3', '2', '1']) { C.textContent = n; speak(n, 2); await new Promise(r => setTimeout(r, 900)); if (!running) return false; }
  C.textContent = 'Go'; speak(E.EX[opt.ex].hold ? 'Hold' : 'Go', 2); setTimeout(() => C.classList.remove('on'), 500);
  session = E.createSession(opt.ex); lastOut = null; $('#last').hidden = true; $('#repN').textContent = '0'; armed = true; wkHud(); showPip(opt.ex);
  return true;
}
function wkSetDone(manual) {
  if (!WK || !armed) return; armed = false;
  const c = wkCur(); WK.results.push({ id: c.id, set: WK.set, sum: session.summary() });
  let changed = false;
  if (WK.set < c.sets) WK.set++;
  else if (WK.i < WK.list.length - 1) { WK.i++; WK.set = 1; changed = true; }
  else { WK.endSay = 1; return wkFinish(); }
  const n = wkCur(), ex = E.EX[n.id], rest = changed ? 90 : (E.EX[c.id].hold ? 45 : BIGL.has(c.id) ? 90 : 60);
  if (changed) { opt.ex = n.id; wkTime(); }
  const sc = WK.results[WK.results.length - 1].sum.list.map(x => x.score), av = sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : 0;
  const praise = !sc.length ? pick(['Set done.', 'Good work.']) : av >= 85 ? pick(['Great set. Perfect form.', 'Textbook. Keep that up.', 'Strong set, really clean.', 'That\'s how it\'s done.']) : av >= 65 ? pick(['Good set. Small fixes next time.', 'Solid work. Keep tidying the form.', 'Nice effort. Stay focused on the cues.']) : pick(['Set done. Slow it down next set, form first.', 'Good effort. Lighter and cleaner next set.']);
  const half = WK.results.length === Math.ceil(WK.list.reduce((a, x) => a + x.sets, 0) / 2) ? ' Halfway through the workout.' : '';
  speak(manual ? `${praise} Rest.` : `Set complete. ${praise}${half} Rest ${rest} seconds.`, 2);
  WK.restEnd = Date.now() + rest * 1000;
  let ov = $('#restov'); if (!ov) { ov = document.createElement('div'); ov.id = 'restov'; ov.className = 'restov'; $('#live').append(ov); }
  ov.innerHTML = `<div><span>Rest</span><b id="restN">${rest}</b><p>Next: ${esc(ex.name)} · set ${WK.set} of ${n.sets} · ${ex.hold ? n.secs + ' s' : n.reps + ' reps'}</p>
    ${changed ? `<p class="setup">${esc(CAM[ex.cam || 'side'][0])}<br>${esc(CAM[ex.cam || 'side'][1])}</p>` : ''}
    <div id="restDemo" class="rdemo" hidden><canvas width="600" height="360"></canvas><div class="rsp">${SPEEDS.map((x, k) => `<button data-sp="${k}">${x[0]}</button>`).join('')}</div></div>
    <div class="rb"><button data-r="more">+15 s</button><button data-r="skip" class="hot">Start now</button></div></div>`;
  restDemo(n.id);
  ov.classList.add('on');
  clearInterval(WK.tick); let said = false;
  WK.tick = setInterval(() => {
    const left = Math.ceil((WK.restEnd - Date.now()) / 1000), b = $('#restN'); if (b) b.textContent = Math.max(0, left);
    if (left === Math.floor(rest / 2) && left > 20 && !WK.said.mid) { WK.said.mid = 1; speak(pick(['Breathe deep. You\'re doing great.', 'Shake it out. Big set coming.', 'Good work so far. Stay ready.', 'Drink some water if you need it.']), 1); }
    if (left === 10 && !said) { said = true; WK.said.mid = 0; speak(`Ten seconds. Next, ${ex.name}.`, 2); }
    if (left <= 0) wkResume();
  }, 250);
}
async function wkResume() { clearInterval(WK.tick); try { FormFigure.stop($('#restDemo canvas')); } catch (e) {} const ov = $('#restov'); if (ov) ov.classList.remove('on'); if (running) await countdownGo(); }
document.addEventListener('click', e => { const sp = e.target.closest('#restov [data-sp]'); if (sp) { try { localStorage.setItem('fc:speed', sp.dataset.sp); } catch (er) {} restDemo(wkCur().id); return; } const b = e.target.closest('#restov [data-r]'); if (!b || !WK) return; if (b.dataset.r === 'more') WK.restEnd += 15000; else wkResume(); });
async function wkFinish() {
  clearInterval(WK.tick); armed = false; running = false; cancelAnimationFrame(raf);
  if (rec) { const r = rec; rec = null; const done = new Promise(ok => r.onstop = ok); r.stop(); await done; if (recURL) URL.revokeObjectURL(recURL); recURL = URL.createObjectURL(new Blob(recParts, { type: r.mime.split(';')[0] })); recExt = r.mime.includes('mp4') ? 'mp4' : 'webm'; }
  const ov = $('#restov'); if (ov) ov.classList.remove('on');
  exitLive();
  // mark the day completed in MuscleSire (same website, same phone)
  const today = new Date(), ymdL = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  wkTime(); try { FormFigure.stop($('#restDemo canvas')); } catch (e) {}
  const sets = WK.results.length, finished = sets > 0, kcal = Math.round(wkKcal());
  if (finished) { try { const lg = JSON.parse(localStorage.getItem('fc:log') || '{"done":[]}'), dk = WK.date && WK.date <= ymdL ? WK.date : ymdL; lg.kc = lg.kc && typeof lg.kc === 'object' ? lg.kc : {}; lg.kc[dk] = Math.round((lg.kc[dk] || 0) + kcal); localStorage.setItem('fc:log', JSON.stringify(lg)); } catch (e) {} }
  if (finished) { try {   // save every set to the workout history MuscleSire shows (same site storage)
    const ex = []; for (const r of WK.results) { let g = ex.find(x => x.id === r.id); if (!g) ex.push(g = { id: r.id, sets: [] }); const sc = r.sum.list.map(x => x.score), a = sc.length ? Math.round(sc.reduce((p, q) => p + q, 0) / sc.length) : null;
      g.sets.push(E.EX[r.id].hold ? { h: Math.round(r.sum.hold ? r.sum.hold.good : 0), s: a } : { r: r.sum.reps, s: a }); }
    const hs = JSON.parse(localStorage.getItem('fc:hist') || '{"list":[]}'), list = Array.isArray(hs.list) ? hs.list : [];
    list.push({ t: Date.now(), d: WK.date && WK.date <= ymdL ? WK.date : ymdL, day: WK.day || '', src: 'live', mins: Math.max(1, Math.round((Date.now() - WK.t0) / 60000)), kc: kcal, ex });
    localStorage.setItem('fc:hist', JSON.stringify({ list: list.slice(-150) }));
  } catch (e) {} }
  if (finished && WK.date && WK.date <= ymdL) { try { const lg = JSON.parse(localStorage.getItem('fc:log') || '{"done":[]}'); lg.done = Array.isArray(lg.done) ? lg.done : []; if (!lg.done.includes(WK.date)) lg.done.push(WK.date); localStorage.setItem('fc:log', JSON.stringify(lg)); } catch (e) {} }
  const byEx = []; for (const r of WK.results) { let g = byEx.find(x => x.id === r.id); if (!g) byEx.push(g = { id: r.id, sets: 0, reps: 0, scores: [], faults: {} }); g.sets++; g.reps += r.sum.reps; for (const x of r.sum.list) g.scores.push(x.score); for (const f of r.sum.faults) g.faults[f.title] = (g.faults[f.title] || 0) + f.n; if (r.sum.hold) g.hold = (g.hold || 0) + r.sum.hold.good; }
  const all = byEx.flatMap(g => g.scores), avg = all.length ? Math.round(all.reduce((a, b) => a + b, 0) / all.length) : 0, mins = Math.max(1, Math.round((Date.now() - WK.t0) / 60000));
  $('#sumIn').innerHTML = `<div class="top"><div class="logo"><img src="icons/icon.svg" alt="" width="30" height="30">MuscleSire</div><span class="live-dot">Workout done</span></div>
    <div class="score">${ring(avg)}<div><h1>${finished ? 'Workout complete' : 'Workout ended'}</h1><p class="note" style="margin:4px 0 0">${sets} set${sets === 1 ? '' : 's'} · ${mins} min · average form score</p></div></div>
    <div class="kcal"><b>🔥 ≈ ${kcal} kcal</b><span>Estimate for ${KG ? KG + ' kg' : '75 kg (set your weight in MuscleSire’s Goal tab)'} from each exercise and its time, using 2024 Compendium MET values.${finished ? ' Saved to your week in MuscleSire.' : ''}</span></div>
    ${byEx.map(g => { const ex = E.EX[g.id], a = g.scores.length ? Math.round(g.scores.reduce((x, y) => x + y, 0) / g.scores.length) : null, top = Object.entries(g.faults).sort((x, y) => y[1] - x[1])[0];
      return `<div class="fault" style="border-color:${a == null ? '#98A1AD' : a >= 85 ? ST.green : a >= 65 ? ST.amber : ST.red}"><h3>${esc(ex.name)} <span style="color:var(--mute);font-weight:500">· ${g.sets} set${g.sets === 1 ? '' : 's'}${ex.hold ? ` · ${Math.round(g.hold || 0)} s good form` : ` · ${g.reps} reps`}${a != null ? ` · ${a}/100` : ''}</span></h3><p>${top ? `Most common: ${esc(top[0])} (${top[1]}×)` : 'Clean, no faults flagged.'}</p></div>`; }).join('')}
    ${finished ? `<p class="note">${WK.date ? 'Marked as completed in your MuscleSire plan. ' : ''}Every set is saved to your workout history.</p>` : ''}
    <div class="btns"><a class="btn hot" href="../">Back to MuscleSire</a>${recURL ? `<a class="btn" href="${recURL}" download="musclesire-workout.${recExt}">Download marked-up video</a>` : ''}</div>`;
  $('#sum').classList.add('on'); $('#home').hidden = true;
  if (WK.endSay) { WK.endSay = 0; const say = `Workout complete. About ${kcal} calories burned. ${pick(['Proud of that effort.', 'Great work today.', 'Every session counts. Well done.'])}`; setTimeout(() => { const v = opt.voice; speak(say, 2); }, 250); }
}

function renderHome() {
  const ids = (CATS.find(c => c[0] === cat) || CATS[0])[1];
  $('#exList').innerHTML = `<div class="cats">${CATS.map(([c, l]) => `<button class="cat" data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(c)} <small>${l.length}</small></button>`).join('')}</div>
    <div class="chips">${ids.map(id => `<button class="chip" data-ex="${id}" aria-pressed="${id === opt.ex}">${esc(E.EX[id].name)}</button>`).join('')}</div>`;
  $('#camSteps').innerHTML = CAM[camKind(opt.ex)].map(t => `<li>${esc(t)}</li>`).join('');
  $('#optVoice').setAttribute('aria-checked', opt.voice); $('#optRec').setAttribute('aria-checked', opt.rec);
  document.querySelectorAll('#optCam button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === opt.facing));
  document.querySelectorAll('#optAcc button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === opt.acc));
  $('#start').textContent = `Start live coaching: ${E.EX[opt.ex].name.toLowerCase()}`;
  if (WK) {
    opt.ex = WK.list[WK.i0].id;
    $('.hero h1').textContent = 'Live workout'; $('.hero p').textContent = 'I\'ll count every rep, call out fixes, time your rests and move you through the whole plan. The camera stays on between sets.';
    $('#exList').closest('.card').querySelector('h2').textContent = `1. Your workout${WK.day ? ' · ' + WK.day[0].toUpperCase() + WK.day.slice(1) : ''}`;
    $('#exList').innerHTML = `<ol class="wklist">${WK.list.map((x, k) => `<li${k < WK.i0 ? ' class="past"' : ''}><b>${esc(E.EX[x.id].name)}</b><span>${k === WK.i0 && WK.s0 > 1 ? `from set ${WK.s0} · ` : ''}${x.sets} × ${E.EX[x.id].hold ? x.secs + ' s' : x.reps + ' reps'}</span></li>`).join('')}</ol><p class="note">Change the plan in MuscleSire. Move the phone between exercises when the rest screen tells you how.</p>`;
    $('#camSteps').innerHTML = CAM[camKind(opt.ex)].map(t => `<li>${esc(t)}</li>`).join('');
    $('#start').textContent = WK.i0 || WK.s0 > 1 ? `Carry on live: ${E.EX[opt.ex].name.toLowerCase()}, set ${WK.s0}` : `Start live workout: ${WK.list.length} exercises`;
  }
}
$('#exList').addEventListener('click', e => { const c = e.target.closest('[data-cat]'); if (c) { cat = c.dataset.cat; renderHome(); return; } const b = e.target.closest('[data-ex]'); if (!b) return; opt.ex = b.dataset.ex; store.set('ex', opt.ex); renderHome(); });
$('#optVoice').addEventListener('click', () => { opt.voice = !opt.voice; store.set('voice', opt.voice); renderHome(); });
$('#optRec').addEventListener('click', () => { opt.rec = !opt.rec; store.set('rec', opt.rec); renderHome(); });
$('#optCam').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; opt.facing = b.dataset.v; store.set('facing', opt.facing); renderHome(); });
$('#optAcc').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; opt.acc = b.dataset.v; store.set('acc', opt.acc); renderHome(); });

// ---- voice
let voiceObj = null;
function pickVoice() { const vs = speechSynthesis.getVoices(); voiceObj = vs.find(v => /en-GB/i.test(v.lang) && /Google|Natural|Daniel|Serena/i.test(v.name)) || vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; }
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text, prio = 1) {
  if (!opt.voice || !('speechSynthesis' in window) || !text) return;
  if (prio >= 2) speechSynthesis.cancel(); else if (speechSynthesis.speaking) return;
  const u = new SpeechSynthesisUtterance(text); if (voiceObj) u.voice = voiceObj; u.lang = voiceObj ? voiceObj.lang : 'en-GB'; u.rate = 1.07; speechSynthesis.speak(u);
}

// ---- tracker
let tracker = null, trackerAcc = null;
async function loadTracker(acc) {
  if (window.__FAKE_TRACKER) return (tracker = window.__FAKE_TRACKER);
  if (tracker && trackerAcc === acc) return tracker;
  if (tracker) { try { tracker.close(); } catch (e) {} tracker = null; }
  const { FilesetResolver, PoseLandmarker } = await import(`${MP}/vision_bundle.mjs`);
  const files = await FilesetResolver.forVisionTasks(`${MP}/wasm`);
  const make = delegate => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODELS[acc], delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5 });
  try { tracker = await make('GPU'); } catch (e) { tracker = await make('CPU'); }
  trackerAcc = acc; return tracker;
}

// ---- camera
const video = $('#cam'), cv = $('#stage'), ctx = cv.getContext('2d');
let stream = null;
async function startCamera() {
  stopCamera();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('nocam'), { name: 'NoCamera' });
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: opt.facing }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false });
  video.srcObject = stream; await video.play();
  if (!video.videoWidth) await new Promise(r => video.onloadedmetadata = r);
}
function stopCamera() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; hidePip(); }

// ---- live loop
let recExt = 'webm', armed = false, session = null, running = false, raf = 0, lastVT = -1, cueTimer = 0, wake = null, rec = null, recParts = [], recURL = null, startedAt = 0, lastOut = null, flash = null;
const MUSCLE_SEGS = { quads: [['hip', 'knee', 1]], hams: [['hip', 'knee', -1]], glutes: [['hip', 'hip', 0]], adductors: [['hip', 'knee', 0]], calves: [['knee', 'ankle', -1]], chest: [['shoulder', 'shoulder', 1]], triceps: [['shoulder', 'elbow', -1]], biceps: [['shoulder', 'elbow', 1]], delts: [['shoulder', 'shoulder', 0]], forearms: [['elbow', 'wrist', 0]], abs: [['hip', 'shoulder', 1]], obliques: [['hip', 'shoulder', 0]], lowerback: [['hip', 'shoulder', -1]], upperback: [['shoulder', 'shoulder', -1]], lats: [['hip', 'shoulder', -1]], traps: [['shoulder', 'ear', 0]], calves: [['knee', 'ankle', -1]], hipflexors: [['hip', 'shoulder', 1]], serratus: [['shoulder', 'hip', 1]] };

function sizeCanvas() { const d = Math.min(2, devicePixelRatio || 1); const w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
function coverMap() { const vw = video.videoWidth, vh = video.videoHeight, s = Math.max(cv.width / vw, cv.height / vh); return { vw, vh, s, dx: (cv.width - vw * s) / 2, dy: (cv.height - vh * s) / 2 }; }

function frame() {
  if (!running) return;
  raf = requestAnimationFrame(frame);
  if (video.readyState < 2) return;
  sizeCanvas();
  const M = coverMap(), mirror = opt.facing === 'user';
  ctx.save(); if (mirror) { ctx.translate(cv.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(video, M.dx, M.dy, M.vw * M.s, M.vh * M.s); ctx.restore();
  if (video.currentTime !== lastVT && session) {
    lastVT = video.currentTime;
    const now = performance.now();
    let res = null; try { res = tracker.detectForVideo(video, now); } catch (e) { res = null; }
    const raw = res && res.landmarks && res.landmarks[0];
    const asp = M.vw / M.vh;
    const lm = raw ? raw.map(p => ({ x: (mirror ? 1 - p.x : p.x) * asp, y: p.y, visibility: p.visibility ?? 1 })) : null;
    lastOut = session.update(lm, now / 1000);
    if (armed) handle(lastOut);
  }
  if (lastOut) overlay(lastOut, M);
  if (rec) { if (recCv.width !== cv.width) { recCv.width = cv.width; recCv.height = cv.height; } rctx.drawImage(cv, 0, 0); recHud(rctx); }
}

function toScreen(p, M) { const asp = M.vw / M.vh; return [M.dx + (p[0] / asp) * M.vw * M.s, M.dy + p[1] * M.vh * M.s]; }

function overlay(o, M) {
  const u = Math.min(cv.width, cv.height) / 120;
  if (!o.P || o.status !== 'ok') { if (o.status) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, cv.width, cv.height); } return; }
  const S = {}; for (const k in o.P) S[k] = toScreen(o.P[k], M);
  const line = (a, b, w, col, dash) => { if (!a || !b) return; ctx.setLineDash(dash || []); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.setLineDash([]); };
  const ex = session.ex, ph = o.phase || 0;
  // guides: what "correct" looks like
  if (ex.kind === 'squat' && S.knee && S.hip) {
    const ok = S.hip[1] >= S.knee[1] - u * 1.5, y = S.knee[1], x0 = Math.min(S.knee[0], S.hip[0]) - u * 14, x1 = Math.max(S.knee[0], S.hip[0]) + u * 6;
    line([x0, y], [x1, y], u * .7, ok ? 'rgba(34,197,94,.95)' : 'rgba(255,255,255,.6)', [u * 2, u * 1.5]);
    label(ok ? 'Depth ✓' : 'Hips to here', [x0, y - u * 3], ok ? '#22C55E' : '#fff', u);
  }
  if ((ex.kind === 'pushup' || ex.kind === 'plank') && S.ankle && S.shoulder) { const good = (o.m.line ?? 180) >= 165; line(S.ankle, S.shoulder, u * .7, good ? 'rgba(34,197,94,.95)' : 'rgba(239,68,68,.95)', [u * 2, u * 1.5]); }
  if (ex.kind === 'lunge' && o.m.front) { const k = toScreen(o.m.front.k, M); line([k[0] - u * 10, k[1]], [k[0] + u * 10, k[1]], u * .6, 'rgba(255,255,255,.55)', [u * 2, u * 1.5]); }
  // muscles glowing with effort
  ctx.save(); ctx.shadowColor = '#FF5A1F'; ctx.shadowBlur = u * 3;
  for (const [list, w] of [[ex.muscles, 1], [ex.help, .45]]) for (const m of list) for (const [a, b] of (MUSCLE_SEGS[m] || [])) {
    const A = S[a], B = a === b ? (a === 'hip' ? S.knee : S.elbow) : S[b]; if (!A || !B) continue;
    const t = a === b ? .3 : 1, end = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    line(A, end, u * (a === b ? 4 : 3.2), `rgba(255,90,31,${(.18 + .6 * ph) * w})`);
  }
  ctx.restore();
  // skeleton: far side dim, near side bright
  const SEG = [['shoulder', 'elbow'], ['elbow', 'wrist'], ['shoulder', 'hip'], ['hip', 'knee'], ['knee', 'ankle'], ['ankle', 'heel'], ['heel', 'toe'], ['ankle', 'toe'], ['ear', 'shoulder']];
  for (const [a, b] of [['far_hip', 'far_knee'], ['far_knee', 'far_ankle'], ['far_shoulder', 'far_elbow'], ['far_elbow', 'far_wrist'], ['far_shoulder', 'far_hip'], ['hip', 'far_hip'], ['shoulder', 'far_shoulder']]) line(S[a], S[b], u * .9, 'rgba(255,255,255,.35)');
  for (const [a, b] of SEG) { line(S[a], S[b], u * 1.6, 'rgba(0,0,0,.5)'); line(S[a], S[b], u * 1.05, '#fff'); }
  const hot = flash && performance.now() < flash.until ? flash : null;
  for (const k of ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle']) if (S[k]) { ctx.fillStyle = hot && hot.joint === k ? (hot.st === 'red' ? '#EF4444' : '#F59E0B') : '#fff'; ctx.beginPath(); ctx.arc(...S[k], u * (hot && hot.joint === k ? 2.2 : 1.2), 0, 7); ctx.fill(); }
  // the angle that drives the rep
  const J = { knee: 'knee', elbow: 'elbow', hip: 'hip', frontKnee: null, shAbd: 'shoulder', heelRise: 'ankle', trunkCurl: 'hip', line: 'hip', kneeEither: 'knee', hipEither: 'hip' }[ex.angle];
  if (o.angle != null) { const at = J ? S[J] : o.m.front ? toScreen(o.m.front.k, M) : null; if (at) label(ex.angle === 'heelRise' || ex.angle === 'trunkCurl' ? `${Math.round(o.phase * 100)}%` : `${Math.round(o.angle)}°`, [at[0] + u * 3, at[1]], '#fff', u); }
}
function label(txt, p, col, u) {
  ctx.font = `700 ${Math.round(u * 4.2)}px Inter,sans-serif`; const w = ctx.measureText(txt).width + u * 3, h = u * 6.2;
  let x = p[0], y = p[1] - h / 2; if (x + w > cv.width - u * 18) x = p[0] - w - u * 6; x = Math.max(u, x);
  ctx.fillStyle = 'rgba(12,14,17,.82)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.fillStyle = col; ctx.fillText(txt, x + u * 1.5, y + h * .7);
}
const recCv = document.createElement('canvas'), rctx = recCv.getContext('2d');
function recHud(ctx) {
  const u = Math.min(cv.width, cv.height) / 120, n = session.ex.hold ? Math.floor(lastOut?.hold?.good || 0) : session.reps.length;
  ctx.fillStyle = 'rgba(12,14,17,.72)'; ctx.beginPath(); ctx.roundRect(u * 3, u * 3, u * 22, u * 16, u * 3); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(u * 11)}px "Barlow Condensed",sans-serif`; ctx.fillText(String(n), u * 6, u * 15.5);
  const c = $('#cue'); if (c.classList.contains('on')) { const t = c.textContent; ctx.font = `700 ${Math.round(u * 6)}px "Barlow Condensed",sans-serif`; const w = ctx.measureText(t).width + u * 6; ctx.fillStyle = 'rgba(12,14,17,.85)'; ctx.beginPath(); ctx.roundRect((cv.width - w) / 2, cv.height - u * 30, w, u * 10, u * 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, (cv.width - w) / 2 + u * 3, cv.height - u * 22.5); }
}

const ST = { green: '#22C55E', amber: '#F59E0B', red: '#EF4444' };
function showCue(text, st = 'amber', ms = 1700) { const c = $('#cue'); c.className = 'cue on ' + st; c.querySelector('span').textContent = text; clearTimeout(cueTimer); cueTimer = setTimeout(() => c.className = 'cue', ms); }
function handle(o) {
  const st = $('#status');
  if (o.status === 'lost') st.innerHTML = '<i style="background:#EF4444"></i>Step into view';
  else if (o.status === 'partial') st.innerHTML = '<i style="background:#F59E0B"></i>Step back: I need to see all of you';
  else st.innerHTML = `<i></i>Tracking${o.state === 'active' ? ' · rep in progress' : ''}`;
  if (session.ex.hold) { $('#repN').textContent = Math.floor(o.hold ? o.hold.good : 0); $('#repLabel').textContent = 'seconds in good form'; }
  else { $('#repN').textContent = session.reps.length; $('#repLabel').textContent = session.reps.length === 1 ? 'rep' : 'reps'; }
  $('#meter i').style.height = `${Math.round((o.phase || 0) * 100)}%`;
  if (o.live) { showCue(o.live.text, o.live.st); const j = { 'Hips up': 'hip', 'Hips down': 'hip', 'Chest up': 'shoulder', 'Elbows in': 'elbow', 'No swinging': 'hip', 'Stay tall': 'hip', 'Push hips back': 'knee', 'Go lower': 'knee' }[o.live.text]; if (j) flash = { joint: j, st: o.live.st, until: performance.now() + 1200 }; }
  if (o.repDone) {
    const r = o.repDone, worst = r.faults.find(f => f.st === 'red') || r.faults.find(f => f.st === 'amber');
    const L = $('#last'); L.hidden = false; L.querySelector('i').style.background = ST[r.st]; L.querySelector('span').textContent = `Rep ${r.n}: ${worst ? worst.title : 'good'}`;
    showCue(worst ? worst.cue : `Rep ${r.n} ✓`, worst ? r.st : 'green', 1400);
    if (navigator.vibrate) try { navigator.vibrate(r.st === 'green' ? 30 : [40, 60, 40]); } catch (e) {}
  }
  if (WK && armed && o.repDone && !session.ex.hold) {
    const c = wkCur(), left = c.reps - session.reps.length, ok = o.repDone.score == null || o.repDone.score >= 65;
    const add = left === 1 ? pick(['Last one, make it count!', 'One more!']) : left === 2 ? 'Two more.' : left === 3 && c.reps >= 6 ? pick(['Three more, keep going.', 'Three left. Stay strong.']) : (session.reps.length === Math.ceil(c.reps / 2) && c.reps >= 8 && ok) ? pick(['Halfway. Looking good.', 'Halfway there.']) : '';
    if (add && left > 0) { o.say = o.say ? `${o.say}. ${add}` : add; o.prio = Math.max(o.prio || 1, 2); }
  }
  if (o.say) speak(o.say, o.prio);
  if (WK && armed) {
    const c = wkCur();
    if (!session.ex.hold) { $('#repLabel').textContent = `of ${c.reps} reps · set ${WK.set}/${c.sets}`; if (session.reps.length >= c.reps) wkSetDone(false); }
    else { $('#repLabel').textContent = `of ${c.secs} s · set ${WK.set}/${c.sets}`; const g = o.hold ? o.hold.good : 0, k = `${WK.i}.${WK.set}`;
      if (g >= c.secs / 2 && c.secs >= 20 && WK.said.h !== k + 'h') { WK.said.h = k + 'h'; speak(pick(['Halfway. Hold strong.', 'Halfway there. Keep breathing.']), 1); }
      if (g >= c.secs - 5 && c.secs >= 15 && WK.said.f !== k) { WK.said.f = k; speak('Five more seconds. Push!', 2); }
      if (g >= c.secs) wkSetDone(false); }
  }
}

async function startSet() {
  speak('Get ready', 2);   // unlocks speech on iPhone (must come from the tap)
  $('#home').hidden = true; $('#sum').classList.remove('on'); $('#live').classList.add('on');
  const load = $('#load'); load.classList.add('on'); $('#loadBack').hidden = true; $('#loadBar').hidden = false;
  $('#loadH').textContent = 'Getting ready'; $('#loadP').textContent = 'Starting your camera…';
  try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch (e) {}
  try { await startCamera(); }
  catch (e) { return loadFail(e.name === 'NotAllowedError' ? 'Camera blocked' : 'Camera not available', e.name === 'NotAllowedError' ? "Allow the camera for this site: tap the icon left of the web address, then Permissions (or Site settings), then Camera, Allow. Then tap Start again." : !window.isSecureContext ? 'The camera only works on the https:// address of this page.' : 'No camera was found, or another app is using it. Close other camera apps and try again.'); }
  $('#loadP').textContent = 'Loading the body tracker (first time about 6 MB)…';
  try { await loadTracker(opt.acc); }
  catch (e) { stopCamera(); return loadFail("Couldn't load the body tracker", 'Check your internet connection and try again. If it keeps failing, try Chrome.'); }
  load.classList.remove('on');
  session = E.createSession(opt.ex); lastOut = null; $('#last').hidden = true; $('#repN').textContent = '0'; showPip(opt.ex);
  armed = false; running = true; raf = requestAnimationFrame(frame);
  const C = $('#count'); C.classList.add('on');
  for (const n of ['3', '2', '1']) { C.textContent = n; speak(n, 2); await new Promise(r => setTimeout(r, 900)); if (!running) return; }
  C.textContent = 'Go'; speak(session.ex.hold ? 'Hold' : 'Go', 2); setTimeout(() => C.classList.remove('on'), 500);
  session = E.createSession(opt.ex); startedAt = performance.now(); armed = true;
  if (opt.rec && window.MediaRecorder && cv.captureStream) {
    const mime = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    if (mime) { recParts = []; recCv.width = cv.width; recCv.height = cv.height; rec = new MediaRecorder(recCv.captureStream(30), { mimeType: mime, videoBitsPerSecond: 3500000 }); rec.ondataavailable = ev => ev.data.size && recParts.push(ev.data); rec.mime = mime; rec.start(1000); }
  }
}
function loadFail(h, p) { $('#loadH').textContent = h; $('#loadP').textContent = p; $('#loadBar').hidden = true; $('#loadBack').hidden = false; }
$('#loadBack').addEventListener('click', () => { exitLive(); renderHome(); });

async function endSet() {
  armed = false; running = false; cancelAnimationFrame(raf);
  let recDone = null;
  if (rec) { const r = rec; rec = null; recDone = new Promise(ok => r.onstop = ok); r.stop(); await recDone; if (recURL) URL.revokeObjectURL(recURL); recURL = URL.createObjectURL(new Blob(recParts, { type: r.mime.split(';')[0] })); recExt = r.mime.includes('mp4') ? 'mp4' : 'webm'; }
  const sum = session ? session.summary() : null, ex = session ? session.ex : E.EX[opt.ex], secs = Math.round((performance.now() - startedAt) / 1000);
  exitLive();
  showSummary(sum, ex, secs);
}
function exitLive() { running = false; cancelAnimationFrame(raf); stopCamera(); $('#live').classList.remove('on'); $('#home').hidden = false; try { wake && wake.release(); } catch (e) {} wake = null; if ('speechSynthesis' in window) speechSynthesis.cancel(); }
$('#stop').addEventListener('click', () => WK ? wkFinish() : endSet());
$('#start').addEventListener('click', async () => { if (WK) { WK.i = WK.i0; WK.set = WK.s0; WK.results = []; WK.t0 = WK.mark = Date.now(); WK.lastI = WK.i0; WK.tt = {}; WK.said = {}; opt.ex = WK.list[WK.i0].id; await startSet(); wkHud(); addSetBtn(); } else startSet(); });
function addSetBtn() { if (!WK || $('#setDone')) return; const b = document.createElement('button'); b.id = 'setDone'; b.className = 'stop'; b.innerHTML = '✓ Set done'; b.style.background = 'var(--hot)'; b.style.color = '#fff'; b.addEventListener('click', () => wkSetDone(true)); $('.bottom').prepend(b); $('#stop').lastChild.textContent = 'End workout'; }
$('#tbVoice').addEventListener('click', e => { opt.voice = !opt.voice; store.set('voice', opt.voice); e.currentTarget.setAttribute('aria-pressed', opt.voice); if (!opt.voice) speechSynthesis.cancel(); });
$('#tbFlip').addEventListener('click', async () => { opt.facing = opt.facing === 'user' ? 'environment' : 'user'; store.set('facing', opt.facing); try { await startCamera(); } catch (e) { showCue('Could not switch camera', 'red'); } });

function ring(score) {
  const c = score >= 85 ? ST.green : score >= 65 ? ST.amber : ST.red, r = 40, L = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 96 96"><circle cx="48" cy="48" r="${r}" fill="none" stroke="currentColor" opacity=".12" stroke-width="9"/><circle cx="48" cy="48" r="${r}" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${L * score / 100} ${L}" transform="rotate(-90 48 48)"/><text x="48" y="57" text-anchor="middle" font-family="Barlow Condensed" font-weight="700" font-size="30" fill="currentColor">${score}</text></svg>`;
}
function showSummary(s, ex, secs) {
  const S = $('#sumIn'), mm = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  let body;
  if (!s || (!s.reps && !(s.hold && s.hold.total > 1))) body = `<h1>No reps counted</h1><p class="note">I couldn't see a full rep. Check the camera setup: side-on, whole body in shot, good light. Then try again.</p>`;
  else if (s.hold) { const pct = Math.round(s.hold.good / Math.max(1, s.hold.total) * 100); body = `<div class="score">${ring(pct)}<div><h1>${Math.round(s.hold.good)} s</h1><p class="note">in good form, out of ${Math.round(s.hold.total)} s held</p></div></div>`; }
  else {
    const reds = s.list.filter(r => r.st === 'red').length, title = s.avg >= 85 && !reds ? 'Strong set' : s.avg >= 65 && reds <= s.reps / 3 ? 'Good set' : 'Needs work';
    body = `<div class="score">${ring(s.avg)}<div><h1>${title}</h1><p class="note" style="margin:4px 0 0">${esc(ex.name)} · average form score</p></div></div>
      <div class="stats"><div class="stat"><b>${s.reps}</b><span>reps counted</span></div><div class="stat"><b>${s.partials}</b><span>too shallow</span></div><div class="stat"><b>${mm}</b><span>set time</span></div></div>
      <h2>Every rep</h2><div class="replist" style="margin:8px 0 14px">${s.list.map(r => `<span class="rp" style="background:${ST[r.st]}" title="${esc(r.faults.join(', ') || 'Good rep')}">${r.n}</span>`).join('')}</div>
      ${s.faults.length ? `<h2>Fix next set</h2>${s.faults.slice(0, 4).map(f => `<div class="fault" style="border-color:${ST[f.st]}"><h3>${esc(f.title)} <span style="color:var(--mute);font-weight:500">· ${f.n} of ${s.reps} reps</span></h3><p>Cue: “${esc(f.cue)}”</p></div>`).join('')}` : '<div class="fault" style="border-color:#22C55E"><h3>Clean set</h3><p>Every rep met the standard. Add a little weight or a couple of reps next time.</p></div>'}`;
  }
  S.innerHTML = `<div class="top"><div class="logo"><img src="icons/icon.svg" alt="" width="30" height="30">MuscleSire</div><span class="live-dot">Set done</span></div>${body}
    <div class="btns"><button class="btn hot" id="again">Go again</button><button class="btn" id="change">Change exercise</button>
    ${recURL ? `<a class="btn" href="${recURL}" download="form-check-${esc(opt.ex)}.${recExt}">Download marked-up video</a>` : ''}
    <a class="btn" href="${FORM_CHECK_URL}">Open MuscleSire</a></div>
    <p class="note">For a detailed rep-by-rep review with the correct-way figure, film a set and use the Check tab in MuscleSire.</p>`;
  $('#sum').classList.add('on'); $('#home').hidden = true;
  $('#again').onclick = () => { $('#sum').classList.remove('on'); startSet(); };
  $('#change').onclick = () => { $('#sum').classList.remove('on'); $('#home').hidden = false; renderHome(); scrollTo(0, 0); };
  speak(s && s.reps ? `Set done. ${s.reps} reps.` : 'Set done', 2);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && running) endSet(); });
addEventListener('resize', sizeCanvas);
renderHome();
