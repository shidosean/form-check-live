// Animated mannequin for exercise demos. Mirrors build/rig2d.py (same lengths, same IK).
// Side view: metres, floor y=0, figure faces +x. Front view: abduction/spread angles.
(function () {
  const L = { thigh: .44, shin: .44, trunk: .52, neck: .09, head: .11, upper: .30, fore: .28, foot: .19 };
  const rad = d => d * Math.PI / 180;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k], len = a => Math.hypot(a[0], a[1]);
  const downDir = d => [Math.sin(rad(d)), -Math.cos(rad(d))], upDir = d => [Math.sin(rad(d)), Math.cos(rad(d))];

  // which side of the root-target line the joint sits on (+1 / -1), as ik picks it from the hint
  function bendSide(root, target, hint) { const d = sub(target, root), u = mul(d, 1 / Math.max(1e-6, len(d))); let p = [-u[1], u[0]]; if (p[0] * hint[0] + p[1] * hint[1] < 0) p = mul(p, -1); return Math.sign(u[0] * p[1] - u[1] * p[0]) || 1; }
  function ik(root, target, l1, l2, hint, side) {
    const d = sub(target, root); let dist = Math.max(1e-6, len(d)); const reach = l1 + l2;
    if (dist >= reach * 0.9999) return [add(root, mul(d, l1 / dist)), add(root, mul(d, reach / dist))];
    dist = Math.max(dist, Math.abs(l1 - l2) + 1e-4);
    const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const u = mul(d, 1 / len(d)), base = add(root, mul(u, a));
    let p = [-u[1], u[0]]; if (p[0] * hint[0] + p[1] * hint[1] < 0) p = mul(p, -1);
    // both keys bend the joint the same way: keep that side all the way between them, so the joint never flips mid-move
    if (side && Math.sign(u[0] * p[1] - u[1] * p[0]) !== side) p = mul(p, -1);
    return [add(base, mul(p, h)), target];
  }

  function solve(r) {
    const P = { hip: r.hip }, sh = add(r.hip, mul(upDir(r.trunk), L.trunk)); P.sh = sh;
    const nd = upDir(r.trunk + (r.nod || 0) * .6);
    P.neck = add(sh, mul(nd, L.neck)); P.head = add(P.neck, mul(nd, L.head));
    for (const s of ['', '2']) {
      const [kn, an] = ik(r.hip, r['ankle' + s], L.thigh, L.shin, r['knee' + s], r['_sknee' + s]);
      P['knee' + s] = kn; P['ankle' + s] = an;
      const f = rad(r['foot' + s]); P['toe' + s] = add(an, mul([Math.cos(f), Math.sin(f)], L.foot));
      let el, hd;
      if (r['hand' + s]) [el, hd] = ik(sh, r['hand' + s], L.upper, L.fore, r['elbow' + s], r['_selbow' + s]);
      else { el = add(sh, mul(downDir(r['ua' + s]), L.upper)); hd = add(el, mul(downDir(r['fa' + s]), L.fore)); }
      P['elbow' + s] = el; P['hand' + s] = hd;
    }
    return P;
  }

  function lerpObj(a, b, t) {
    if (typeof a === 'number') return a + (b - a) * t;
    if (Array.isArray(a)) return a.map((v, i) => lerpObj(v, b[i], t));
    if (a && typeof a === 'object') { const o = {}; for (const k in a) o[k] = (k in b) ? lerpObj(a[k], b[k], t) : a[k]; return o; }
    return a;
  }

  // ---- detailed body shapes, drawn in screen space
  const bump = (t, c, w = .34) => Math.max(0, 1 - ((t - c) / w) ** 2);
  // tapered limb with muscle bellies: A,B screen points; w0,w1 full widths (px); n = unit screen normal of the "front";
  // prof = [[side(+1 front/-1 back), size(px), at(0..1), spread], ...]
  function limbShape(ctx, A, B, w0, w1, n, prof, col, shade = true) {
    const N = 14, fr = [], bk = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, c = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], base = (w0 + (w1 - w0) * t) / 2;
      let wf = base, wb = base;
      for (const [sd, sz, at, sp] of prof) { const v = sz * bump(t, at, sp || .34); if (sd > 0) wf += v; else if (sd < 0) wb += v; else { wf += v; wb += v; } }
      fr.push([c[0] + n[0] * wf, c[1] + n[1] * wf]); bk.push([c[0] - n[0] * wb, c[1] - n[1] * wb]);
    }
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(...fr[0]); for (const q of fr) ctx.lineTo(...q);
    for (let i = bk.length - 1; i >= 0; i--) ctx.lineTo(...bk[i]); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(...A, w0 / 2, 0, 7); ctx.arc(...B, w1 / 2, 0, 7); ctx.fill();
    if (shade) { ctx.strokeStyle = 'rgba(20,24,30,.16)'; ctx.lineWidth = Math.max(1, w0 * .12); ctx.beginPath(); ctx.moveTo(...bk[1]); for (let i = 2; i < bk.length - 1; i++) ctx.lineTo(...bk[i]); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1, w0 * .08); ctx.beginPath(); const f2 = fr.map(q => [q[0] - n[0] * w0 * .12, q[1] - n[1] * w0 * .12]); ctx.moveTo(...f2[2]); for (let i = 3; i < f2.length - 2; i++) ctx.lineTo(...f2[i]); ctx.stroke(); }
  }
  // unit normal of segment a->b (screen) on the side closest to direction `toward` (screen vector)
  function sideNormal(a, b, toward) {
    const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1; let n = [-d[1] / l, d[0] / l];
    if (n[0] * toward[0] + n[1] * toward[1] < 0) n = [-n[0], -n[1]]; return n;
  }
  // pose at mix 0..1 through 2 or more keyframes, in order
  function keyAt(keys, mix) {
    if (keys.length <= 2) return lerpKey(keys[0], keys[1], mix);
    const x = Math.max(0, Math.min(1, mix)) * (keys.length - 1), i = Math.min(keys.length - 2, Math.floor(x));
    return lerpKey(keys[i], keys[i + 1], x - i);
  }
  // Blend two poses. A hand that really moves swings in an arc round the shoulder (angle and reach are blended),
  // the way an arm moves, instead of cutting a straight line past the body. A hand that stays put (on a bar, the
  // floor) keeps a straight blend so it does not drift.
  const shOf = k => add(k.hip, mul(upDir(k.trunk), L.trunk));
  function lerpKey(a, b, t) {
    const o = lerpObj(a, b, t);
    const sa = a.hip && shOf(a), sb = b.hip && shOf(b);
    if (sa && sb) for (const s of ['', '2']) {
      if (Array.isArray(a['knee' + s]) && Array.isArray(b['knee' + s]) && a['ankle' + s] && b['ankle' + s]) {
        const x = bendSide(a.hip, a['ankle' + s], a['knee' + s]), y = bendSide(b.hip, b['ankle' + s], b['knee' + s]);
        o['_sknee' + s] = x === y ? x : (len(sub(a['ankle' + s], a.hip)) < len(sub(b['ankle' + s], b.hip)) ? x : y);
      }
      if (Array.isArray(a['hand' + s]) && Array.isArray(b['hand' + s]) && Array.isArray(a['elbow' + s]) && Array.isArray(b['elbow' + s])) {
        const x = bendSide(sa, a['hand' + s], a['elbow' + s]), y = bendSide(sb, b['hand' + s], b['elbow' + s]);
        // the two keys bend opposite ways: keep the more bent key's side and let it switch at the straighter key, where the jump is smallest
        o['_selbow' + s] = x === y ? x : (len(sub(a['hand' + s], sa)) < len(sub(b['hand' + s], sb)) ? x : y);
      }
    }
    for (const h of ['hand', 'hand2']) {
      const A = a[h], B = b[h]; if (!Array.isArray(A) || !Array.isArray(B)) continue;
      if (Math.hypot(B[0] - A[0], B[1] - A[1]) < .08) continue;
      const s0 = shOf(a), s1 = shOf(b), st = shOf(o), r0 = sub(A, s0), r1 = sub(B, s1);
      let a0 = Math.atan2(r0[1], r0[0]), a1 = Math.atan2(r1[1], r1[0]); while (a1 - a0 > Math.PI) a1 -= 2 * Math.PI; while (a0 - a1 > Math.PI) a1 += 2 * Math.PI;
      const ang = a0 + (a1 - a0) * t, len = Math.hypot(...r0) + (Math.hypot(...r1) - Math.hypot(...r0)) * t;
      o[h] = add(st, [Math.cos(ang) * len, Math.sin(ang) * len]);
    }
    return o;
  }
  // where the bell sits: hanging under the hand, resting on the back of the forearm when the forearm points up
  // (rack, overhead), above the hand when held bottoms-up or upside down
  function kbAt(hand, elbow, p) {
    if (p.bu) return { c: add(hand, [0, .1]), h: hand };
    if (p.horns || p.floor) return { c: add(hand, [0, p.floor ? -.08 : -.09]), h: hand };
    const f = sub(hand, elbow), n = Math.hypot(f[0], f[1]) || 1, u = [f[0] / n, f[1] / n];
    const up = Math.max(0, Math.min(1, (u[1] + .1) * 1.6)), back = u[0] > 0 ? [u[1], -u[0]] : [-u[1], u[0]];
    const rest = add(hand, add(mul(u, -.04), mul(back[0] < 0 ? back : mul(back, -1), .085)));
    return { c: add(mul(add(hand, [0, -.1]), 1 - up), mul(rest, up)), h: hand };
  }
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  // tempo [toK1, holdK1, backToK0, holdK0] -> {mix 0..1, effort 0..1}
  function phase(ex, time, slow = 1) {
    const [a, b, c, d] = ex.tempo.map(x => x * slow), T = a + b + c + d, t = time % T;
    const conOut = ex.con === 'out';
    if (t < a) return { mix: ease(t / a), effort: conOut ? 1 : .45, dir: conOut ? 'lift' : 'lower' };
    if (t < a + b) return { mix: 1, effort: .75, dir: 'hold' };
    if (t < a + b + c) return { mix: 1 - ease((t - a - b) / c), effort: conOut ? .45 : 1, dir: conOut ? 'lower' : 'lift' };
    return { mix: 0, effort: .6, dir: 'reset' };
  }

  // muscle -> [segment, from, to, side (+1 front of a limb / -1 back), width]
  const MUSCLE = {
    quads: [['thigh', .15, .9, 1, .055]], hams: [['thigh', .1, .85, -1, .05]], adductors: [['thigh', .1, .6, 0, .035]],
    glutes: [['glute']], calves: [['shin', .1, .55, -1, .045]], hipflexors: [['trunk', 0, .18, -1, .04]],
    chest: [['trunk', .62, .92, -1, .06]], abs: [['trunk', .12, .6, -1, .055]], obliques: [['trunk', .2, .6, 0, .05]],
    serratus: [['trunk', .55, .78, 0, .04]], lats: [['trunk', .35, .8, 1, .055]], upperback: [['trunk', .7, .98, 1, .06]],
    lowerback: [['trunk', .05, .4, 1, .05]], traps: [['neck', 0, 1, 1, .045]], delts: [['delt']],
    biceps: [['upper', .15, .9, 1, .04]], triceps: [['upper', .1, .85, -1, .042]], forearms: [['fore', .05, .75, 0, .035]],
  };

  // left/right widths for the 3/4 view: hand grip (half width), feet, knees
  const Z3 = {
    'kb-pullover': { hand: .05, elOut: .06, ank: .14 }, 'kb-glute-bridge': { hand: .06, ank: .14 }, 'kb-calf-raise': { hand: .24, ank: .12 }, 'kb-goblet-reverse-lunge': { hand: .05, ank: .11, elOut: .06 },
    'kb-half-kneeling-press': { hand: .21, ank: .11, elOut: .05 }, 'kb-situp': { hand: .05, elOut: .06, ank: .14 }, 'kb-dead-bug': { hand: .05, ank: .12 }, 'kb-waiter-walk': { hand: .17, ank: .1 },
    'kb-rack-carry': { hand: .15, ank: .1 }, 'kb-good-morning': { hand: .05, elOut: .06, ank: .14 }, 'kb-around-the-world': { hand: .22, ank: .12 }, 'kb-figure-8': { hand: .05, ank: .24, knee: .25 },
    squat: { hand: .42, ank: .2, knee: .22 }, 'bw-squat': { hand: .16, ank: .2, knee: .22 }, 'goblet-squat': { hand: .05, ank: .2, knee: .22, elOut: .06 }, 'front-squat': { hand: .22, ank: .18, knee: .2, elOut: .06 },
    lunge: { ank: .11 }, 'split-squat': { ank: .11 }, 'step-up': { ank: .12 }, rdl: { hand: .24 }, deadlift: { hand: .25, ank: .13 }, 'hip-thrust': { hand: .3, ank: .16 }, 'glute-bridge': { hand: .24, ank: .14 },
    'leg-press': { hand: .24, ank: .16 }, pushup: { hand: .26, ank: .08, elOut: .06 }, 'bench-press': { hand: .38, ank: .25, elOut: .08 }, 'incline-press': { hand: .3, ank: .25, elOut: .08 }, 'db-bench': { hand: .3, ank: .25, elOut: .08 },
    'chest-press': { hand: .25, elOut: .08 }, dips: { hand: .27, ank: .05, knee: .06 }, pullup: { hand: .4, ank: .07, elOut: .1 }, chinup: { hand: .22, ank: .07, elOut: .05 }, 'lat-pulldown': { hand: .42, elOut: .1 },
    'cable-row': { hand: .08, ank: .14 }, 'bent-row': { hand: .3 }, 'face-pull': { hand: .24, elOut: .1 }, 'back-ext': { hand: .1, ank: .12 }, ohp: { hand: .27, elOut: .06 }, 'db-press': { hand: .3, elOut: .08 }, 'shoulder-press-m': { hand: .3, elOut: .08 },
    'front-raise': { hand: .2 }, curl: { hand: .22 }, 'hammer-curl': { hand: .22 }, 'preacher-curl': { hand: .2 }, pushdown: { hand: .1 }, skullcrusher: { hand: .14 }, 'oh-ext': { hand: .05, elOut: .04 }, 'bench-dip': { hand: .22, ank: .14 },
    plank: { hand: .12, ank: .1 }, crunch: { hand: .12, ank: .14 }, 'leg-raise': { hand: .4, ank: .08 }, 'dead-bug': { hand: .19, ank: .12 }, 'mountain-climber': { hand: .26, ank: .1 }, 'kb-swing': { hand: .03, ank: .2 }, 'kb-deadlift': { hand: .03, ank: .16 }, 'kb-sumo-deadlift': { hand: .03, ank: .32, knee: .34 }, 'kb-suitcase-deadlift': { hand: .24 }, 'kb-single-leg-rdl': { hand: .04, ank: .1 },
    'kb-swing-1arm': { hand: .05, ank: .2 }, 'kb-american-swing': { hand: .04, ank: .2, elOut: .04 }, 'kb-clean': { hand: .12, ank: .18 }, 'kb-snatch': { hand: .16, ank: .18 }, 'kb-high-pull': { hand: .04, ank: .3, knee: .3, elOut: .16 },
    'kb-press': { hand: .21, elOut: .05 }, 'kb-bottoms-up-press': { hand: .21, elOut: .05 }, 'kb-push-press': { hand: .21, elOut: .05 }, 'kb-clean-press': { hand: .21, ank: .18, elOut: .05 }, 'kb-floor-press': { hand: .26, ank: .14 },
    'kb-goblet-squat': { hand: .05, ank: .2, knee: .22, elOut: .06 }, 'kb-front-squat': { hand: .14, ank: .2, knee: .22 }, 'kb-thruster': { hand: .2, ank: .2, knee: .22 }, 'kb-racked-lunge': { hand: .14, ank: .11 },
    'kb-row': { hand: .2, ank: .16 }, 'kb-gorilla-row': { hand: .12, ank: .32, knee: .3 }, 'kb-renegade-row': { hand: .2, ank: .22 }, 'kb-halo': { hand: .05, elOut: .12 }, 'kb-windmill': { hand: .2, ank: .22 },
    'kb-turkish-get-up': { hand: .2, ank: .14 }, 'kb-suitcase-carry': { hand: .24, ank: .1 }, 'kb-curl': { hand: .05 }, 'kb-oh-ext': { hand: .05, elOut: .06 }, 'calf-raise': { hand: .21, ank: .12 },
  };
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  // Presses in 3D: the 2D rig can only swing the elbow forward, but in a real press the forearm stays upright under the
  // weight and the elbow moves out to the side as it rises (tucked to the ribs at the rack). Keep the hand, and put the
  // elbow where the upper and lower arm meet, as close as possible to "below the hand, out and slightly forward".
  const PRESS3D = { 'kb-press': [.45, .8], 'kb-bottoms-up-press': [.45, .8], 'kb-half-kneeling-press': [.45, .8], 'kb-push-press': [.45, .8], 'kb-clean-press': [.45, .8],
    'kb-thruster': [.45, .8], 'db-press': [.2, 1], 'shoulder-press-m': [.2, 1], 'kb-waiter-walk': [.3, .6] };
  // bar on the upper back: elbows point down and a little back, under the bar (not up by the ears)
  const BACKBAR = new Set(['squat']);
  function backBarArm(J, s, fr) {
    const sh = J['sh' + s], hd = J['hand' + s], sg = Math.sign(sh[2]) || 1, U = L.upper, F = L.fore, ax = hd.map((v, i) => v - sh[i]), d = Math.hypot(...ax);
    if (d < 1e-4 || d >= U + F - 1e-4) return;
    const n = ax.map(v => v / d), a = (U * U - F * F + d * d) / (2 * d), h = Math.sqrt(Math.max(0, U * U - a * a)), c = sh.map((v, i) => v + n[i] * a);
    const f = [fr[0], fr[1], 0], pref = [-f[0] * .45, -1 - f[1] * .45, sg * .35], dp = pref[0] * n[0] + pref[1] * n[1] + pref[2] * n[2];
    const pp = pref.map((v, i) => v - dp * n[i]), pl = Math.hypot(...pp); if (pl < 1e-6) return;
    J['elbow' + s] = c.map((v, i) => v + h * pp[i] / pl);
  }
  function pressArm(J, s, [fwd, out]) {
    const sh = J['sh' + s], hd = J['hand' + s], sg = Math.sign(sh[2]) || 1, U = L.upper, F = L.fore;
    const ax = hd.map((v, i) => v - sh[i]), d = Math.hypot(...ax); if (d < 1e-4) return;
    const n = ax.map(v => v / d), up = Math.max(0, Math.min(1, (hd[1] - sh[1] + .05) / .25));   // 0 at the rack, 1 once the bell is above the shoulder
    if (d >= U + F - 1e-4) { J['elbow' + s] = sh.map((v, i) => v + n[i] * U); return; }
    const a = (U * U - F * F + d * d) / (2 * d), h = Math.sqrt(Math.max(0, U * U - a * a)), c = sh.map((v, i) => v + n[i] * a);
    const pref = [fwd * (1 - .4 * up) + .25 * (1 - up), -1, sg * out * up], dp = pref[0] * n[0] + pref[1] * n[1] + pref[2] * n[2];
    const pp = pref.map((v, i) => v - dp * n[i]), pl = Math.hypot(...pp); if (pl < 1e-6) return;
    J['elbow' + s] = c.map((v, i) => v + h * pp[i] / pl);
  }
  // The rack in 3D: hand in front of the chest near the middle, just under collarbone height, wrist straight; elbow tucked
  // down against the ribs; the bell resting on the outside of the forearm against the upper arm and chest.
  // w (0..1) blends it in as the bell arrives. Returns where the bell sits.
  function rackArm(J, fr, w) {
    const sh = J.sh, sg = Math.sign(sh[2]) || 1, up = norm3(sub3(J.neck, J.pelvis)), f = norm3([fr[0], fr[1], 0]), out = [0, 0, sg];
    const H = add3(sh, add3(mul3(f, .15 + (BODY === 'f' ? .02 : 0)), add3(mul3(up, -.05), [0, 0, -sg * (Math.abs(sh[2]) - .08)])));
    // sideways the hand leaves the middle early, so a press goes up beside the head rather than in front of the face
    const wz = w * w * w; J.hand = J.hand.map((v, i) => v + (H[i] - v) * (i === 2 ? wz : w));
    const U = L.upper, F = L.fore, ax = sub3(J.hand, sh), d = Math.hypot(...ax);
    if (d < U + F - 1e-4 && d > 1e-4) {
      const n = ax.map(v => v / d), a = (U * U - F * F + d * d) / (2 * d), h = Math.sqrt(Math.max(0, U * U - a * a)), c = sh.map((v, i) => v + n[i] * a);
      const pref = add3(mul3(up, -1), add3(mul3(f, .25), mul3(out, .15))), dp = pref[0] * n[0] + pref[1] * n[1] + pref[2] * n[2], pp = pref.map((v, i) => v - dp * n[i]), pl = Math.hypot(...pp);
      if (pl > 1e-6) { const E = c.map((v, i) => v + h * pp[i] / pl); J.elbow = J.elbow.map((v, i) => v + (E[i] - v) * w); }
    }
    return { w, bell: add3(J.hand, add3(mul3(out, .085), add3(mul3(up, -.035), mul3(f, -.025)))) };
  }
  const sub3 = (a, b) => a.map((v, i) => v - b[i]), add3 = (a, b) => a.map((v, i) => v + b[i]), mul3 = (a, k) => a.map(v => v * k), norm3 = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  // kept weight fixes (see Figure.weightFixes): memory + this device, versioned so a body change recalculates
  const WF_N = 10, WF_VER = 'wf16', WF = new Map();
  const wfGet = key => { if (WF.has(key)) return WF.get(key); try { const v = JSON.parse(localStorage.getItem('fc:' + WF_VER + ':' + key) || 'null'); if (Array.isArray(v) && v.length === WF_N + 1) { WF.set(key, v); return v; } } catch (e) {} return null; };
  // new body corrections (Body3D.mhFix): same idea as the weight fixes; a file shipped with the app holds them all,
  // so a phone doesn't work them out. Versioned so a body change recalculates.
  const MH_VER = 'mh2', MH_N = 24, MHF = new Map(), PADF = new Map(), ok11 = v => Array.isArray(v) && v.length === WF_N + 1, okM = v => Array.isArray(v) && v.length === MH_N + 1;
  const mhGet = key => { if (MHF.has(key)) return MHF.get(key); try { const v = JSON.parse(localStorage.getItem('fm:' + MH_VER + ':' + key) || 'null'); if (okM(v)) { MHF.set(key, v); return v; } } catch (e) {} return null; };
  const mhPut = (key, v) => { MHF.set(key, v); try { localStorage.setItem('fm:' + MH_VER + ':' + key, JSON.stringify(v)); } catch (e) {} };
  const mhOn = () => !!(window.Body3D && Body3D.mhOn && Body3D.mhOn());
  const SHIP = (() => { try { return new URL('../data/body-fixes.json', document.currentScript.src).href; } catch (e) { return 'data/body-fixes.json'; } })();
  let shipped = null;
  const loadShipped = () => shipped || (shipped = fetch(SHIP).then(r => r.ok ? r.json() : null).then(d => {
    if (!d) return; if (d.mh === MH_VER) { for (const [k, v] of Object.entries(d.mhf || {})) if (okM(v) && !MHF.has(k)) MHF.set(k, v); for (const [k, v] of Object.entries(d.pad || {})) PADF.set(k, v); }
    if (d.wf === WF_VER) for (const [k, v] of Object.entries(d.wff || {})) if (ok11(v) && !WF.has(k)) WF.set(k, v);
  }).catch(() => {}));
  const lerpO = (A, B, t) => { const o = { dy: (A.dy || 0) + ((B.dy || 0) - (A.dy || 0)) * t };
    for (const f of ['lift', 'flift', 'elift', 'hoff', 'r']) { const a = A[f] || {}, b = B[f] || {}, ks = new Set([...Object.keys(a), ...Object.keys(b)]); if (!ks.size) continue; o[f] = {};
      for (const k of ks) { const x = a[k] || [0, 0, 0], y = b[k] || [0, 0, 0]; o[f][k] = x.map((v, i) => v + (y[i] - v) * t); } }
    return o; };
  // smooth the saved corrections through the rep (two 1-2-1 passes; the ends stay put), so nothing pops between points
  const smoothO = arr => { let a = arr;
    for (let pass = 0; pass < 2; pass++) a = a.map((o, i) => (i === 0 || i === a.length - 1) ? o : (() => {
      const L = lerpO(a[i - 1], a[i + 1], .5); return lerpO(o, L, .5); })());
    // smoothing never lowers a hand or elbow lift below what that point needed, so nothing sinks into the floor
    a.forEach((o, i) => { for (const f of ['lift', 'elift']) for (const k in (arr[i][f] || {})) { if (!o[f]) o[f] = {}; const v = o[f][k] || [0, 0, 0], r = arr[i][f][k]; o[f][k] = v.map((x, j) => Math.max(x, r[j])); } });
    return a; };
  const wfPut = (key, v) => { WF.set(key, v); try { localStorage.setItem('fc:' + WF_VER + ':' + key, JSON.stringify(v)); } catch (e) {} };
  // which body the 3D figure shows: 'm' or 'f'. Saved choice first, else the sex set on the Goal tab
  let BODY = 'm';
  try { const v = JSON.parse(localStorage.getItem('fc:fig') || 'null') || (JSON.parse(localStorage.getItem('fc:fuel') || 'null') || {}).sex; if (v === 'f' || v === 'm') BODY = v; } catch (e) {}
  function joints3d(P, id, props) {
    const Z = Object.assign({ hip: .1, ank: .13, sh: .19, hand: null, elOut: .03 }, Z3[id] || {}), handZ = Z.hand != null ? Z.hand : .21, J = {};
    const pt = (p, z) => [p[0], p[1], z];
    for (const [s, sg] of [['', 1], ['2', -1]]) {
      J['hip' + s] = pt(P.hip, Z.hip * sg); J['knee' + s] = pt(P['knee' + s], (Z.knee != null ? Z.knee : Z.ank) * sg); J['ankle' + s] = pt(P['ankle' + s], Z.ank * sg); J['toe' + s] = pt(P['toe' + s], (Z.ank + .02) * sg);
      J['sh' + s] = pt(P.sh, Z.sh * sg); J['hand' + s] = pt(P['hand' + s], handZ * sg); J['elbow' + s] = pt(P['elbow' + s], ((Z.sh + handZ) / 2 + Z.elOut) * sg);
    }
    J.neck = pt(P.neck, 0); J.head = pt(P.head, 0); J.pelvis = pt(P.hip, 0); J.chest = pt(P.sh, 0);
    return floorContact(J, props);
  }
  // the 3D body has real thickness, so keep it on top of the floor / mat:
  // back and head rest on the floor when lying, toes rest on the floor when up on them
  const FLOOR = { trunk: .13, neck: .1, head: .118, toe: .06, knee: .068, hand: .045, ankle: .078 };
  function floorContact(J, props) {
    if ((props || []).some(q => q.t === 'mat')) for (const k in J) J[k][1] += .012;   // stand / lie on top of the mat, not the floor under it
    const trunkMin = FLOOR.trunk + (BODY === 'f' ? .018 : 0);   // the female body's hips sit a little higher when lying
    for (const k of ['pelvis', 'chest', 'hip', 'hip2', 'sh', 'sh2']) if (J[k][1] < trunkMin) J[k][1] = trunkMin;
    for (const k of ['knee', 'knee2']) if (J[k][1] < FLOOR.knee) J[k][1] = FLOOR.knee;
    for (const k of ['ankle', 'ankle2']) if (J[k][1] < FLOOR.ankle) { const d = FLOOR.ankle - J[k][1]; J[k][1] += d; const t = J['toe' + k.slice(5)]; t[1] += d; }
    for (const k of ['hand', 'hand2', 'elbow', 'elbow2']) if (J[k][1] < FLOOR.hand) J[k][1] = FLOOR.hand;
    if (J.neck[1] < FLOOR.neck) J.neck[1] = FLOOR.neck;
    const headMin = FLOOR.head + (BODY === 'f' ? .012 : 0);   // room for her hair under the head
    if (J.head[1] < headMin) J.head[1] = headMin;
    for (const s of ['', '2']) {
      const an = J['ankle' + s], toe = J['toe' + s];
      let under = FLOOR.toe;   // what the toes stand on: the floor, or a box/bench top under them
      for (const q of props || []) if ('x0' in q && (q.t === 'box' || q.t === 'bench') && toe[0] > q.x0 - .02 && toe[0] < q.x1 + .02 && an[1] > q.y) under = Math.max(under, q.y + FLOOR.toe);
      if (toe[1] < under) {   // swing the foot up around the ankle until the toes sit on it (foot length kept)
        const len = Math.hypot(toe[0] - an[0], toe[1] - an[1]), dy = Math.max(-len, under - an[1]), dx = Math.sqrt(Math.max(0, len * len - dy * dy));
        toe[0] = an[0] + Math.sign(toe[0] - an[0] || 1) * dx; toe[1] = an[1] + dy;
      }
    }
    return J;
  }
  // front-view moves (jumping jack, lateral raise): build 3D joints from leg spread and arm raise
  // front view. Simple moves: abd (arms out, degrees) and spread (legs out, degrees).
  // Side-to-side moves add: stance (feet half-width, m), shift (hips toward side 1, m), drop (hips lower, m),
  // tilt (side bend toward side 1, degrees), hold: 'goblet' (bell at the chest, both hands) or 'suitcase' (bell hanging in hand 1),
  // reach2 (other hand: 'hip' on the hip, or 'head' behind the head)
  function jointsFront(k) {
    const legLen = L.thigh + L.shin, J = {};
    if (k.stance == null && !k.tilt && !k.hold) {   // the original simple form
      const sp = rad(k.spread || 0), hipY = .08 + legLen * Math.cos(sp), ab = rad(k.abd || 0);
      for (const [s, sg] of [['', 1], ['2', -1]]) {
        const hip = [0, hipY, .1 * sg], an = [0, .08, sg * (.1 + legLen * Math.sin(sp))];
        J['hip' + s] = hip; J['ankle' + s] = an; J['knee' + s] = hip.map((v, i) => (v + an[i]) / 2 + (i === 0 ? .01 : 0)); J['toe' + s] = [an[0] + L.foot, an[1] - .02, an[2]];
        const sh = [0, hipY + L.trunk - .02, .19 * sg], arm = L.upper + L.fore, hd = [0.02, sh[1] - Math.cos(ab) * arm, sh[2] + sg * Math.sin(ab) * arm];
        J['sh' + s] = sh; J['hand' + s] = hd; J['elbow' + s] = sh.map((v, i) => v + (hd[i] - v) * L.upper / arm);
      }
      J.pelvis = [0, hipY, 0]; J.chest = [0, hipY + L.trunk, 0]; J.neck = [0, hipY + L.trunk + L.neck, 0]; J.head = [0, hipY + L.trunk + L.neck + L.head, 0];
      return J;
    }
    const st = k.stance == null ? .12 : k.stance, shift = k.shift || 0, drop = k.drop || 0;
    const pz = shift, py = .08 + Math.sqrt(Math.max(.01, legLen * legLen - Math.pow(Math.max(0, st - .1 - Math.abs(shift)), 2))) - drop;
    J.pelvis = [0, py, pz];
    // legs: feet planted at +-stance; the knee bends forward and out over the toes when the hip is closer than a straight leg
    for (const [s, sg] of [['', 1], ['2', -1]]) {
      const hip = [0, py, pz + .1 * sg], an = [0, .08, sg * st], d = Math.hypot(hip[1] - an[1], hip[2] - an[2]);
      J['hip' + s] = hip; J['ankle' + s] = an; J['toe' + s] = [L.foot * .95, .06, an[2] + sg * L.foot * .3];
      const a = Math.min(d, L.thigh + L.shin - 1e-4), c = (L.thigh * L.thigh - L.shin * L.shin + a * a) / (2 * a), h = Math.sqrt(Math.max(0, L.thigh * L.thigh - c * c));
      const ux = [0, (an[1] - hip[1]) / d, (an[2] - hip[2]) / d], mid = [hip[0], hip[1] + ux[1] * c, hip[2] + ux[2] * c];
      J['knee' + s] = [mid[0] + h * .86, mid[1], mid[2] + sg * h * .5];
    }
    // trunk, tilted sideways round the pelvis
    const tl = rad(k.tilt || 0), up = [0, Math.cos(tl), Math.sin(tl)], side = [0, -Math.sin(tl), Math.cos(tl)];
    const at = (d, o = 0) => [0, py + up[1] * d + side[1] * o, pz + up[2] * d + side[2] * o];
    J.chest = at(L.trunk); J.neck = at(L.trunk + L.neck); J.head = at(L.trunk + L.neck + L.head);
    const arm = L.upper + L.fore;
    for (const [s, sg] of [['', 1], ['2', -1]]) {
      const sh = at(L.trunk - .02, .19 * sg); J['sh' + s] = sh;
      let hd;
      if (k.hold === 'goblet') hd = [.2, sh[1] - .2, J.chest[2] + .05 * sg];
      else if (k.hold === 'suitcase' && s === '') hd = [.02, sh[1] - arm, sh[2]];
      else if (s === '2' && k.reach2 === 'hip') hd = [.04, py + .06, J.hip2[2] - .06];
      else if (s === '2' && k.reach2 === 'head') hd = [-.04, J.head[1] + .02, J.head[2] - .06];
      else { const ab = rad(k.abd || 0); hd = [.02, sh[1] - Math.cos(ab) * arm, sh[2] + sg * Math.sin(ab) * arm]; }
      // elbow: bend outward / down between shoulder and hand
      const dd = Math.hypot(hd[0] - sh[0], hd[1] - sh[1], hd[2] - sh[2]), a = Math.min(dd, arm - 1e-4), c = (L.upper * L.upper - L.fore * L.fore + a * a) / (2 * a), h = Math.sqrt(Math.max(0, L.upper * L.upper - c * c));
      const u = hd.map((v, i) => (v - sh[i]) / (dd || 1)), m = sh.map((v, i) => v + u[i] * c);
      J['hand' + s] = hd; J['elbow' + s] = [m[0] - h * .3, m[1] - h * .6, m[2] + sg * h * .75];
    }
    return J;
  }
  const useGL = () => !!(window.Body3D && !window.__FLAT_FIGURE && window.Body3D.ok());


  class Figure {
    constructor(canvas, ex, opts = {}) {
      this.big = opts.big != null ? !!opts.big : !!(opts.labels || opts.view3d) || (canvas.clientWidth || 0) >= 240;   // big figures work out weight fixes; thumbnails only use saved ones
      this.c = canvas; this.ex = ex; this.o = opts; this.ctx = canvas.getContext('2d');
      this.t0 = performance.now() - (opts.offset || 0); this.fitBox();
    }
    fitBox() {
      let x0 = 1e9, x1 = -1e9, y1 = 0;
      const inc = p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); };
      if (this.ex.view === 'front') { x0 = -1.1; x1 = 1.1; y1 = 2.0; }
      else for (const k of this.ex.keys) { const P = solve(k); Object.values(P).forEach(inc); inc(add(P.head, [0, L.head])); }
      for (const p of this.ex.props) {
        if ('x0' in p) { inc([p.x0, p.y]); inc([p.x1, p.y]); }
        if (p.back) inc(p.back);
        if (p.from_) inc(p.from_);
        if ('x' in p && 'y' in p) inc([p.x, p.y + .05]);
      }
      this.box = { x0: x0 - .18, x1: x1 + .18, y1: y1 + .12 };
    }
    pose(time) {
      const ph = this.o.mix != null ? { mix: this.o.mix, effort: 1 } : phase(this.ex, time, this.o.slow || 1);
      return { ph, r: keyAt(this.ex.keys, ph.mix) };
    }
    draw(now = performance.now()) {
      if (this.c.clientWidth < 240 && useGL()) { if (now - (this._last || 0) < 45) return; this._last = now; }   // small thumbnails: ~22 fps to save battery
      const c = this.c, ctx = this.ctx, dpr = Math.min(3, window.devicePixelRatio || 1);
      const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return;
      if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const b = this.box, floorY = H - 14, s = Math.min((W - 16) / (b.x1 - b.x0), (floorY - 10) / b.y1);
      const ox = W / 2 - (b.x0 + b.x1) / 2 * s;
      const T = p => [ox + p[0] * s, floorY - p[1] * s];
      // stage: floor glow
      if (!this.o.view3d) { ctx.save(); ctx.translate(W / 2, floorY); ctx.scale(1, .22); const g = ctx.createRadialGradient(0, 0, 2, 0, 0, W * .48);
      g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-W, -W, W * 2, W * 2); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(8, floorY); ctx.lineTo(W - 8, floorY); ctx.stroke(); }
      const time = (now - this.t0) / 1000;
      if (useGL()) return this.drawGL(ctx, W, H, dpr, time);
      if (this.ex.view === 'front') return this.drawFront(ctx, T, s, time);
      const { ph, r } = this.pose(time), P = solve(r);
      if (this.o.onPhase && ph.dir !== this._dir) { this._dir = ph.dir; this.o.onPhase(ph.dir); }
      if (this.o.view3d) return this.draw3d(ctx, W, H, P, ph);
      const glow = this.o.glow !== false ? ph.effort : 0;
      this.props(ctx, T, s, P, 'back');
      const far = '#8F97A3', near = '#EEF1F5';
      // floor shadow and the path the weight travels (detail view)
      if (!this.o.thumb) { const cx = (P.ankle[0] + P.ankle2[0] + P.hip[0] * 2) / 4, sp = T([cx, 0]); ctx.save(); ctx.translate(sp[0], sp[1]); ctx.scale(1, .18);
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, .5 * s); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, .5 * s, 0, 7); ctx.fill(); ctx.restore(); }
      this.body(ctx, T, s, P, r, '2', far);
      this.torso(ctx, T, s, P, r, near);
      this.body(ctx, T, s, P, r, '', near, 'leg');
      if (glow) this.glow(ctx, T, s, P, r, glow);
      this.body(ctx, T, s, P, r, '', near, 'arm');
      if (glow) this.glowArms(ctx, T, s, P, glow);
      this.props(ctx, T, s, P, 'front');
      if (this.o.labels) this.labels(ctx, T, s, P, r, W);
    }
    // ---- realistic 3D body (three.js), same poses as the 2D figure
    bounds3d() {
      if (this._b3) return this._b3;
      const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], inc = q => { for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], q[i] || 0); b[i + 3] = Math.max(b[i + 3], q[i] || 0); } };
      const n = this.ex.keys.length > 2 ? 16 : 6;
      for (let i = 0; i <= n; i++) {
        const k = keyAt(this.ex.keys, i / n), J = this.ex.view === 'front' ? jointsFront(k) : joints3d(solve(k), this.ex.id);
        for (const q of Object.values(J)) inc(q); inc([J.head[0], J.head[1] + L.head + .02, J.head[2]]);
      }
      for (const p of this.ex.props) {
        if ('x0' in p) { inc([p.x0, p.y, -.2]); inc([p.x1, p.y, .2]); inc([p.x0, 0, 0]); }
        if (p.back) inc([p.back[0], p.back[1], 0]); if (p.from_) inc([p.from_[0], p.from_[1], 0]);
        if ('x' in p && 'y' in p) inc([p.x, p.y + .05, 0]);
        if (p.t === 'bar') { inc([b[0], b[1], -.62]); inc([b[3], b[4], .62]); }
      }
      inc([b[0], 0, b[2]]);
      b[0] -= .12; b[3] += .12; b[4] += .06;
      return (this._b3 = b);
    }
    // a few poses through the rep, used once to fit the equipment around this body
    // poses used to fit the pads; refitted once the weight fixes (which move the hands) are ready
    fitPoses() {
      const tag = BODY + (this.hasWeights() && wfGet(this.ex.id + '|' + BODY) ? ':w' : ':r') + (mhOn() ? (mhGet(this.ex.id + '|' + BODY) ? ':m' : ':n') : '');
      if (this._fitFor !== tag) { this._fitFor = tag; this._fit = []; const w = tag.endsWith(':w');
        for (let i = 0; i <= 20; i++) { const { J, fr, mh } = w || mhOn() ? this.pose3(i / 20) : this.rawPose3(i / 20); this._fit.push({ J, front: fr, mhOpts: mh }); } this._fit.tag = tag;
        if (tag.endsWith(':m') && PADF.has(this.ex.id + '|' + BODY)) this._fit.padFit = PADF.get(this.ex.id + '|' + BODY); }
      return this._fit;
    }
    // the 3D joints for a point in the rep (0 = start, 1 = end), before weights are kept clear of the body
    // keys may set hz (how far out to the side the bell hand is, m) in some poses, e.g. between the legs at the back of a swing;
    // poses without it use the exercise's normal width, so it blends smoothly
    keys3() {
      if (!this._k3) { const ks = this.ex.keys, def = (Z3[this.ex.id] || {}).hand != null ? Z3[this.ex.id].hand : .21;
        let k3 = ks.some(k => k.hz != null) ? ks.map(k => k.hz != null ? k : { ...k, hz: def }) : ks;
        if (k3.some(k => k.rack)) k3 = k3.map(k => k.rack ? k : { ...k, rack: 0 });
        this._k3 = k3; }
      return this._k3;
    }
    rawPose3(mix) {
      const r = keyAt(this.keys3(), mix), front3 = this.ex.view === 'front';
      const P = front3 ? null : solve(r), J = front3 ? jointsFront(r) : joints3d(P, this.ex.id, this.ex.props);
      if (!front3 && r.hz != null) { const sg = Math.sign(J.hand[2]) || 1, oz = J.hand[2]; J.hand[2] = sg * r.hz; J.elbow[2] += (J.hand[2] - oz) * .5; }
      if (!front3 && PRESS3D[this.ex.id]) for (const s of ['', '2']) if (J['hand' + s]) pressArm(J, s, PRESS3D[this.ex.id]);
      const fr = front3 ? [1, 0, 0] : [Math.cos(rad(r.trunk)), -Math.sin(rad(r.trunk)), 0];
      if (!front3 && BACKBAR.has(this.ex.id)) for (const s of ['', '2']) backBarArm(J, s, fr);
      const rack = !front3 && r.rack > 0 ? rackArm(J, fr, r.rack) : null;
      return { r, front3, P, J, fr, rack };
    }
    // bells, bars and dumbbells in 3D: between both hands or hanging from one (shifted with the hands)
    kbList(P, J, front3, sh, rack) {
      const kb = [], add3 = (a, d) => d ? [a[0] + d[0], a[1] + d[1], a[2] + d[2]] : a;
      for (const p of this.ex.props) if (p.t === 'kb') {
        const two = !p.one, hn = p.at || 'hand', d = sh && (two ? (sh.hand && sh.hand2 ? sh.hand.map((v, i) => (v + sh.hand2[i]) / 2) : sh.hand || sh.hand2) : sh[hn]);
        if (front3) { const h = two ? J.hand.map((v, i) => (v + J.hand2[i]) / 2) : J[hn]; kb.push({ p, c: [h[0], h[1] + (p.bu ? .1 : -(p.horns ? .09 : .1)), h[2]], h: h.slice() }); continue; }
        if (PRESS3D[this.ex.id] && !two && !p.bu && !p.horns) {
          const hd = J[hn], el = J[hn === 'hand2' ? 'elbow2' : 'elbow'], u = hd.map((v, i) => v - el[i]), ul = Math.hypot(...u) || 1, un = u.map(v => v / ul);
          if (un[1] > .45) { const w = Math.min(1, (un[1] - .45) / .35), hang = [hd[0], hd[1] - .1, hd[2]], rest = [hd[0] - un[0] * .04 - .075, hd[1] - un[1] * .04, hd[2] - un[2] * .04];
            kb.push({ p, c: hang.map((v, i) => v + (rest[i] - v) * w), h: hd.slice() }); continue; }
        }
        if (rack && !two && hn === 'hand' && !p.bu) {
          const h2 = P.hand, e2 = P.elbow, k0 = kbAt(h2, e2, p), d0 = sh && sh.hand, base = [k0.c[0] + (d0 ? d0[0] : 0), k0.c[1] + (d0 ? d0[1] : 0), J.hand[2]];
          const b = rack.bell.map((v, i) => v + (d0 ? d0[i] : 0));
          kb.push({ p, c: base.map((v, i) => v + (b[i] - v) * rack.w), h: J.hand.slice(), rack: rack.w }); continue;
        }
        const h2d = two ? [(P.hand[0] + P.hand2[0]) / 2, (P.hand[1] + P.hand2[1]) / 2] : P[hn];
        const e2d = two ? [(P.elbow[0] + P.elbow2[0]) / 2, (P.elbow[1] + P.elbow2[1]) / 2] : P[hn === 'hand2' ? 'elbow2' : 'elbow'], k = kbAt(h2d, e2d, p);
        const z = (two ? (J.hand[2] + J.hand2[2]) / 2 : J[hn][2]) - (d ? d[2] : 0);   // J is already shifted, P is not: add the shift once
        kb.push({ p, c: add3([k.c[0], k.c[1], z], d), h: add3([k.h[0], k.h[1], z], d) });
      }
      return kb;
    }
    // per body: the hand shifts (in metres) that keep the weights clear of the body, at 11 points through the rep.
    // Worked out once per exercise and body, then kept (in memory and on this device). A big figure works it out a couple
    // of points per frame so nothing stutters; thumbnails only use results already worked out.
    hasWeights() { return this.ex.props.some(p => p.t === 'bar' || p.t === 'db' || p.t === 'kb'); }
    wfSample(i) {
      const { P, J, fr, front3, rack } = this.rawPose3(i / WF_N), tot = {};
      for (let pass = 0; pass < 4; pass++) {   // the arms follow the hands a little, so check the moved pose again and add any extra shift
        const Jp = JSON.parse(JSON.stringify(J));
        for (const [h, d] of Object.entries(tot)) { Jp[h] = Jp[h].map((v, k) => v + d[k]); const e = h === 'hand' ? 'elbow' : 'elbow2'; Jp[e] = Jp[e].map((v, k) => v + d[k] * .5); }
        const f = Body3D.weightFix({ ex: this.ex, J: Jp, front: fr, kb: this.kbList(P, Jp, front3, Object.keys(tot).length ? tot : null, rack), sex: BODY }) || {};
        if (!Object.keys(f).length) break;
        for (const [h, d] of Object.entries(f)) tot[h] = (tot[h] || [0, 0, 0]).map((v, k) => +(v + d[k]).toFixed(4));
      }
      return tot;
    }
    mhSample(i, prev) {   // starts from the previous point's answer; the first point is solved twice so a cold start can't land on a different answer
      const o = this.pose3(i / MH_N, true, true), go = init => Body3D.mhFix({ ex: this.ex, J: o.J, front: o.fr, sex: BODY, init }) || {};
      return prev || i ? go(prev) : go(go());
    }
    mhFixes(sync) {
      if (!useGL() || !mhOn() || !Body3D.mhFix) return null;
      const key = this.ex.id + '|' + BODY; let mf = mhGet(key); if (mf) return mf;
      if (this.hasWeights() && !this.weightFixes(sync)) return null;   // the corrections are for the pose with its weights kept clear
      if (sync) { mf = []; for (let i = 0; i <= MH_N; i++) mf.push(this.mhSample(i, mf[i - 1])); mf = smoothO(mf); mhPut(key, mf); return mf; }
      if (!this.big) return null;
      if (!this._mjob || this._mjob.key !== key) this._mjob = { key, out: [] };
      const t0 = performance.now();
      while (this._mjob.out.length <= MH_N && performance.now() - t0 < 12) this._mjob.out.push(this.mhSample(this._mjob.out.length, this._mjob.out[this._mjob.out.length - 1]));
      if (this._mjob.out.length > MH_N) { mhPut(key, smoothO(this._mjob.out)); this._mjob = null; return mhGet(key); }
      return null;
    }
    weightFixes(sync) {
      if (!useGL() || !Body3D.weightFix || !this.hasWeights()) return null;
      const key = this.ex.id + '|' + BODY; let wf = wfGet(key); if (wf) return wf;
      if (sync) { wf = []; for (let i = 0; i <= WF_N; i++) wf.push(this.wfSample(i)); wfPut(key, wf); return wf; }
      if (!this.big) return null;
      if (!this._job || this._job.key !== key) this._job = { key, out: [] };
      const t0 = performance.now();
      while (this._job.out.length <= WF_N && performance.now() - t0 < 12) this._job.out.push(this.wfSample(this._job.out.length));
      if (this._job.out.length > WF_N) { wfPut(key, this._job.out); this._job = null; return wfGet(key); }
      return null;
    }
    pose3(mix, sync, noMh) {
      const o = this.pose3w(mix, sync);
      if (!noMh) { const mf = this.mhFixes(sync); if (mf) { const x = Math.max(0, Math.min(1, mix)) * MH_N, i = Math.min(MH_N - 1, Math.floor(x)); o.mh = lerpO(mf[i], mf[i + 1], x - i); } }
      return o;
    }
    pose3w(mix, sync) {
      const o = this.rawPose3(mix), wf = this.weightFixes(sync); if (!wf) return o;
      const x = Math.max(0, Math.min(1, mix)) * WF_N, i = Math.min(WF_N - 1, Math.floor(x)), t = x - i, A = wf[i], B = wf[i + 1], sh = {};
      for (const h of ['hand', 'hand2']) {
        const a = A[h] || [0, 0, 0], b = B[h] || [0, 0, 0]; if (!A[h] && !B[h]) continue;
        const d = a.map((v, k) => v + (b[k] - v) * t); sh[h] = d;
        o.J[h] = o.J[h].map((v, k) => v + d[k]); const e = h === 'hand' ? 'elbow' : 'elbow2'; o.J[e] = o.J[e].map((v, k) => v + d[k] * .5);
      }
      o.sh = sh; return o;
    }
    drawGL(ctx, W, H, dpr, time) {
      const ph = this.o.mix != null ? { mix: this.o.mix, effort: 1 } : phase(this.ex, time, this.o.slow || 1);
      if (this.o.onPhase && ph.dir !== this._dir) { this._dir = ph.dir; this.o.onPhase(ph.dir); }
      const { r, front3, P, J, fr, sh, rack, mh } = this.pose3(ph.mix);
      const kb = this.kbList(P, J, front3, sh, rack);
      const view = this.o.view3d ? '34' : front3 ? 'front' : 'side', target = this.o.glow !== false ? ph.effort : 0;
      // glow eases between phases instead of switching (smooth, no popping)
      const dt = Math.min(.1, Math.max(0, time - (this._t || time))); this._t = time;
      this._eff = this._eff == null ? target : this._eff + (target - this._eff) * Math.min(1, dt * 5); const glow = this._eff;
      ctx.clearRect(0, 0, W, H);
      const proj = Body3D.draw({ ctx, W, H, dpr, ex: this.ex, J, front: fr, view, bounds: this.bounds3d(), muscles: this.muscles(), effort: glow, kb, time, sex: BODY, fitPoses: this.fitPoses(), mhOpts: mh });
      if (!proj) return;
      if (this.o.labels && !this.o.view3d && !front3) {
        this.stableLabels(ctx, proj, J, W, H);
      }
    }
    // labels stay put: each box gets a fixed slot worked out once from the whole rep; only its pointer follows the muscle
    stableLabels(ctx, proj, J, W, H) {
      const spots = { quads: ['hip', 'knee', .5], hams: ['hip', 'knee', .5], glutes: ['pelvis', 'pelvis', 0], calves: ['knee', 'ankle', .35], adductors: ['hip', 'knee', .4], chest: ['pelvis', 'chest', .82], abs: ['pelvis', 'chest', .38], obliques: ['pelvis', 'chest', .42], lats: ['pelvis', 'chest', .62], upperback: ['pelvis', 'chest', .9], lowerback: ['pelvis', 'chest', .2], traps: ['chest', 'neck', .5], delts: ['sh', 'sh', 0], biceps: ['sh', 'elbow', .55], triceps: ['sh', 'elbow', .5], forearms: ['elbow', 'hand', .4], hipflexors: ['pelvis', 'hip', .5], serratus: ['pelvis', 'chest', .66] };
      const NAME = { quads: 'Quads', hams: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', adductors: 'Inner thighs', chest: 'Chest', abs: 'Abs', obliques: 'Obliques', lats: 'Lats', upperback: 'Upper back', lowerback: 'Lower back', traps: 'Traps', delts: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', hipflexors: 'Hip flexors', serratus: 'Serratus' };
      const at = (Jx, m) => { const sp = spots[m], a = Jx[sp[0]], b = Jx[sp[1]]; return a.map((v, i) => v + (b[i] - v) * sp[2]); };
      const ms = this.ex.primary.filter(m => spots[m]);
      if (!this._lay || this._lay.W !== W || this._lay.H !== H) {
        // average screen position of each muscle through the rep decides its side and height, once
        const acc = ms.map(() => [0, 0]), n = 12;
        for (let i = 0; i <= n; i++) { const k = keyAt(this.ex.keys, i / n), Jx = joints3d(solve(k), this.ex.id); ms.forEach((m, j) => { const q = proj(at(Jx, m)); acc[j][0] += q[0] / (n + 1); acc[j][1] += q[1] / (n + 1); }); }
        ctx.font = '600 12px Inter,sans-serif';
        const rows = { l: [], r: [] }, lay = ms.map((m, j) => { const left = acc[j][0] > W / 2, txt = NAME[m], tw = ctx.measureText(txt).width + 16; return { m, txt, tw, left, y: acc[j][1] }; });
        lay.sort((a, b) => a.y - b.y);
        for (const L2 of lay) { const col = rows[L2.left ? 'l' : 'r']; let y = Math.max(22, Math.min(H - 24, L2.y)); for (const u of col) if (Math.abs(u - y) < 28) y = u + 28; col.push(y); L2.ty = Math.min(H - 16, y); L2.bx = L2.left ? 10 : W - 10 - L2.tw; }
        this._lay = { W, H, lay };
      }
      ctx.save(); ctx.font = '600 12px Inter,sans-serif';
      for (const L2 of this._lay.lay) {
        const p = proj(at(J, L2.m)), ex2 = L2.left ? L2.bx + L2.tw : L2.bx;
        const g = ctx.createLinearGradient(p[0], p[1], ex2, L2.ty); g.addColorStop(0, 'rgba(255,90,31,.95)'); g.addColorStop(1, 'rgba(255,90,31,.45)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(...p); ctx.quadraticCurveTo((p[0] + ex2) / 2, L2.ty, ex2, L2.ty); ctx.stroke();
        ctx.fillStyle = '#FF5A1F'; ctx.beginPath(); ctx.arc(...p, 3.2, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,90,31,.25)'; ctx.beginPath(); ctx.arc(...p, 7, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(16,19,24,.86)'; ctx.beginPath(); ctx.roundRect(L2.bx, L2.ty - 12, L2.tw, 24, 12); ctx.fill(); ctx.strokeStyle = 'rgba(255,90,31,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillText(L2.txt, L2.bx + 8, L2.ty + 4);
      }
      ctx.restore();
    }
    // one side's leg and arm (s2 '' near, '2' far); part: 'leg' | 'arm' | both
    body(ctx, T, s, P, r, s2, col, part) {
      const hip = T(P.hip), kn = T(P['knee' + s2]), an = T(P['ankle' + s2]), toe = T(P['toe' + s2]);
      const sh = T(P.sh), el = T(P['elbow' + s2]), hd = T(P['hand' + s2]);
      const toeDir = [toe[0] - an[0], toe[1] - an[1]], far = s2 === '2', k = far ? .94 : 1;
      if (part !== 'arm') {
        const nT = sideNormal(hip, kn, toeDir), nS = sideNormal(kn, an, toeDir);
        limbShape(ctx, hip, kn, .15 * s * k, .095 * s * k, nT, [[1, .022 * s, .42], [-1, .014 * s, .35], [1, .008 * s, .85, .15]], col, !far);
        limbShape(ctx, kn, an, .092 * s * k, .055 * s * k, nS, [[-1, .028 * s, .3, .3], [1, .004 * s, .2]], col, !far);
        this.foot(ctx, s, an, toe, kn, col);
      }
      if (part !== 'leg') {
        const fore = [hd[0] - el[0], hd[1] - el[1]], tf = this.front(r), nU = sideNormal(sh, el, [fore[0] + tf[0] * 30, fore[1] + tf[1] * 30]);
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(...[sh[0] + (el[0] - sh[0]) * .12, sh[1] + (el[1] - sh[1]) * .12], .062 * s * k, 0, 7); ctx.fill();   // shoulder cap
        limbShape(ctx, sh, el, .1 * s * k, .07 * s * k, nU, [[1, .012 * s, .55], [-1, .016 * s, .4]], col, !far);
        limbShape(ctx, el, hd, .072 * s * k, .046 * s * k, sideNormal(el, hd, nU), [[0, .008 * s, .25, .3]], col, !far);
        this.hand(ctx, s, el, hd, col);
      }
    }
    front(r) { const a = rad(r.trunk); return [Math.cos(a), Math.sin(a)]; }   // screen-space "front" of the trunk (y down)
    torso(ctx, T, s, P, r, col) {
      const hip = T(P.hip), sh = T(P.sh), f = this.front(r), n = sideNormal(hip, sh, f);
      limbShape(ctx, hip, sh, .2 * s, .19 * s, n, [[1, .032 * s, .8, .26], [1, .006 * s, .3, .2], [-1, .045 * s, .04, .2], [-1, .022 * s, .72, .3], [0, -.016 * s, .42, .22]], col);
      const nd = upDir(r.trunk + (r.nod || 0) * .6), nk0 = T(P.sh), nk1 = T(P.neck);
      limbShape(ctx, nk0, nk1, .085 * s, .07 * s, n, [], col, false);
      const h = T(P.head), fa = rad(r.trunk + (r.nod || 0) * .6), fd = [Math.cos(fa), Math.sin(fa)], up = [nd[0], -nd[1]], R = L.head * s;
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(h[0], h[1], R, R * 1.08, Math.atan2(up[1], up[0]) + Math.PI / 2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(h[0] + fd[0] * R * .8 + up[0] * R * .15, h[1] + fd[1] * R * .8 + up[1] * R * .15); ctx.lineTo(h[0] + fd[0] * R * 1.2 - up[0] * R * .05, h[1] + fd[1] * R * 1.2 - up[1] * R * .05);
      ctx.lineTo(h[0] + fd[0] * R * .8 - up[0] * R * .3, h[1] + fd[1] * R * .8 - up[1] * R * .3); ctx.fill();                                                // nose
      ctx.beginPath(); ctx.moveTo(h[0] + fd[0] * R * .5 - up[0] * R * .65, h[1] + fd[1] * R * .5 - up[1] * R * .65); ctx.lineTo(h[0] + fd[0] * R * .1 - up[0] * R * 1.05, h[1] + fd[1] * R * .1 - up[1] * R * 1.05);
      ctx.lineTo(h[0] - fd[0] * R * .3 - up[0] * R * .6, h[1] - fd[1] * R * .3 - up[1] * R * .6); ctx.fill();                                                  // jaw
      ctx.fillStyle = 'rgba(20,24,30,.55)'; ctx.beginPath(); ctx.arc(h[0] + fd[0] * R * .55 + up[0] * R * .18, h[1] + fd[1] * R * .55 + up[1] * R * .18, Math.max(1, R * .09), 0, 7); ctx.fill();   // eye
      ctx.fillStyle = 'rgba(20,24,30,.14)'; ctx.beginPath(); ctx.ellipse(h[0] - fd[0] * R * .15, h[1] - fd[1] * R * .15, R * .16, R * .24, Math.atan2(up[1], up[0]), 0, 7); ctx.fill();   // ear
    }
    foot(ctx, s, an, toe, kn, col) {
      const f = [toe[0] - an[0], toe[1] - an[1]], l = Math.hypot(f[0], f[1]) || 1, u = [f[0] / l, f[1] / l];
      let nu = [-u[1], u[0]]; if (nu[0] * (kn[0] - an[0]) + nu[1] * (kn[1] - an[1]) < 0) nu = [-nu[0], -nu[1]];
      const at = (a, b) => [an[0] + u[0] * a * s + nu[0] * b * s, an[1] + u[1] * a * s + nu[1] * b * s];
      const pts = [at(-.03, .035), at(-.06, -.005), at(-.045, -.035), at(.06, -.04), at(.17, -.03), at(.2, -.012), at(.18, .008), at(.08, .03), at(.02, .045)];
      ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, .012 * s);
      ctx.beginPath(); ctx.moveTo(...pts[0]); for (const q of pts) ctx.lineTo(...q); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    hand(ctx, s, el, hd, col) {
      const d = [hd[0] - el[0], hd[1] - el[1]], l = Math.hypot(d[0], d[1]) || 1, u = [d[0] / l, d[1] / l], c = [hd[0] + u[0] * .03 * s, hd[1] + u[1] * .03 * s];
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(c[0], c[1], .05 * s, .032 * s, Math.atan2(u[1], u[0]), 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hd[0] - u[1] * .022 * s, hd[1] + u[0] * .022 * s, .022 * s, .013 * s, Math.atan2(u[1], u[0]) + .6, 0, 7); ctx.fill();   // thumb
    }
    // faint dotted path of the weight (or hands) through one rep, with the current point marked
    trail(ctx, T, s, P) {
      const hasW = this.ex.props.some(p => ['bar', 'db', 'kb'].includes(p.t)); if (!hasW) return;
      const kb = this.ex.props.find(p => p.t === 'kb');
      if (!this._trail) {
        this._trail = [];
        for (let i = 0; i <= 40; i++) { const Q = solve(keyAt(this.ex.keys, i / 40)); this._trail.push(kb ? kbAt(Q.hand, Q.elbow, kb).c : Q.hand); }
      }
      ctx.save(); ctx.setLineDash([2, 5]); ctx.strokeStyle = 'rgba(255,138,92,.55)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); this._trail.forEach((q, i) => { const t = T(q); i ? ctx.lineTo(...t) : ctx.moveTo(...t); }); ctx.stroke(); ctx.restore();
    }
    labels(ctx, T, s, P, r, W) {
      const spots = { quads: ['hip', 'knee', 1], hams: ['hip', 'knee', -1], glutes: ['hip', 'hip', -1], calves: ['knee', 'ankle', -1], adductors: ['hip', 'knee', 0], chest: ['sh', 'sh', 1], abs: ['hip', 'sh', 1], obliques: ['hip', 'sh', 0], lats: ['hip', 'sh', -1], upperback: ['sh', 'sh', -1], lowerback: ['hip', 'hip', -1], traps: ['sh', 'neck', -1], delts: ['sh', 'sh', 0], biceps: ['sh', 'elbow', 1], triceps: ['sh', 'elbow', -1], forearms: ['elbow', 'hand', 0], hipflexors: ['hip', 'hip', 1], serratus: ['sh', 'hip', 1] };
      const NAME = { quads: 'Quads', hams: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', adductors: 'Inner thighs', chest: 'Chest', abs: 'Abs', obliques: 'Obliques', lats: 'Lats', upperback: 'Upper back', lowerback: 'Lower back', traps: 'Traps', delts: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', hipflexors: 'Hip flexors', serratus: 'Serratus' };
      const used = [];
      ctx.font = '600 12px Inter,sans-serif';
      this.ex.primary.forEach((m, i) => {
        const sp = spots[m]; if (!sp) return;
        const a = P[sp[0]], b = P[sp[1]], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], p = T(mid);
        const left = p[0] > W / 2, tx = left ? 10 : W - 10, txt = NAME[m], tw = ctx.measureText(txt).width + 14;
        let ty = Math.max(20, Math.min(this.c.clientHeight - 24, p[1] - 30 + i * 4)); while (used.some(u => Math.abs(u - ty) < 24)) ty += 24; used.push(ty);
        const bx = left ? tx : tx - tw;
        ctx.strokeStyle = 'rgba(255,90,31,.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(left ? bx + tw : bx, ty); ctx.stroke();
        ctx.fillStyle = '#FF5A1F'; ctx.beginPath(); ctx.arc(...p, 3, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(20,23,28,.9)'; ctx.beginPath(); ctx.roundRect(bx, ty - 11, tw, 22, 11); ctx.fill(); ctx.strokeStyle = '#FF5A1F'; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillText(txt, bx + 7, ty + 4);
      });
    }
    muscles() { return [...this.ex.primary.map(m => [m, 1]), ...this.ex.secondary.map(m => [m, .45])]; }
    paintSeg(ctx, T, s, a, b, f0, f1, side, w, k, alpha) {
      const d = sub(b, a), n = len(d) || 1, u = mul(d, 1 / n), nrm = [-u[1], u[0]];
      const off = mul(nrm, side * k * w * .55);
      const p0 = add(add(a, mul(d, f0)), off), p1 = add(add(a, mul(d, f1)), off);
      ctx.strokeStyle = `rgba(255,${90 + 40 * (1 - alpha)},40,${alpha})`; ctx.lineWidth = w * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(...T(p0)); ctx.lineTo(...T(p1)); ctx.stroke();
    }
    glow(ctx, T, s, P, r, effort) {
      ctx.save(); ctx.shadowColor = 'rgba(255,90,31,.9)'; ctx.shadowBlur = 14 * effort;
      for (const [m, w] of this.muscles()) for (const seg of (MUSCLE[m] || [])) {
        const a = (.25 + .75 * effort) * w;
        if (seg[0] === 'thigh') this.paintSeg(ctx, T, s, P.hip, P.knee, seg[1], seg[2], seg[3], seg[4], 1, a);
        if (seg[0] === 'shin') this.paintSeg(ctx, T, s, P.knee, P.ankle, seg[1], seg[2], seg[3], seg[4], 1, a);
        if (seg[0] === 'trunk') this.paintSeg(ctx, T, s, P.hip, P.sh, seg[1], seg[2], seg[3], seg[4], -1, a);
        if (seg[0] === 'neck') this.paintSeg(ctx, T, s, P.sh, P.neck, seg[1], seg[2], seg[3], seg[4], -1, a);
        if (seg[0] === 'glute') {
          const back = mul(upDir(r.trunk + 90), -.07);
          this.paintSeg(ctx, T, s, add(P.hip, back), add(add(P.hip, back), mul(sub(P.knee, P.hip), .25)), 0, 1, 0, .1, 1, a);
        }
      }
      ctx.restore();
    }
    glowArms(ctx, T, s, P, effort) {
      ctx.save(); ctx.shadowColor = 'rgba(255,90,31,.9)'; ctx.shadowBlur = 14 * effort;
      for (const [m, w] of this.muscles()) for (const seg of (MUSCLE[m] || [])) {
        const a = (.25 + .75 * effort) * w;
        if (seg[0] === 'upper') this.paintSeg(ctx, T, s, P.sh, P.elbow, seg[1], seg[2], seg[3], seg[4], 1, a);
        if (seg[0] === 'fore') this.paintSeg(ctx, T, s, P.elbow, P.hand, seg[1], seg[2], seg[3], seg[4], 1, a);
        if (seg[0] === 'delt') this.paintSeg(ctx, T, s, P.sh, add(P.sh, mul(sub(P.elbow, P.sh), .3)), 0, 1, 0, .1, 1, a);
      }
      ctx.restore();
    }
    props(ctx, T, s, P, layer) {
      const steel = '#5B6470', pad = '#2B3038', padHi = '#3A414B';
      const rect = (x0, y0, x1, y1, col) => { const a = T([x0, y1]), b = T([x1, y0]); ctx.fillStyle = col; ctx.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); };
      const line = (a, b, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...T(a)); ctx.lineTo(...T(b)); ctx.stroke(); };
      const disc = (p, r, col, ring) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(...T(p), r * s, 0, 7); ctx.fill(); if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = Math.max(1, r * s * .18); ctx.stroke(); } };
      for (const p of this.ex.props) {
        const at = p.at ? P[p.at] : null;
        if (layer === 'back') {
          if (p.t === 'mat') rect(-1.2, 0, 1.0, .015, '#3A414B');
          if (p.t === 'bench' || p.t === 'box') { rect(p.x0, p.y - .07, p.x1, p.y, padHi); if (p.t === 'box') rect(p.x0, 0, p.x1, p.y - .07, pad); else { line([p.x0 + .08, p.y - .07], [p.x0 + .08, 0], 4, steel); line([p.x1 - .08, p.y - .07], [p.x1 - .08, 0], 4, steel); } }
          if (p.t === 'seat' || p.t === 'recline') { rect(p.x0, p.y - .06, p.x1, p.y, padHi); line([(p.x0 + p.x1) / 2, p.y - .06], [(p.x0 + p.x1) / 2, 0], 5, steel); if (p.back) line([p.x0 + .02, p.y], p.back, .09 * s, padHi); }
          if (p.t === 'rail') { line([p.x0, p.y], [p.x1, p.y], 6, steel); if (p.legs) { line([p.x0 + .05, p.y], [p.x0 + .05, 0], 4, steel); line([p.x1 - .05, p.y], [p.x1 - .05, 0], 4, steel); } }
          if (p.t === 'pullbar') { line([p.x - .5, p.y], [p.x + .5, p.y], 6, steel); line([p.x - .5, p.y], [p.x - .5, p.y + .15], 4, steel); }
          if (p.t === 'thighpad') disc([p.x, p.y], .06, padHi);
          if (p.t === 'preacher') line([p.x - .18, p.y - .22], [p.x + .1, p.y + .02], .1 * s, padHi);
          if (p.t === 'hyper') { line([p.x - .05, p.y - .02], [p.x + .12, p.y + .04], .12 * s, padHi); line([p.x, p.y - .06], [p.x - .2, 0], 5, steel); }
          if (p.t === 'cable') { const f = p.from_; disc(f, .05, steel); line(f, at, 1.5, '#C9CED6'); }
          if (p.t === 'footplate') { const c0 = at || [p.x, p.y], a = rad(p.ang), d = [Math.cos(a) * .2, Math.sin(a) * .2]; line(sub(c0, mul(d, .3)), add(c0, d), .05 * s, steel); }
        } else {
          if (p.t === 'bar') { disc(at, p.r, '#1A1D22', '#6B7480'); disc(at, p.r * .8, '#23272E', '#3A414B'); disc(at, p.r * .42, '#1A1D22', '#4A525E'); disc(at, .03, '#C9CED6', '#8A94A3'); }
          if (p.t === 'db') { if (p.up) { line(add(at, [0, .07]), add(at, [0, -.07]), Math.max(2, .02 * s), '#8A94A3'); for (const dy of [.075, -.075]) { disc(add(at, [0, dy]), .055, '#1A1D22', '#6B7480'); disc(add(at, [0, dy]), .03, '#2A2F36'); } } else { disc(at, .07, '#1A1D22', '#6B7480'); disc(at, .045, '#2A2F36', '#3A414B'); disc(at, .015, '#8A94A3'); } }
          if (p.t === 'kb') { const k = kbAt(at, P[p.at === 'hand2' ? 'elbow2' : 'elbow'], p); const hc = add(k.h, mul(sub(k.c, k.h), .42)); ctx.strokeStyle = '#A3ACB8'; ctx.lineWidth = Math.max(2, .016 * s); ctx.beginPath(); ctx.arc(...T(hc), .045 * s, 0, 7); ctx.stroke(); disc(k.c, .085, '#2A2F36', '#A3ACB8'); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(...T(add(k.c, [-.025, .03])), .03 * s, 0, 7); ctx.fill(); }
          if (p.t === 'handle') disc(at, .035, steel);
          if (p.t === 'roll') disc(add(at, [0, .0]), .055, padHi);
          if (p.t === 'cable') { if (p.handle === 'bar') line(add(at, [-.08, 0]), add(at, [.08, 0]), 5, steel); else disc(at, .03, steel); }
        }
      }
    }
    // 3/4 view: the same pose with left/right width added, seen from the front corner
    draw3d(ctx, W, H, P, ph) {
      const ex = this.ex, id = ex.id, Z = Object.assign({ hip: .1, ank: .13, sh: .19, hand: null, elOut: .03 }, Z3[id] || {});
      const handZ = Z.hand != null ? Z.hand : .21, A = rad(52), E = .2;
      const pt = (p, z) => [p[0], p[1], z];
      const J = {};
      for (const [s, sg] of [['', 1], ['2', -1]]) {
        J['hip' + s] = pt(P.hip, Z.hip * sg); J['knee' + s] = pt(P['knee' + s], (Z.knee != null ? Z.knee : Z.ank) * sg); J['ankle' + s] = pt(P['ankle' + s], Z.ank * sg); J['toe' + s] = pt(P['toe' + s], (Z.ank + .02) * sg);
        J['sh' + s] = pt(P.sh, Z.sh * sg); J['hand' + s] = pt(P['hand' + s], handZ * sg); J['elbow' + s] = pt(P['elbow' + s], ((Z.sh + handZ) / 2 + Z.elOut) * sg);
      }
      J.neck = pt(P.neck, 0); J.head = pt(P.head, 0); J.pelvis = pt(P.hip, 0); J.chest = pt(P.sh, 0);
      const proj = q => { const depth = q[0] * Math.sin(A) + q[2] * Math.cos(A); return [q[0] * Math.cos(A) - q[2] * Math.sin(A), q[1] - depth * E, depth]; };
      if (!this.box3) {
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (const k of ex.keys) { const Q = solve(k); for (const v of Object.values(Q)) for (const z of [-.45, .45]) { const p = proj([v[0], v[1], z]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } }
        for (const p of ex.props) for (const [x, y] of [[p.x0, p.y], [p.x1, p.y], [p.x, p.y], p.from_ || [null, null]]) if (x != null) for (const z of [-.3, .3]) { const q = proj([x, y, z]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
        this.box3 = { x0: x0 - .15, x1: x1 + .15, y0: Math.min(y0, -.2), y1: y1 + .15 };
      }
      const b = this.box3, s = Math.min((W - 16) / (b.x1 - b.x0), (H - 16) / (b.y1 - b.y0)), ox = W / 2 - (b.x0 + b.x1) / 2 * s, oy = H / 2 + (b.y0 + b.y1) / 2 * s;
      const T = q => { const p = proj(q); return [ox + p[0] * s, oy - p[1] * s]; };
      // floor
      ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.beginPath(); [[-1.2, -.5], [1.2, -.5], [1.2, .5], [-1.2, .5]].forEach(([x, z], i) => { const p = T([x, 0, z]); i ? ctx.lineTo(...p) : ctx.moveTo(...p); }); ctx.fill();
      { const sc = T([P.hip[0], 0, 0]); ctx.save(); ctx.translate(...sc); ctx.scale(1, .3); const g = ctx.createRadialGradient(0, 0, 1, 0, 0, .45 * s); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, .45 * s, 0, 7); ctx.fill(); ctx.restore(); }
      const steel = '#5B6470', pad = '#3A414B', dark = '#1A1D22';
      const poly = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach((q, i) => { const p = T(q); i ? ctx.lineTo(...p) : ctx.moveTo(...p); }); ctx.closePath(); ctx.fill(); };
      const ln = (a, c, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...T(a)); ctx.lineTo(...T(c)); ctx.stroke(); };
      const disc = (q, r, col, ring) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(...T(q), r * s, 0, 7); ctx.fill(); if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = Math.max(1, r * s * .18); ctx.stroke(); } };
      const box = (x0, x1, y0, y1, z, col) => { poly([[x0, y1, -z], [x1, y1, -z], [x1, y1, z], [x0, y1, z]], col); poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], dark); poly([[x1, y0, -z], [x1, y0, z], [x1, y1, z], [x1, y1, -z]], '#2B3038'); };
      for (const p of ex.props) {
        if (p.t === 'mat') poly([[-1.2, .01, -.3], [1, .01, -.3], [1, .01, .3], [-1.2, .01, .3]], '#2B3038');
        if (p.t === 'bench' || p.t === 'seat' || p.t === 'recline') box(p.x0, p.x1, p.t === 'bench' ? 0 : p.y - .07, p.y, .17, pad);
        if (p.t === 'box') box(p.x0, p.x1, 0, p.y, .25, pad);
        if ((p.t === 'seat' || p.t === 'recline') && p.back) poly([[p.x0, p.y, -.17], [p.back[0], p.back[1], -.17], [p.back[0], p.back[1], .17], [p.x0, p.y, .17]], pad);
        if (p.t === 'rail') for (const z of [-.27, .27]) ln([p.x0, p.y, z], [p.x1, p.y, z], 5, steel);
        if (p.t === 'pullbar') ln([p.x, p.y, -.6], [p.x, p.y, .6], 6, steel);
        if (p.t === 'cable') for (const h of ['hand', 'hand2']) ln([p.from_[0], p.from_[1], 0], J[h], 1.5, '#C9CED6');
        if (p.t === 'hyper') box(-.08, .12, .85, .95, .18, pad);
        if (p.t === 'thighpad') box(p.x - .1, p.x + .1, p.y - .03, p.y + .03, .2, pad);
        if (p.t === 'preacher') box(p.x - .18, p.x + .08, p.y - .25, p.y, .2, pad);
      }
      // body parts, far to near
      const near = '#EEF1F5', far = '#AEB5BF', parts = [];
      const shapeOf = { thigh: [1.2, .76, [[0, .02, .42]]], shin: [.92, .55, [[0, .022, .3, .3]]], foot: [.8, .55, []], upper: [1.1, .78, [[0, .012, .45]]], fore: [.95, .62, [[0, .008, .25]]], torso: [.92, 1.06, [[0, .02, .8, .26], [0, -.02, .42, .22]]], neck: [1, .85, []], pelvis: [1, 1, []] };
      const seg = (a, c, w, col, kind) => parts.push({ d: (proj(a)[2] + proj(c)[2]) / 2, f: () => { const A2 = T(a), B2 = T(c), sh2 = shapeOf[kind]; if (!sh2) return ln(a, c, w * s, col);
        const d = [B2[0] - A2[0], B2[1] - A2[1]], l = Math.hypot(d[0], d[1]) || 1; limbShape(ctx, A2, B2, w * s * sh2[0], w * s * sh2[1], [-d[1] / l, d[0] / l], sh2[2].map(([sd, sz, at, sp]) => [sd, sz * s, at, sp]), col, col === near); }, a, c, w });
      for (const [s2, col] of [['2', far], ['', near]]) {
        seg(J['hip' + s2], J['knee' + s2], .125, col, 'thigh'); seg(J['knee' + s2], J['ankle' + s2], .1, col, 'shin'); seg(J['ankle' + s2], J['toe' + s2], .065, col, 'foot');
        seg(J['sh' + s2], J['elbow' + s2], .09, col, 'upper'); seg(J['elbow' + s2], J['hand' + s2], .075, col, 'fore');
        parts.push({ d: proj(J['hand' + s2])[2] + .001, f: () => disc(J['hand' + s2], .038, col) });
        parts.push({ d: proj(J['sh' + s2])[2] + .001, f: () => disc(J['sh' + s2], .058, col) });
      }
      seg(J.hip2, J.hip, .14, near, 'pelvis'); seg(J.sh2, J.sh, .15, near); seg(J.pelvis, J.chest, .24, near, 'torso'); seg(J.chest, J.neck, .08, near, 'neck');
      parts.push({ d: proj(J.head)[2], f: () => disc(J.head, .11, near) });
      parts.sort((a, b) => a.d - b.d).forEach(p => p.f());
      // muscle glow on both sides
      const eff = this.o.glow === false ? 0 : ph.effort;
      if (eff) {
        ctx.save(); ctx.shadowColor = 'rgba(255,90,31,.9)'; ctx.shadowBlur = 12 * eff;
        const G = { quads: [['hip', 'knee', .15, .85]], hams: [['hip', 'knee', .15, .8]], adductors: [['hip', 'knee', .1, .5]], glutes: [['hip', 'hip', 0, 1]], calves: [['knee', 'ankle', .1, .55]], biceps: [['sh', 'elbow', .2, .9]], triceps: [['sh', 'elbow', .15, .85]], forearms: [['elbow', 'hand', .05, .7]], delts: [['sh', 'elbow', 0, .28]] };
        const TR = { chest: [.65, .95], abs: [.1, .6], obliques: [.2, .6], serratus: [.55, .78], lats: [.35, .8], upperback: [.7, 1], lowerback: [.05, .4], hipflexors: [0, .2], traps: [.92, 1.1] };
        for (const [m, w] of this.muscles()) {
          const a = (.25 + .75 * eff) * w, col = `rgba(255,${90 + 40 * (1 - a)},40,${a})`;
          if (G[m]) for (const [j1, j2, f0, f1] of G[m]) for (const s2 of ['', '2']) {
            const A1 = J[j1 + s2], A2 = j1 === j2 ? [J[j1 + s2][0], J[j1 + s2][1] - .12, J[j1 + s2][2]] : J[j2 + s2];
            const p0 = A1.map((v, i) => v + (A2[i] - v) * f0), p1 = A1.map((v, i) => v + (A2[i] - v) * f1);
            ln(p0, p1, (m === 'glutes' ? .13 : .06) * s, col);
          }
          if (TR[m]) { const [f0, f1] = TR[m], q0 = J.pelvis.map((v, i) => v + (J.chest[i] - v) * f0), q1 = J.pelvis.map((v, i) => v + (J.chest[i] - v) * f1); ln(q0, q1, (m === 'chest' ? .22 : .14) * s, col); }
        }
        ctx.restore();
      }
      // hand-held props
      for (const p of ex.props) {
        if (p.t === 'bar') { const h1 = J.hand, h2 = J.hand2, c = h1.map((v, i) => (v + h2[i]) / 2), e1 = [c[0], c[1], .62], e2 = [c[0], c[1], -.62]; ln(e2, e1, 4, '#C9CED6'); for (const e of [e1, e2]) disc(e, p.r, dark, '#6B7480'); }
        if (p.t === 'db') for (const h of ['hand', 'hand2']) { const q = J[h]; for (const dz of [-.07, .07]) disc([q[0], q[1], q[2] + dz], .06, dark, '#6B7480'); }
        if (p.t === 'kb') { const hn = p.at || 'hand', h = p.one ? J[hn] : J.hand.map((v, i) => (v + J.hand2[i]) / 2), el = p.one ? J[hn === 'hand2' ? 'elbow2' : 'elbow'] : J.elbow.map((v, i) => (v + J.elbow2[i]) / 2), k = kbAt([h[0], h[1]], [el[0], el[1]], p); const c = [k.c[0], k.c[1], h[2]]; ln(h, [h[0] + (c[0] - h[0]) * .45, h[1] + (c[1] - h[1]) * .45, h[2]], 3, '#6B7480'); disc(c, .085, '#2A2F36', '#A3ACB8'); }
        if (p.t === 'handle') for (const h of ['hand', 'hand2']) disc(J[h], .035, steel);
        if (p.t === 'roll') ln([J.ankle[0], J.ankle[1], -.25], [J.ankle[0], J.ankle[1], .25], .1 * s, pad);
        if (p.t === 'footplate') { const c = p.at ? J.ankle : [p.x, p.y, 0]; poly([[c[0], c[1] - .12, -.3], [c[0] + .05, c[1] + .12, -.3], [c[0] + .05, c[1] + .12, .3], [c[0], c[1] - .12, .3]], steel); }
      }
    }
    drawFront(ctx, T, s, time) {
      const ph = this.o.mix != null ? { mix: this.o.mix, effort: 1 } : phase(this.ex, time, this.o.slow || 1);
      const J = jointsFront(keyAt(this.ex.keys, ph.mix)), P2 = q => [q[2], q[1]], near = '#EEF1F5';
      const limb = (a, b, w) => { const A2 = T(P2(a)), B2 = T(P2(b)), d = [B2[0] - A2[0], B2[1] - A2[1]], l = Math.hypot(d[0], d[1]) || 1; limbShape(ctx, A2, B2, w * 1.1 * s, w * .68 * s, [-d[1] / l, d[0] / l], [[0, .012 * s, .35]], near); };
      for (const sx of ['', '2']) { limb(J['hip' + sx], J['knee' + sx], .12); limb(J['knee' + sx], J['ankle' + sx], .1); }
      { const A2 = T(P2(J.pelvis)), B2 = T(P2(J.chest)), d = [B2[0] - A2[0], B2[1] - A2[1]], l = Math.hypot(d[0], d[1]) || 1; limbShape(ctx, A2, B2, .28 * s, .38 * s, [-d[1] / l, d[0] / l], [[0, -.03 * s, .42, .25], [0, .015 * s, .8, .2]], near); }
      limb(J.chest, J.neck, .08); ctx.fillStyle = near; ctx.beginPath(); ctx.arc(...T(P2(J.head)), L.head * s, 0, 7); ctx.fill();
      const glow = ph.effort && this.o.glow !== false;
      for (const sx of ['', '2']) {
        limb(J['sh' + sx], J['elbow' + sx], .085); limb(J['elbow' + sx], J['hand' + sx], .07);
        if (glow && this.ex.primary.includes('delts')) { ctx.save(); ctx.shadowColor = 'rgba(255,90,31,.9)'; ctx.shadowBlur = 14 * ph.effort; this.paintSeg(ctx, T, s, P2(J['sh' + sx]), P2(J['elbow' + sx]), 0, .5, 0, .11, 1, .3 + .7 * ph.effort); ctx.restore(); }
      }
      for (const p of this.ex.props) if (p.t === 'db' || p.t === 'kb') {
        const pts = p.t === 'db' || p.one ? [J[p.at || 'hand']].concat(p.t === 'db' ? [J.hand2] : []) : [J.hand.map((v, i) => (v + J.hand2[i]) / 2)];
        for (const h of pts) { ctx.fillStyle = '#1A1D22'; ctx.beginPath(); ctx.arc(...T([h[2], h[1] - (p.t === 'kb' ? .1 : 0)]), (p.t === 'kb' ? .08 : .06) * s, 0, 7); ctx.fill(); ctx.strokeStyle = '#6B7480'; ctx.lineWidth = 2; ctx.stroke(); }
      }
      if (glow && this.ex.primary.includes('calves')) { ctx.save(); ctx.shadowColor = 'rgba(255,90,31,.9)'; ctx.shadowBlur = 12; for (const sx of ['', '2']) this.paintSeg(ctx, T, s, P2(J['knee' + sx]), P2(J['ankle' + sx]), .1, .6, 0, .08, 1, .3 + .6 * ph.effort); ctx.restore(); }
    }
  }

  // one animation loop for every visible figure (pauses off-screen and in background tabs)
  const live = new Set();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { const f = e.target._fig; if (!f) return; e.isIntersecting ? live.add(f) : live.delete(f); })) : null;
  let raf = 0;
  const loop = now => { live.forEach(f => { if (f.c.isConnected) f.draw(now); else live.delete(f); }); raf = live.size ? requestAnimationFrame(loop) : 0; };
  // still frames are drawn once; redraw them when the 3D body finishes loading
  const statics = new Set();
  window.addEventListener('body3d-ready', () => statics.forEach(f => f.c.isConnected ? requestAnimationFrame(() => f.draw()) : statics.delete(f)));
  function animate(canvas, ex, opts) {
    const f = new Figure(canvas, ex, opts); canvas._fig = f;
    if (opts && opts.mix != null) { statics.add(f); requestAnimationFrame(() => f.draw()); return f; }
    if (io) io.observe(canvas); else live.add(f);
    const kick = () => { if (!raf && live.size) raf = requestAnimationFrame(loop); };
    setTimeout(kick, 30);
    return f;
  }
  function stop(canvas) { if (io) io.unobserve(canvas); if (canvas._fig) live.delete(canvas._fig); }
  setInterval(() => { if (!raf && live.size) raf = requestAnimationFrame(loop); }, 400);
  // change the figure's body everywhere: moving figures pick it up on their next frame, still ones are redrawn now
  function setBody(sex, save = true) {
    BODY = sex === 'f' ? 'f' : 'm';
    if (save) try { localStorage.setItem('fc:fig', JSON.stringify(BODY)); } catch (e) {}
    statics.forEach(f => f.c.isConnected ? requestAnimationFrame(() => f.draw()) : statics.delete(f));
    if (warmAll) warm(warmAll);
  }
  // test helper: where every body part ends up at a point in the rep (used by the floor check)
  function probe(ex, mix, sex) {
    if (!useGL() || !Body3D.probe) return null;
    const keep = BODY; BODY = sex || BODY;
    try { const f = new Figure(document.createElement('canvas'), ex, {}), { J, fr, mh } = f.pose3(mix, true); return Body3D.probe({ ex, J, front: fr, sex: BODY, mhOpts: mh }); } finally { BODY = keep; }
  }
  function probeWeights(ex, mix, sex) {
    if (!useGL() || !Body3D.probeWeights) return null;
    const keep = BODY; BODY = sex || BODY;
    try { const f = new Figure(document.createElement('canvas'), ex, {}), { P, J, fr, front3, sh, rack, mh } = f.pose3(mix, true); return Body3D.probeWeights({ ex, J, front: fr, mhOpts: mh, kb: f.kbList(P, J, front3, sh, rack), sex: BODY }); } finally { BODY = keep; }
  }
  function probeProps(ex, mix, sex) {
    if (!useGL() || !Body3D.probeProps) return null;
    const keep = BODY; BODY = sex || BODY;
    try { const f = new Figure(document.createElement('canvas'), ex, {}); f.weightFixes(true); const { J, fr, mh } = f.pose3(mix, true); return Body3D.probeProps({ ex, J, front: fr, sex: BODY, fitPoses: f.fitPoses(), mhOpts: mh }); } finally { BODY = keep; }
  }
  // work out (and save) every exercise's weight fixes in idle moments, a few ms at a time, so list previews are right too
  let warmQ = [], warmF = null, warmOn = false, warmAll = null;
  function warm(list) {
    warmAll = list;
    warmQ = mhOn() ? list.slice() : list.filter(ex => ex.props.some(p => p.t === 'bar' || p.t === 'db' || p.t === 'kb'));
    if (warmOn) return; warmOn = true;
    const idle = cb => (window.requestIdleCallback ? requestIdleCallback(cb, { timeout: 500 }) : setTimeout(() => cb({ timeRemaining: () => 10 }), 60));
    const tick = dl => {
      if (!useGL()) { warmOn = false; return; }
      const t0 = performance.now();
      while (performance.now() - t0 < Math.min(12, Math.max(4, dl.timeRemaining ? dl.timeRemaining() : 10))) {
        if (!warmF) { const ex = warmQ.shift(); if (!ex) { warmOn = false; return; } warmF = new Figure(document.createElement('canvas'), ex, { big: true }); }
        if (mhOn() ? warmF.mhFixes() : warmF.weightFixes()) warmF = null;
      }
      idle(tick);
    };
    idle(tick);
  }
  window.addEventListener('body3d-ready', () => { if (warmQ.length && !warmOn) warm(warmQ); });
  loadShipped();
  window.FormFigure = { animate, stop, solve, MUSCLE, setBody, body: () => BODY, probe, probeProps, probeWeights, warm, _Figure: Figure,
    fixesReady: () => loadShipped(), _fixes: () => ({ mh: MH_VER, wf: WF_VER, mhf: Object.fromEntries(MHF), wff: Object.fromEntries(WF) }) };
})();
