// Animated mannequin for exercise demos. Mirrors build/rig2d.py (same lengths, same IK).
// Side view: metres, floor y=0, figure faces +x. Front view: abduction/spread angles.
(function () {
  const L = { thigh: .44, shin: .44, trunk: .52, neck: .09, head: .11, upper: .30, fore: .28, foot: .19 };
  const rad = d => d * Math.PI / 180;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k], len = a => Math.hypot(a[0], a[1]);
  const downDir = d => [Math.sin(rad(d)), -Math.cos(rad(d))], upDir = d => [Math.sin(rad(d)), Math.cos(rad(d))];

  function ik(root, target, l1, l2, hint) {
    const d = sub(target, root); let dist = Math.max(1e-6, len(d)); const reach = l1 + l2;
    if (dist >= reach * 0.9999) return [add(root, mul(d, l1 / dist)), add(root, mul(d, reach / dist))];
    dist = Math.max(dist, Math.abs(l1 - l2) + 1e-4);
    const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const u = mul(d, 1 / len(d)), base = add(root, mul(u, a));
    let p = [-u[1], u[0]]; if (p[0] * hint[0] + p[1] * hint[1] < 0) p = mul(p, -1);
    return [add(base, mul(p, h)), target];
  }

  function solve(r) {
    const P = { hip: r.hip }, sh = add(r.hip, mul(upDir(r.trunk), L.trunk)); P.sh = sh;
    const nd = upDir(r.trunk + (r.nod || 0) * .6);
    P.neck = add(sh, mul(nd, L.neck)); P.head = add(P.neck, mul(nd, L.head));
    for (const s of ['', '2']) {
      const [kn, an] = ik(r.hip, r['ankle' + s], L.thigh, L.shin, r['knee' + s]);
      P['knee' + s] = kn; P['ankle' + s] = an;
      const f = rad(r['foot' + s]); P['toe' + s] = add(an, mul([Math.cos(f), Math.sin(f)], L.foot));
      let el, hd;
      if (r['hand' + s]) [el, hd] = ik(sh, r['hand' + s], L.upper, L.fore, r['elbow' + s]);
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
  // pose at mix 0..1 through 2 or more keyframes, in order
  function keyAt(keys, mix) {
    if (keys.length <= 2) return lerpObj(keys[0], keys[1], mix);
    const x = Math.max(0, Math.min(1, mix)) * (keys.length - 1), i = Math.min(keys.length - 2, Math.floor(x));
    return lerpObj(keys[i], keys[i + 1], x - i);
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
    squat: { hand: .42, ank: .2, knee: .22 }, 'bw-squat': { hand: .16, ank: .2, knee: .22 }, 'goblet-squat': { hand: .05, ank: .2, knee: .22, elOut: .06 }, 'front-squat': { hand: .22, ank: .18, knee: .2, elOut: .06 },
    lunge: { ank: .11 }, 'split-squat': { ank: .11 }, 'step-up': { ank: .12 }, rdl: { hand: .24 }, deadlift: { hand: .25, ank: .13 }, 'hip-thrust': { hand: .3, ank: .16 }, 'glute-bridge': { hand: .24, ank: .14 },
    'leg-press': { hand: .24, ank: .16 }, pushup: { hand: .26, ank: .08, elOut: .06 }, 'bench-press': { hand: .38, ank: .25, elOut: .08 }, 'incline-press': { hand: .3, ank: .25, elOut: .08 }, 'db-bench': { hand: .3, ank: .25, elOut: .08 },
    'chest-press': { hand: .25, elOut: .08 }, dips: { hand: .27, ank: .05, knee: .06 }, pullup: { hand: .4, ank: .07, elOut: .1 }, chinup: { hand: .22, ank: .07, elOut: .05 }, 'lat-pulldown': { hand: .42, elOut: .1 },
    'cable-row': { hand: .08, ank: .14 }, 'bent-row': { hand: .3 }, 'face-pull': { hand: .24, elOut: .1 }, 'back-ext': { hand: .1, ank: .12 }, ohp: { hand: .27, elOut: .06 }, 'db-press': { hand: .3, elOut: .08 }, 'shoulder-press-m': { hand: .3, elOut: .08 },
    'front-raise': { hand: .2 }, curl: { hand: .22 }, 'hammer-curl': { hand: .22 }, 'preacher-curl': { hand: .2 }, pushdown: { hand: .1 }, skullcrusher: { hand: .14 }, 'oh-ext': { hand: .05, elOut: .04 }, 'bench-dip': { hand: .22, ank: .14 },
    plank: { hand: .12, ank: .1 }, crunch: { hand: .12, ank: .14 }, 'leg-raise': { hand: .4, ank: .08 }, 'dead-bug': { hand: .19, ank: .12 }, 'mountain-climber': { hand: .26, ank: .1 }, 'kb-swing': { hand: .03, ank: .2 }, 'kb-deadlift': { hand: .03, ank: .16 }, 'kb-sumo-deadlift': { hand: .03, ank: .32, knee: .34 }, 'kb-suitcase-deadlift': { hand: .24 }, 'kb-single-leg-rdl': { hand: .04, ank: .1 },
    'kb-swing-1arm': { hand: .05, ank: .2 }, 'kb-american-swing': { hand: .04, ank: .2, elOut: .04 }, 'kb-clean': { hand: .12, ank: .18 }, 'kb-snatch': { hand: .16, ank: .18 }, 'kb-high-pull': { hand: .04, ank: .3, knee: .3, elOut: .16 },
    'kb-press': { hand: .16, elOut: .05 }, 'kb-bottoms-up-press': { hand: .16, elOut: .05 }, 'kb-push-press': { hand: .16, elOut: .05 }, 'kb-clean-press': { hand: .16, ank: .18, elOut: .05 }, 'kb-floor-press': { hand: .26, ank: .14 },
    'kb-goblet-squat': { hand: .05, ank: .2, knee: .22, elOut: .06 }, 'kb-front-squat': { hand: .14, ank: .2, knee: .22 }, 'kb-thruster': { hand: .14, ank: .2, knee: .22 }, 'kb-racked-lunge': { hand: .14, ank: .11 },
    'kb-row': { hand: .2, ank: .16 }, 'kb-gorilla-row': { hand: .12, ank: .32, knee: .3 }, 'kb-renegade-row': { hand: .2, ank: .22 }, 'kb-halo': { hand: .05, elOut: .12 }, 'kb-windmill': { hand: .2, ank: .22 },
    'kb-turkish-get-up': { hand: .2, ank: .14 }, 'kb-suitcase-carry': { hand: .24, ank: .1 }, 'kb-curl': { hand: .05 }, 'kb-oh-ext': { hand: .05, elOut: .06 }, 'calf-raise': { hand: .21, ank: .12 },
  };
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  class Figure {
    constructor(canvas, ex, opts = {}) {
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
      if (this.ex.view === 'front') return this.drawFront(ctx, T, s, time);
      const { ph, r } = this.pose(time), P = solve(r);
      if (this.o.onPhase && ph.dir !== this._dir) { this._dir = ph.dir; this.o.onPhase(ph.dir); }
      if (this.o.view3d) return this.draw3d(ctx, W, H, P, ph);
      const glow = this.o.glow !== false ? ph.effort : 0;
      this.props(ctx, T, s, P, 'back');
      const limb = (a, b, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...T(a)); ctx.lineTo(...T(b)); ctx.stroke(); };
      const far = '#8F97A3', near = '#EEF1F5';
      limb(P.hip, P.knee2, .12, far); limb(P.knee2, P.ankle2, .095, far); limb(P.ankle2, P.toe2, .06, far);
      limb(P.sh, P.elbow2, .085, far); limb(P.elbow2, P.hand2, .07, far);
      limb(P.hip, P.sh, .2, near); limb(P.sh, P.neck, .08, near);
      ctx.fillStyle = near; ctx.beginPath(); ctx.arc(...T(P.head), L.head * s, 0, 7); ctx.fill();
      limb(P.hip, P.knee, .125, near); limb(P.knee, P.ankle, .1, near); limb(P.ankle, P.toe, .065, near);
      if (glow) this.glow(ctx, T, s, P, r, glow);
      limb(P.sh, P.elbow, .09, near); limb(P.elbow, P.hand, .075, near);
      if (glow) this.glowArms(ctx, T, s, P, glow);
      this.props(ctx, T, s, P, 'front');
      if (this.o.labels) this.labels(ctx, T, s, P, r, W);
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
          if (p.t === 'bar') { disc(at, p.r, '#1A1D22', '#6B7480'); disc(at, .025, '#C9CED6'); }
          if (p.t === 'db') { if (p.up) { disc(add(at, [0, .07]), .055, '#1A1D22', '#6B7480'); disc(add(at, [0, -.07]), .055, '#1A1D22', '#6B7480'); } else disc(at, .07, '#1A1D22', '#6B7480'); }
          if (p.t === 'kb') { const k = kbAt(at, P[p.at === 'hand2' ? 'elbow2' : 'elbow'], p); line(k.h, add(k.h, mul(sub(k.c, k.h), .45)), Math.max(2, .022 * s), '#6B7480'); disc(k.c, .085, '#2A2F36', '#A3ACB8'); }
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
      const seg = (a, c, w, col) => parts.push({ d: (proj(a)[2] + proj(c)[2]) / 2, f: () => ln(a, c, w * s, col), a, c, w });
      for (const [s2, col] of [['2', far], ['', near]]) {
        seg(J['hip' + s2], J['knee' + s2], .125, col); seg(J['knee' + s2], J['ankle' + s2], .1, col); seg(J['ankle' + s2], J['toe' + s2], .065, col);
        seg(J['sh' + s2], J['elbow' + s2], .09, col); seg(J['elbow' + s2], J['hand' + s2], .075, col);
      }
      seg(J.hip2, J.hip, .14, near); seg(J.sh2, J.sh, .15, near); seg(J.pelvis, J.chest, .24, near); seg(J.chest, J.neck, .08, near);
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
      const k = keyAt(this.ex.keys, ph.mix);
      const legLen = L.thigh + L.shin, sp = rad(k.spread), hipY = .08 + legLen * Math.cos(sp);
      const hipW = .1, shW = .19, near = '#EEF1F5';
      const limb = (a, b, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...T(a)); ctx.lineTo(...T(b)); ctx.stroke(); };
      const sh = [0, hipY + L.trunk];
      for (const sg of [-1, 1]) {
        const h = [sg * hipW, hipY]; limb(h, [sg * (hipW + legLen * Math.sin(sp)), .08], .12, near);
      }
      limb([0, hipY], sh, .3, near);
      ctx.fillStyle = near; ctx.beginPath(); ctx.arc(...T([0, sh[1] + L.neck + L.head]), L.head * s, 0, 7); ctx.fill();
      limb(sh, [0, sh[1] + L.neck], .08, near);
      const ab = rad(k.abd), arm = L.upper + L.fore;
      for (const sg of [-1, 1]) {
        const s0 = [sg * shW, sh[1] - .02], hand = add(s0, [sg * Math.sin(ab) * arm, -Math.cos(ab) * arm]);
        limb(s0, hand, .085, near);
        if (ph.effort && this.o.glow !== false && this.ex.primary.includes('delts')) {
          ctx.save(); ctx.shadowColor = 'rgba(255,90,31,.9)'; ctx.shadowBlur = 14 * ph.effort;
          this.paintSeg(ctx, T, s, s0, add(s0, mul(sub(hand, s0), .28)), 0, 1, 0, .11, 1, .3 + .7 * ph.effort); ctx.restore();
        }
        if (this.ex.props.some(p => p.t === 'db')) { ctx.fillStyle = '#1A1D22'; ctx.beginPath(); ctx.arc(...T(hand), .06 * s, 0, 7); ctx.fill(); ctx.strokeStyle = '#6B7480'; ctx.lineWidth = 2; ctx.stroke(); }
      }
      if (ph.effort && this.o.glow !== false && this.ex.primary.includes('calves')) {
        ctx.save(); ctx.shadowColor = 'rgba(255,90,31,.9)'; ctx.shadowBlur = 12;
        for (const sg of [-1, 1]) { const h = [sg * hipW, hipY], f = [sg * (hipW + legLen * Math.sin(sp)), .08]; this.paintSeg(ctx, T, s, h, f, .62, .9, 0, .08, 1, .3 + .6 * ph.effort); }
        ctx.restore();
      }
    }
  }

  // one animation loop for every visible figure (pauses off-screen and in background tabs)
  const live = new Set();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { const f = e.target._fig; if (!f) return; e.isIntersecting ? live.add(f) : live.delete(f); })) : null;
  let raf = 0;
  const loop = now => { live.forEach(f => { if (f.c.isConnected) f.draw(now); else live.delete(f); }); raf = live.size ? requestAnimationFrame(loop) : 0; };
  function animate(canvas, ex, opts) {
    const f = new Figure(canvas, ex, opts); canvas._fig = f;
    if (opts && opts.mix != null) { requestAnimationFrame(() => f.draw()); return f; }
    if (io) io.observe(canvas); else live.add(f);
    const kick = () => { if (!raf && live.size) raf = requestAnimationFrame(loop); };
    setTimeout(kick, 30);
    return f;
  }
  function stop(canvas) { if (io) io.unobserve(canvas); if (canvas._fig) live.delete(canvas._fig); }
  setInterval(() => { if (!raf && live.size) raf = requestAnimationFrame(loop); }, 400);
  window.FormFigure = { animate, stop, solve, MUSCLE };
})();
