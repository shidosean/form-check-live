// node test/engine.test.js : feeds synthetic movement through the engine and checks reps, faults and speech
const E = require('../live/js/engine.js');
const assert = (c, m) => { if (!c) { console.error('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const R = d => d * Math.PI / 180;
// side-view body, facing right, near side = left landmarks. ankle fixed. y down.
function body({ shin, thigh, trunk, ua = 0, fa = 0, ankle = [0.5, 0.95], heelUp = 0 }) {
  const L = 0.2, T = 0.24, U = 0.13, F = 0.12;
  const knee = [ankle[0] + L * Math.sin(R(shin)), ankle[1] - L * Math.cos(R(shin))];
  const hip = [knee[0] - T * Math.sin(R(thigh)), knee[1] - T * Math.cos(R(thigh))];
  const sh = [hip[0] + T * Math.sin(R(trunk)), hip[1] - T * Math.cos(R(trunk))];
  const el = [sh[0] + U * Math.sin(R(ua)), sh[1] + U * Math.cos(R(ua))];
  const wr = [el[0] + F * Math.sin(R(fa)), el[1] + F * Math.cos(R(fa))];
  const ear = [sh[0] + .05 * Math.sin(R(trunk)), sh[1] - .06];
  const heel = [ankle[0] - .03, ankle[1] + .02 - heelUp], toe = [ankle[0] + .07, ankle[1] + .025];
  return { ear, sh, el, wr, hip, knee, ankle, heel, toe };
}
function lms(b, farShift = 0.01) {
  const a = Array.from({ length: 33 }, () => ({ x: .5, y: .5, visibility: .2 }));
  const set = (i, p, v) => a[i] = { x: p[0], y: p[1], visibility: v };
  set(0, [b.ear[0] + .02, b.ear[1]], .9);
  const map = { ear: [7, 8], sh: [11, 12], el: [13, 14], wr: [15, 16], hip: [23, 24], knee: [25, 26], ankle: [27, 28], heel: [29, 30], toe: [31, 32] };
  for (const [k, [l, r]] of Object.entries(map)) { set(l, b[k], .95); set(r, [b[k][0] + farShift, b[k][1]], .6); }
  return a;
}
function run(exId, frames) { const s = E.createSession(exId); const said = []; let t = 0; for (const f of frames) { const o = s.update(f, t); if (o.say) said.push(o.say); t += 1 / 30; } return { s, said, sum: s.summary() }; }
// squat: 3 reps; rep 1 deep and upright, rep 2 shallow, rep 3 deep but chest drops
function squatReps(defs) {
  const F = [];
  for (const d of defs) for (let i = 0; i <= 60; i++) { const ph = (1 - Math.cos(2 * Math.PI * i / 60)) / 2; F.push(lms(body({ shin: 5 + d.shin * ph, thigh: 5 + d.thigh * ph, trunk: 5 + d.trunk * ph }))); }
  for (let i = 0; i < 15; i++) F.push(F[F.length - 1]);
  return F;
}
let r = run('squat', squatReps([{ shin: 30, thigh: 90, trunk: 40 }, { shin: 18, thigh: 45, trunk: 20 }, { shin: 30, thigh: 92, trunk: 70 }]));
assert(r.sum.reps === 3, `squat counts 3 reps (got ${r.sum.reps})`);
assert(r.sum.list[0].st === 'green', `squat rep 1 deep + upright is green (${r.sum.list[0].faults})`);
assert(r.sum.list[1].faults.includes('Half squat'), `squat rep 2 flagged half squat (${r.sum.list[1].faults})`);
assert(r.sum.list[2].faults.some(f => /Chest|Leaning/.test(f)), `squat rep 3 flagged chest dropping (${r.sum.list[2].faults})`);
assert(r.said.some(x => /^one\./.test(x)) && r.said.some(x => /^two\. Go deeper/.test(x)), `squat speaks rep numbers and cues: ${JSON.stringify(r.said)}`);
// push-up facing right: ankle left, shoulder right; sagging hips on rep 2
function pushReps(defs) {
  const F = [];
  for (const d of defs) for (let i = 0; i <= 50; i++) {
    const ph = (1 - Math.cos(2 * Math.PI * i / 50)) / 2, ankle = [.15, .80], wr = [.75, .82];
    const shY = .52 + (d.depth) * ph, sh = [.74, shY];
    const hip = [ankle[0] + (sh[0] - ankle[0]) * .6, ankle[1] + (shY - ankle[1]) * .6 + d.sag * ph];
    const knee = [(ankle[0] + hip[0]) / 2, (ankle[1] + hip[1]) / 2];
    const ua = .13, mid = [(sh[0] + wr[0]) / 2, (sh[1] + wr[1]) / 2], half = Math.hypot(wr[0] - sh[0], wr[1] - sh[1]) / 2, h = Math.sqrt(Math.max(0, ua * ua - half * half));
    const el = [mid[0] - h, mid[1]];
    const b = { ear: [sh[0] + .06, sh[1] - .02], sh, el, wr, hip, knee, ankle, heel: [ankle[0] - .01, ankle[1] - .03], toe: [ankle[0] + .01, ankle[1] + .03] };
    F.push(lms(b));
  }
  for (let i = 0; i < 15; i++) F.push(F[F.length - 1]);
  return F;
}
r = run('pushup', pushReps([{ depth: .2, sag: 0 }, { depth: .2, sag: .08 }, { depth: .07, sag: 0 }]));
assert(r.sum.partials === 1 && r.said.includes('All the way down'), `shallow push-up not counted, told to go down (partials ${r.sum.partials})`);
assert(r.sum.reps >= 2, `push-up counts reps (got ${r.sum.reps}: ${JSON.stringify(r.sum.list)})`);
assert(r.sum.list.some(x => x.faults.includes('Hips sagging')), `push-up catches sagging hips (${JSON.stringify(r.sum.list)})`);
assert(r.said.includes('Hips up'), `push-up says "Hips up" live: ${JSON.stringify(r.said)}`);
// curl: elbow pinned, rep 2 swings the body
function curlReps(defs) {
  const F = [];
  for (const d of defs) for (let i = 0; i <= 50; i++) { const ph = (1 - Math.cos(2 * Math.PI * i / 50)) / 2; F.push(lms(body({ shin: 2, thigh: 2, trunk: 2 - d.swing * ph, ua: d.drift * ph, fa: 150 * ph }))); }
  for (let i = 0; i < 15; i++) F.push(F[F.length - 1]);
  return F;
}
r = run('curl', curlReps([{ swing: 0, drift: 5 }, { swing: 18, drift: 35 }]));
assert(r.sum.reps === 2, `curl counts 2 reps (got ${r.sum.reps})`);
assert(r.sum.list[0].st === 'green', `clean curl is green (${r.sum.list[0].faults})`);
assert(r.sum.list[1].faults.length > 0, `swinging curl flagged (${r.sum.list[1].faults})`);
// hidden body: nothing counted, tells the person to step back
const hidden = lms(body({ shin: 5, thigh: 5, trunk: 5 })).map((p, i) => [25, 26, 27, 28].includes(i) ? { ...p, visibility: .1 } : p);
r = run('squat', Array(60).fill(hidden));
assert(r.sum.reps === 0 && r.said.some(x => /Step back/.test(x)), `hidden legs: no reps and asks to step back (${JSON.stringify(r.said)})`);
// jitter: noisy landmarks around standing must not create reps
const noisy = Array.from({ length: 150 }, () => lms(body({ shin: 5 + Math.random() * 6, thigh: 5 + Math.random() * 10, trunk: 5 })));
r = run('squat', noisy);
assert(r.sum.reps === 0, `jitter while standing creates no reps (got ${r.sum.reps})`);
// plank hold: counts good seconds, cues hips
const plank = []; for (let i = 0; i < 400; i++) { const b = { ear: [.8, .55], sh: [.74, .56], el: [.74, .8], wr: [.8, .8], hip: [.45, i > 300 ? .79 : .66], knee: [.3, .73], ankle: [.15, .8], heel: [.14, .77], toe: [.16, .83] }; plank.push(lms(b)); }
r = run('plank', plank);
assert(r.sum.hold.good > 9 && r.said.includes('10 seconds') && r.said.includes('Hips up'), `plank: ${r.sum.hold.good.toFixed(1)}s good, said ${JSON.stringify(r.said)}`);
// ---- library exercises on the generic engine
function armReps(defs, base) { const F = []; for (const d of defs) for (let i = 0; i <= 50; i++) { const ph = (1 - Math.cos(2 * Math.PI * i / 50)) / 2; F.push(lms(body(base(d, ph)))); } for (let i = 0; i < 15; i++) F.push(F[F.length - 1]); return F; }
// pull-up: arms overhead, elbow bends to ~55; rep 2 swings the body
r = run('pullup', armReps([{ sw: 0 }, { sw: 40 }], (d, ph) => ({ shin: 2, thigh: 2, trunk: 2 + d.sw * ph, ua: 180, fa: 180 - 125 * ph })));
assert(r.sum.reps === 2, `pull-up counts 2 reps (got ${r.sum.reps})`);
assert(r.sum.list[0].st === 'green' && r.sum.list[1].faults.includes('Swinging'), `pull-up: clean rep green, swinging rep flagged (${JSON.stringify(r.sum.list.map(x => x.faults))})`);
// lateral raise: shoulder angle 10 -> 90; rep 2 only reaches 60
r = run('lateral-raise', armReps([{ top: 90 }, { top: 72 }], (d, ph) => ({ shin: 2, thigh: 2, trunk: 2, ua: 10 + (d.top - 10) * ph, fa: 10 + (d.top - 10) * ph })));
assert(r.sum.reps === 2 && r.sum.list[0].st === 'green' && r.sum.list[1].faults.includes('Not reaching shoulder height'), `lateral raise: ${JSON.stringify(r.sum.list)}`);
// triceps pushdown: forearm from 110 deg to straight; rep 2 elbows swing forward
r = run('pushdown', armReps([{ dr: 0 }, { dr: 35 }], (d, ph) => ({ shin: 2, thigh: 2, trunk: 8, ua: d.dr * ph, fa: 110 - 108 * ph + d.dr * ph })));
assert(r.sum.reps === 2 && r.sum.list[1].faults.includes('Elbows moving'), `pushdown: ${JSON.stringify(r.sum.list)}`);
// every exercise has the fields the page needs
for (const [id, e] of Object.entries(E.EX)) { if (!(e.name && e.cam && e.needs && e.muscles && (e.hold || (e.active && e.rest)))) assert(false, `exercise ${id} complete`); }
assert(Object.keys(E.EX).length === 48, `48 exercises in the live coach (${Object.keys(E.EX).length})`);
