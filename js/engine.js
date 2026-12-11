/* Form Check Live: the coaching engine.
 * Pure logic, no DOM: smooths the tracked body points, picks the side facing the camera, counts reps,
 * measures each rep against coaching standards and decides what to say. Unit-tested in test/engine.test.js.
 * Landmark indices follow MediaPipe Pose (33 points). Coordinates must be aspect-correct (x scaled by width/height).
 */
(function (root) {
  'use strict';
  const IDX = {
    L: { ear: 7, shoulder: 11, elbow: 13, wrist: 15, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31 },
    R: { ear: 8, shoulder: 12, elbow: 14, wrist: 16, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32 },
  };
  const deg = r => r * 180 / Math.PI;
  const ang = (a, b, c) => {
    const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
    const d = (v1[0] * v2[0] + v1[1] * v2[1]) / ((Math.hypot(...v1) * Math.hypot(...v2)) || 1);
    return deg(Math.acos(Math.max(-1, Math.min(1, d))));
  };
  /** angle of the line lo->hi from vertical, 0 = straight up (image y points down) */
  const fromVert = (lo, hi) => Math.abs(deg(Math.atan2(hi[0] - lo[0], lo[1] - hi[1])));
  /** signed lean of lo->hi: + = toward facing direction f */
  const leanSigned = (lo, hi, f) => deg(Math.atan2((hi[0] - lo[0]) * f, lo[1] - hi[1]));
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  /* One Euro filter: smooth when still, responsive when moving (Casiez et al., 2012). */
  class OneEuro {
    constructor(minCutoff = 1.4, beta = 0.04, dCutoff = 1.0) { this.mc = minCutoff; this.b = beta; this.dc = dCutoff; this.x = null; this.dx = 0; this.t = null; }
    static alpha(cut, dt) { const tau = 1 / (2 * Math.PI * cut); return 1 / (1 + tau / dt); }
    filter(v, t) {
      if (this.x == null || this.t == null || t <= this.t) { this.x = v; this.t = t; return v; }
      const dt = Math.min(0.25, t - this.t); this.t = t;
      const dx = (v - this.x) / dt, ad = OneEuro.alpha(this.dc, dt); this.dx = ad * dx + (1 - ad) * this.dx;
      const a = OneEuro.alpha(this.mc + this.b * Math.abs(this.dx), dt); this.x = a * v + (1 - a) * this.x; return this.x;
    }
  }

  // ---- exercises: what drives a rep, when a rep starts and ends, and what is checked
  const EX = {
    squat: { name: 'Squat', restN: 158, kind: 'squat', angle: 'knee', active: a => a < 125, rest: a => a > 158, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['quads', 'glutes'], help: ['adductors', 'hams'] },
    'bw-squat': { restN: 158, name: 'Bodyweight squat', kind: 'squat', angle: 'knee', active: a => a < 125, rest: a => a > 158, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['quads', 'glutes'], help: ['adductors', 'hams'] },
    'goblet-squat': { restN: 158, name: 'Goblet squat', kind: 'squat', angle: 'knee', active: a => a < 125, rest: a => a > 158, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['quads', 'glutes'], help: ['adductors', 'upperback'] },
    pushup: { restN: 150, name: 'Push-up', kind: 'pushup', angle: 'elbow', active: a => a < 125, rest: a => a > 150, needs: ['shoulder', 'elbow', 'wrist', 'hip', 'ankle'], muscles: ['chest', 'triceps'], help: ['delts', 'abs'] },
    lunge: { restN: 155, name: 'Lunge', kind: 'lunge', angle: 'frontKnee', active: a => a < 130, rest: a => a > 155, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['quads', 'glutes'], help: ['hams', 'calves'] },
    curl: { name: 'Dumbbell curl', kind: 'curl', angle: 'elbow', active: a => a < 90, rest: a => a > 140, needs: ['shoulder', 'elbow', 'wrist', 'hip'], muscles: ['biceps'], help: ['forearms'] },
    ohp: { name: 'Overhead press', kind: 'press', angle: 'elbow', active: a => a > 145, rest: a => a < 100, needs: ['shoulder', 'elbow', 'wrist', 'hip'], muscles: ['delts', 'triceps'], help: ['upperback', 'abs'] },
    rdl: { restN: 163, name: 'Romanian deadlift', kind: 'hinge', angle: 'hip', active: a => a < 140, rest: a => a > 163, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['hams', 'glutes'], help: ['lowerback'] },
    deadlift: { restN: 163, name: 'Deadlift', kind: 'hinge', angle: 'hip', active: a => a < 140, rest: a => a > 163, needs: ['shoulder', 'hip', 'knee', 'ankle'], muscles: ['glutes', 'hams', 'lowerback'], help: ['quads', 'traps'], deadlift: true },
    plank: { name: 'Plank', kind: 'plank', angle: 'line', hold: true, needs: ['shoulder', 'hip', 'ankle'], muscles: ['abs'], help: ['obliques', 'glutes'] },
  };

  const PRAISE = ['Good', 'Nice', 'Solid', 'Good rep', 'Nice depth', 'Strong'];
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

  function createSession(exId, opts = {}) {
    const ex = EX[exId] || EX.squat;
    const filters = Array.from({ length: 33 }, () => [new OneEuro(), new OneEuro()]);
    const S = {
      ex, exId, side: null, sideVotes: 0, facing: 1, reps: [], state: 'rest', cur: null, lastSay: -99, lastSayText: '', hiddenSince: null,
      topAngle: null, baseHeelGap: null, hold: { good: 0, total: 0, lastT: null, nextCall: 10 }, liveSaid: {},
    };
    const say = (out, text, t, prio = 1, gap = 2.2) => {
      if (!text) return;
      if (prio < 2 && t - S.lastSay < gap) return;
      if (text === S.lastSayText && t - S.lastSay < 4) return;
      S.lastSay = t; S.lastSayText = text; out.say = text; out.prio = prio;
    };
    function pick(lm) {
      const vis = s => Object.values(IDX[s]).slice(1, 8).reduce((a, i) => a + (lm[i] ? lm[i].visibility ?? 1 : 0), 0);
      const vl = vis('L'), vr = vis('R'), best = vl >= vr ? 'L' : 'R';
      if (!S.side) S.side = best;
      else if (best !== S.side && Math.abs(vl - vr) > 0.9) { if (++S.sideVotes > 8) { S.side = best; S.sideVotes = 0; } }
      else S.sideVotes = 0;
      const near = IDX[S.side], far = IDX[S.side === 'L' ? 'R' : 'L'], P = {}, V = {};
      for (const k in near) { const p = lm[near[k]]; if (p) { P[k] = [p.x, p.y]; V[k] = p.visibility ?? 1; } }
      for (const k of ['knee', 'ankle', 'hip', 'heel', 'toe', 'shoulder', 'elbow', 'wrist']) { const p = lm[far[k]]; if (p) { P['far_' + k] = [p.x, p.y]; V['far_' + k] = p.visibility ?? 1; } }
      if (lm[0]) { P.nose = [lm[0].x, lm[0].y]; V.nose = lm[0].visibility ?? 1; }
      // facing: toes point the way the person faces; for push-ups/planks the head end does
      if (ex.kind === 'pushup' || ex.kind === 'plank') { if (P.shoulder && P.ankle) S.facing = P.shoulder[0] > P.ankle[0] ? 1 : -1; }
      else if (P.toe && P.heel && Math.abs(P.toe[0] - P.heel[0]) > 0.01) S.facing = P.toe[0] > P.heel[0] ? 1 : -1;
      return { P, V };
    }
    function metrics(P) {
      const m = {}, f = S.facing;
      if (P.hip && P.knee && P.ankle) m.knee = ang(P.hip, P.knee, P.ankle);
      if (P.shoulder && P.elbow && P.wrist) m.elbow = ang(P.shoulder, P.elbow, P.wrist);
      if (P.shoulder && P.hip && P.knee) m.hip = ang(P.shoulder, P.hip, P.knee);
      if (P.shoulder && P.hip && P.ankle) {
        m.line = ang(P.shoulder, P.hip, P.ankle);
        const t = (P.hip[0] - P.ankle[0]) / ((P.shoulder[0] - P.ankle[0]) || 1e-6), ly = P.ankle[1] + t * (P.shoulder[1] - P.ankle[1]);
        m.sag = P.hip[1] > ly ? 1 : -1;
      }
      if (P.hip && P.shoulder) { m.lean = fromVert(P.hip, P.shoulder); m.leanS = leanSigned(P.hip, P.shoulder, f); }
      if (P.ankle && P.knee) m.shin = fromVert(P.ankle, P.knee);
      if (P.shoulder && P.elbow) m.upperArm = fromVert(P.elbow, P.shoulder);
      if (P.ankle && P.knee && P.hip) m.legLen = dist(P.ankle, P.knee) + dist(P.knee, P.hip);
      if (ex.kind === 'lunge' && P.knee && P.ankle) {
        let front = { k: P.knee, a: P.ankle }, back = P.far_knee && P.far_ankle ? { k: P.far_knee, a: P.far_ankle } : null;
        if (back && (back.a[0] - front.a[0]) * f > 0) [front, back] = [back, front];
        if (P.hip) m.frontKnee = ang(P.hip, front.k, front.a);
        m.front = front; m.back = back;
        if (back && m.legLen) m.backKneeH = (front.a[1] - back.k[1]) / (m.legLen * 2.2);
      }
      if (P.heel && P.toe && m.legLen) m.heelGap = (P.toe[1] - P.heel[1]) / m.legLen;
      return m;
    }
    function evaluate(rep) {
      const F = [], m = rep.atMin, k = ex.kind;
      const add = (st, title, cue) => F.push({ st, title, cue });
      if (k === 'squat') {
        const below = rep.minPts.hip && rep.minPts.knee && rep.minPts.hip[1] >= rep.minPts.knee[1] - .03 * (m.legLen || .5);
        if (!below) add(rep.min <= 105 ? 'amber' : 'red', rep.min <= 105 ? 'Nearly deep enough' : 'Half squat', rep.min <= 105 ? 'A bit deeper' : 'Go deeper');
        if (rep.maxLeanGap > 25) add('red', 'Chest dropping', 'Chest up'); else if (rep.maxLeanGap > 15) add('amber', 'Leaning forward', 'Chest up');
        if (rep.heelLift) add('amber', 'Heels lifting', 'Heels down');
        if (rep.top != null && rep.top < 160) add('amber', 'Not standing tall', 'Stand all the way up');
      }
      if (k === 'pushup') {
        if (rep.min > 115) add('red', 'Half rep', 'All the way down'); else if (rep.min > 95) add('amber', 'Nearly deep enough', 'Chest lower');
        if (rep.minLine < 155) add('red', rep.lineSag > 0 ? 'Hips sagging' : 'Hips piked', rep.lineSag > 0 ? 'Hips up' : 'Hips down');
        else if (rep.minLine < 165) add('amber', rep.lineSag > 0 ? 'Hips dropping a little' : 'Hips a little high', 'Body straight');
        if (rep.top != null && rep.top < 150) add('amber', 'Not locking out', 'Push all the way up');
      }
      if (k === 'lunge') {
        if (rep.min < 75) add('amber', 'Front foot too close', 'Longer step');
        else if (rep.min > 125) add('red', 'Too shallow', 'Drop the back knee');
        else if (rep.min > 105) add('amber', 'Nearly there', 'A bit lower');
        if (rep.maxLean > 25) add('red', 'Leaning forward', 'Chest up'); else if (rep.maxLean > 15) add('amber', 'Leaning forward', 'Chest up');
      }
      if (k === 'curl') {
        if (rep.min > 60) add('amber', 'Short at the top', 'Curl higher');
        if (rep.maxArmDrift > 30) add('red', 'Elbows swinging forward', 'Elbows in'); else if (rep.maxArmDrift > 20) add('amber', 'Elbows drifting', 'Elbows in');
        if (rep.leanRange > 12) add('red', 'Body swinging', 'No swinging');
        if (rep.top != null && rep.top < 145) add('amber', 'Not straightening fully', 'Straighten your arms');
      }
      if (k === 'press') {
        if (rep.max < 160) add('amber', 'Not locking out', 'Lock out overhead');
        if (rep.minLeanS < -10) add('red', 'Leaning back', 'Squeeze glutes, stay tall');
      }
      if (k === 'hinge') {
        if (!ex.deadlift && rep.minKnee < 135) add('amber', 'Too much knee bend', 'Push hips back');
        if (rep.top != null && rep.top < 165) add('amber', 'Not finishing tall', 'Stand tall at the top');
        if (rep.minLeanS < -8) add('amber', 'Leaning back at the top', "Don't lean back");
      }
      const reds = F.filter(x => x.st === 'red').length, ambers = F.filter(x => x.st === 'amber').length;
      rep.score = Math.max(20, 100 - reds * 30 - ambers * 12);
      rep.st = reds ? 'red' : ambers ? 'amber' : 'green';
      rep.faults = F;
      return rep;
    }
    function update(lm, t) {
      const out = { t, say: null, prio: 0, repDone: null, live: null };
      if (!lm || lm.length < 33) {
        if (S.hiddenSince == null) S.hiddenSince = t;
        if (t - S.hiddenSince > 1.2) { out.status = 'lost'; say(out, 'Step into view', t, 1, 6); }
        return out;
      }
      const sm = lm.map((p, i) => ({ x: filters[i][0].filter(p.x, t), y: filters[i][1].filter(p.y, t), visibility: p.visibility }));
      const { P, V } = pick(sm);
      const missing = ex.needs.filter(k => !P[k] || (V[k] ?? 1) < 0.45);
      out.P = P; out.V = V; out.side = S.side; out.facing = S.facing;
      if (missing.length) {
        if (S.hiddenSince == null) S.hiddenSince = t;
        out.status = 'partial'; out.missing = missing;
        if (t - S.hiddenSince > 1.2) say(out, 'Step back so I can see all of you', t, 1, 6);
        return out;
      }
      S.hiddenSince = null; out.status = 'ok';
      const m = metrics(P); out.m = m;
      if (ex.hold) {
        const H = S.hold, good = m.line >= 165, dt = H.lastT == null ? 0 : Math.min(.25, t - H.lastT); H.lastT = t; H.total += dt; if (good) H.good += dt;
        out.hold = { good: H.good, total: H.total, ok: good }; out.phase = 1;
        if (m.line < 158 && H.total > 1.5) { out.live = { st: 'red', text: m.sag > 0 ? 'Hips up' : 'Hips down' }; say(out, out.live.text, t, 1, 3); }
        else if (H.good >= H.nextCall) { say(out, `${H.nextCall} seconds`, t, 2); H.nextCall += 10; }
        return out;
      }
      const a = m[ex.angle]; out.angle = a; if (a == null) return out;
      if (S.state === 'rest' && ex.restN) {
        if (a < ex.restN - 14) S.shallow = true;
        else if (S.shallow && a > ex.restN) { S.shallow = false; S.partials = (S.partials || 0) + 1; out.live = { st: 'amber', text: 'Go lower' }; say(out, ex.kind === 'pushup' ? 'All the way down' : 'Go lower, that one didn\'t count', t, 2); }
      }
      if (S.state === 'rest') {
        S.topAngle = S.topAngle == null ? a : (ex.kind === 'press' ? Math.min(S.topAngle, a) : Math.max(S.topAngle, a));
        if (ex.kind === 'squat' && m.heelGap != null) S.baseHeelGap = S.baseHeelGap == null ? m.heelGap : S.baseHeelGap * .95 + m.heelGap * .05;
        if (ex.active(a)) {
          S.state = 'active'; S.shallow = false; S.liveSaid = {};
          S.cur = { n: S.reps.length + 1, t0: t, min: a, max: a, top: S.topAngle, minPts: { ...P }, atMin: m, maxLeanGap: 0, maxLean: 0, minLine: 180, lineSag: 0, heelLift: false, maxArmDrift: 0, leanLo: m.leanS ?? 0, leanHi: m.leanS ?? 0, minLeanS: m.leanS ?? 0, minKnee: m.knee ?? 180 };
        }
      }
      if (S.state === 'active') {
        const c = S.cur;
        if (a < c.min) { c.min = a; c.minPts = { ...P }; c.atMin = m; }
        if (a > c.max) c.max = a;
        if (m.lean != null && m.shin != null) c.maxLeanGap = Math.max(c.maxLeanGap, m.lean - m.shin);
        if (m.lean != null) c.maxLean = Math.max(c.maxLean, m.lean);
        if (m.line != null && m.line < c.minLine) { c.minLine = m.line; c.lineSag = m.sag; }
        if (m.upperArm != null) c.maxArmDrift = Math.max(c.maxArmDrift, m.upperArm);
        if (m.leanS != null) { c.leanLo = Math.min(c.leanLo, m.leanS); c.leanHi = Math.max(c.leanHi, m.leanS); c.minLeanS = Math.min(c.minLeanS, m.leanS); }
        if (m.knee != null) c.minKnee = Math.min(c.minKnee, m.knee);
        if (ex.kind === 'squat' && S.baseHeelGap != null && m.heelGap != null && m.heelGap - S.baseHeelGap > .05) c.heelLift = true;
        // live warnings, once per rep, said at the moment they happen
        const warn = (key, st, text) => { if (S.liveSaid[key]) return; S.liveSaid[key] = 1; out.live = { st, text }; say(out, text, t, 2); };
        if (ex.kind === 'pushup' && m.line < 152) warn('line', 'red', m.sag > 0 ? 'Hips up' : 'Hips down');
        if (ex.kind === 'squat' && m.lean - m.shin > 28) warn('lean', 'red', 'Chest up');
        if (ex.kind === 'lunge' && m.lean > 24) warn('lean', 'red', 'Chest up');
        if (ex.kind === 'curl' && m.upperArm > 32) warn('drift', 'red', 'Elbows in');
        if (ex.kind === 'curl' && c.leanHi - c.leanLo > 14) warn('swing', 'red', 'No swinging');
        if (ex.kind === 'press' && m.leanS < -12) warn('lean', 'red', 'Stay tall');
        if (ex.kind === 'hinge' && !ex.deadlift && m.knee < 130) warn('knee', 'amber', 'Push hips back');
        if (ex.rest(a)) {
          S.state = 'rest'; S.topAngle = a;
          if (t - c.t0 < 0.35) { S.cur = null; return out; }   // a flicker, not a rep
          c.t1 = t; c.max = Math.max(c.max, a);
          const rep = evaluate(c); S.reps.push(rep); S.cur = null; out.repDone = rep;
          const worst = rep.faults.find(x => x.st === 'red') || rep.faults.find(x => x.st === 'amber');
          const num = WORDS[rep.n] || String(rep.n);
          say(out, `${num}. ${worst ? worst.cue : PRAISE[rep.n % PRAISE.length]}`, t, 2);
        }
      }
      // phase 0 (rest) .. 1 (deepest) for meters and muscle glow
      const lo = ex.kind === 'press' ? 175 : ex.kind === 'curl' ? 45 : ex.kind === 'pushup' ? 85 : ex.kind === 'hinge' ? 90 : 85;
      const hi = ex.kind === 'press' ? 80 : ex.kind === 'curl' ? 165 : ex.kind === 'hinge' ? 175 : 175;
      out.phase = Math.max(0, Math.min(1, (hi - a) / (hi - lo)));
      out.state = S.state;
      return out;
    }
    function summary() {
      const R = S.reps, n = R.length, avg = n ? Math.round(R.reduce((x, r) => x + r.score, 0) / n) : 0, counts = {};
      for (const r of R) for (const f of r.faults) { const c = counts[f.title] || (counts[f.title] = { title: f.title, cue: f.cue, st: f.st, n: 0 }); c.n++; if (f.st === 'red') c.st = 'red'; }
      const top = Object.values(counts).sort((a, b) => b.n - a.n);
      return { reps: n, partials: S.partials || 0, avg, best: n ? Math.max(...R.map(r => r.score)) : 0, faults: top, list: R.map(r => ({ n: r.n, score: r.score, st: r.st, min: Math.round(r.min), faults: r.faults.map(f => f.title) })), hold: ex.hold ? { good: S.hold.good, total: S.hold.total } : null };
    }
    return { update, summary, get reps() { return S.reps; }, ex };
  }

  const api = { EX, createSession, ang, fromVert, OneEuro, IDX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LiveEngine = api;
})(typeof self !== 'undefined' ? self : this);
