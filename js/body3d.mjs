// MuscleSire 3D body: a smooth, lit human mannequin drawn with three.js (MIT), posed from the app's own skeleton.
// One shared WebGL renderer draws every figure, then each frame is copied into that figure's 2D canvas.
// World units are metres, floor at y = 0, the figure faces +x, +z is the figure's near (left-of-screen in side view) side.
import { Box3,
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, Float32BufferAttribute, SphereGeometry, CylinderGeometry,
  BoxGeometry, TorusGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight,
  Vector3, Vector4, MeshPhysicalMaterial, Matrix4, Quaternion, CanvasTexture, AdditiveBlending, ACESFilmicToneMapping, SRGBColorSpace, DoubleSide,
} from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';

const MAX = 1024;
let renderer = null, ok = null, scene, cam, body, propCache = new Map(), propRoot, floor, shadow;
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const P3 = a => V(a[0], a[1], a[2] || 0);

// ---------- materials
const SKIN = { color: 0xeceef2, roughness: .48, metalness: 0, sheen: .6, sheenRoughness: .5, sheenColor: 0xffffff, clearcoat: .12, clearcoatRoughness: .6 };
const skin = new MeshPhysicalMaterial(SKIN);
const skinFar = new MeshPhysicalMaterial({ ...SKIN, color: 0xcfd3da });
// skin that can glow: muscle weights are painted into the surface (soft edges), intensities set per frame
function glowSkin(base) {
  const m = base.clone(); m.userData.uA = new Vector4(); m.userData.uB = new Vector4();
  m.onBeforeCompile = sh => {
    sh.uniforms.uA = { value: m.userData.uA }; sh.uniforms.uB = { value: m.userData.uB };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mA; attribute vec4 mB; varying vec4 vA; varying vec4 vB;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = mA; vB = mB;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uA; uniform vec4 uB; varying vec4 vA; varying vec4 vB;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat mg = clamp(dot(vA, uA) + dot(vB, uB), 0., 1.); mg = mg * mg * (3. - 2. * mg);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .17, .03), mg * .92);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.55, .1, .0) * mg * .35;');
  };
  m.customProgramCacheKey = () => 'ms-glow';
  return m;
}
const iron = new MeshStandardMaterial({ color: 0x2a2f36, roughness: .38, metalness: .65 });
const ironLite = new MeshStandardMaterial({ color: 0x59616c, roughness: .35, metalness: .7 });
const chrome = new MeshStandardMaterial({ color: 0xc9ced6, roughness: .22, metalness: .9 });
const pad = new MeshStandardMaterial({ color: 0x3a414b, roughness: .8, metalness: .05 });
const padDark = new MeshStandardMaterial({ color: 0x262b33, roughness: .85 });
const steel = new MeshStandardMaterial({ color: 0x5b6470, roughness: .4, metalness: .7 });
const eyeMat = new MeshStandardMaterial({ color: 0x3a3f47, roughness: .6 });
const hair = new MeshStandardMaterial({ color: 0x4a3a33, roughness: .55, metalness: .05 });

// ---------- a limb or trunk section along +Y (0..1), elliptical cross-section with front (+X) and back bulges.
// prof(t) -> [rx, rz, front, back]: radii (m) and extra front / back depth (m)
function section(prof, rows = 18, cols = 28, phi0 = 0, phi1 = Math.PI * 2, t0 = 0, t1 = 1, grow = 0, mask = null, disp = null) {
  const pos = [], idx = [], mA = [], mB = [];
  for (let i = 0; i <= rows; i++) {
    const t = t0 + (t1 - t0) * i / rows, [rx, rz, fr, bk] = prof(t);
    for (let j = 0; j <= cols; j++) {
      const ph = phi0 + (phi1 - phi0) * j / cols, c = Math.cos(ph), s = Math.sin(ph);
      let px = c > 0 ? c * (rx + grow) + fr * c * c : c * (rx + grow) - bk * c * c, pz = s * (rz + grow);
      if (disp) { const r0 = Math.hypot(px, pz) || 1e-6, k = 1 + disp(t, ph) / r0; px *= k; pz *= k; }
      pos.push(px, t, pz);
      if (mask) { const w = mask(t, ph); mA.push(w[0] || 0, w[1] || 0, w[2] || 0, w[3] || 0); mB.push(w[4] || 0, w[5] || 0, w[6] || 0, w[7] || 0); }
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + cols + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (mask) { g.setAttribute('mA', new Float32BufferAttribute(mA, 4)); g.setAttribute('mB', new Float32BufferAttribute(mB, 4)); }
  return g;
}
const bump = (t, c, w = .34) => Math.max(0, 1 - ((t - c) / w) ** 2);
const lerp = (a, b, t) => a + (b - a) * t;

// body part profiles (radii in metres)
// F = 1 for the female body, 0 for the male body
const makeProf = (F = 0) => ({
  thigh: t => [lerp(.078 + .004 * F, .052 - .003 * F, t) + .012 * bump(t, .4), lerp(.08 + .006 * F, .055 - .004 * F, t), .018 * bump(t, .42), (.012 + .004 * F) * bump(t, .35)],
  shin: t => { const k = 1 - .08 * F; return [lerp(.05, .034, t) * k, lerp(.052, .036, t) * k, .004 * bump(t, .2), .026 * k * bump(t, .28, .3)]; },
  upper: t => { const k = 1 - .16 * F; return [(lerp(.05, .038, t) + .004 * bump(t, .5)) * k, lerp(.052, .04, t) * k, .012 * k * bump(t, .58), .014 * k * bump(t, .4)]; },
  fore: t => { const k = 1 - .14 * F; return [(lerp(.04, .026, t) + .006 * bump(t, .22, .3)) * k, lerp(.042, .03, t) * k, 0, .004 * k * bump(t, .25)]; },
  neck: t => { const fl = 1 + 1.1 * Math.max(0, .45 - t) ** 2 / .2025 * .55; return [(.045 - .006 * F) * fl, (.05 - .008 * F) * (1 + (fl - 1) * 1.6), 0, .006 * Math.max(0, .5 - t)]; },
  // torso from the hip centre (t=0) to the shoulder centre (t=1): depth (x) and width (z, to each side)
  torso: t => { const close = t < -.02 ? Math.sqrt(Math.max(0, 1 - ((t + .02) / .2) ** 2)) : t > .98 ? Math.sqrt(Math.max(0, 1 - ((t - .98) / .085) ** 2)) : 1;   /* closed dome at both ends: no opening round the neck */
    const tt = Math.max(0, t);
    return [(lerp(.1 - .004 * F, .095 - .012 * F, tt) - .012 * bump(t, .42, .2) + (.012 - .004 * F) * bump(t, .82, .22)) * close,
      (lerp(.16 + .016 * F, .19 - .026 * F, tt) - (.028 + .01 * F) * bump(t, .42, .22) + (.02 - .008 * F) * bump(t, .9, .15)) * close,
      ((.026 - .014 * F) * bump(t, .8, .22) + .006 * bump(t, .28, .16)) * close, ((.018 - .004 * F) * bump(t, .74, .26) + .01 * F * bump(t, .02, .2)) * close]; },
});
// where each muscle sits on each part: channel -> [muscle, t0, t1, angle centre (0 front, PI back, +-PI/2 sides), half width]
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const angd = (a, b) => { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
const CH = {
  thigh: [['quads', .08, .9, .35, 1.95], ['hams', .1, .86, Math.PI - .2, 1.85], ['adductors', .06, .55, Math.PI / 2, .8, 2], ['hipflexors', -.05, .22, 0, 1.3]],
  shin: [['calves', .04, .62, Math.PI - .3, 1.9]],
  upper: [['biceps', .14, .92, .2, 1.75], ['triceps', .08, .9, Math.PI - .2, 1.8], ['delts', -.1, .24, 0, 3.2]],
  fore: [['forearms', 0, .78, 0, 3.2]],
  torso: [['chest', .62, .96, 0, 1.55], ['abs', .08, .64, 0, 1.0], ['obliques', .14, .64, Math.PI / 2, 1.0, 2], ['lats', .34, .84, Math.PI, 2.2],
    ['upperback', .66, 1.02, Math.PI, 1.5], ['lowerback', 0, .44, Math.PI, 1.0], ['glutes', -.2, .16, Math.PI, 1.6], ['serratus', .5, .78, Math.PI / 2, .7, 2]],
  neck: [['traps', -.2, 1.1, Math.PI, 2.0]],
};
// ---------- muscle shapes sculpted into the surface: gaussian bellies and grooves
const G2 = (t, ph, tc, pc, st, sp) => Math.exp(-(((t - tc) / st) ** 2) - ((angd(ph, pc) / sp) ** 2));
function reliefFn(part, inner = 1, F = 0) {
  const I = inner * Math.PI / 2, O = -I, m = 1 - .55 * F;   // m: how defined the muscles are   // angle of the inner / outer side of a limb
  if (part === 'torso') return (t, ph) => {
    let d = 0;
    for (const sd of [-1, 1]) {
      d += F ? .033 * G2(t, ph, .73, .43 * sd, .075, .34) + .006 * G2(t, ph, .84, .5 * sd, .08, .45)   // breasts
             : .02 * G2(t, ph, .8, .5 * sd, .085, .42);                  // pecs
      for (const tc of [.24, .35, .46]) d += .0075 * m * G2(t, ph, tc, .17 * sd, .045, .1);   // ab blocks
      d += .009 * m * G2(t, ph, .3, 1.2 * sd, .12, .32);                 // obliques
      d += .018 * m * G2(t, ph, .66, 2.1 * sd, .13, .34);                // lats (the V)
      d += .011 * m * G2(t, ph, .26, Math.PI + .17 * sd, .16, .09);      // spinal erectors
      d += (.024 + .01 * F) * G2(t, ph, -.03, Math.PI + .5 * sd, .14, .6) * (t < -.02 ? Math.sqrt(Math.max(0, 1 - ((t + .02) / .2) ** 2)) : 1);   // glutes, low and rounding into the thigh
    }
    d -= .006 * m * G2(t, ph, .45, 0, .2, .06) + .005 * (1 - F) * G2(t, ph, .82, 0, .1, .07);   // midline of the abs, sternum
    d -= .006 * m * G2(t, ph, .5, Math.PI, .3, .07);                         // spine groove
    d += .012 * m * G2(t, ph, .97, Math.PI, .06, .7);                        // traps
    return d;
  };
  const L = limbRelief(part, I, O); return L && ((t, ph) => L(t, ph) * (part === 'thigh' ? .5 + .5 * m : m));
}
function limbRelief(part, I, O) {
  if (part === 'thigh') return (t, ph) => .014 * G2(t, ph, .06, Math.PI, .12, .9) + .01 * G2(t, ph, .48, 0, .3, .35) + .014 * G2(t, ph, .45, O * .62, .28, .42) + .016 * G2(t, ph, .8, I * .5, .1, .34)
    + .012 * G2(t, ph, .45, Math.PI + O * .25, .28, .34) + .01 * G2(t, ph, .45, Math.PI + I * .25, .28, .3) + .01 * G2(t, ph, .28, I * 1.05, .18, .4)
    - .004 * G2(t, ph, .5, Math.PI, .3, .06);
  if (part === 'shin') return (t, ph) => .02 * G2(t, ph, .3, Math.PI + I * .4, .13, .32) + .017 * G2(t, ph, .26, Math.PI + O * .38, .13, .3) + .005 * G2(t, ph, .38, O * .25, .25, .22);
  if (part === 'upper') return (t, ph) => .013 * G2(t, ph, .6, 0, .2, .48) + .012 * G2(t, ph, .42, Math.PI + .35, .22, .34) + .011 * G2(t, ph, .4, Math.PI - .35, .22, .34) + .01 * G2(t, ph, .06, 0, .12, 3);
  if (part === 'fore') return (t, ph) => .009 * G2(t, ph, .2, .6, .16, .5) + .006 * G2(t, ph, .25, -1.2, .2, .5);
  return null;
}
function maskFn(part) {
  const chs = CH[part]; if (!chs) return null;
  return (t, ph) => chs.map(([, t0, t1, c, hw, mirror]) => {
    const band = sstep(t0 - .07, t0 + .07, t) * (1 - sstep(t1 - .07, t1 + .07, t));
    let d = angd(ph, c); if (mirror) d = Math.min(d, angd(ph, -c));
    return band * (1 - sstep(hw * .5, hw, d));
  });
}

// ---------- orient a unit (+Y, length 1) part from a to b with its +X facing `front`
const _m = new Matrix4(), _x = V(), _y = V(), _z = V();
function place(mesh, a, b, front, scaleY = true) {
  _y.subVectors(b, a); const len = _y.length() || 1e-6; _y.divideScalar(len);
  _x.copy(front).addScaledVector(_y, -front.dot(_y)); if (_x.lengthSq() < 1e-8) _x.set(1, 0, 0).addScaledVector(_y, -_y.x);
  _x.normalize(); _z.crossVectors(_x, _y).normalize();
  _m.makeBasis(_x, _y, _z); mesh.quaternion.setFromRotationMatrix(_m); mesh.position.copy(a);
  if (scaleY) mesh.scale.set(1, len, 1);
}

// ---------- build the body once
function buildBody(F = 0) {
  const g = new Group(), M = {}, PROF = makeProf(F);
  const part = (name, geo, mat) => { const m = new Mesh(geo, mat); g.add(m); M[name] = m; return m; };
  for (const s of ['', '2']) {
    const mat = s ? skinFar : skin, G = () => glowSkin(mat), inn = s ? -1 : 1;
    part('thigh' + s, section(PROF.thigh, 36, 44, 0, Math.PI * 2, 0, 1, 0, maskFn('thigh'), reliefFn('thigh', inn, F)), G()); part('shin' + s, section(PROF.shin, 30, 36, 0, Math.PI * 2, 0, 1, 0, maskFn('shin'), reliefFn('shin', inn, F)), G());
    part('upper' + s, section(PROF.upper, 30, 36, 0, Math.PI * 2, 0, 1, 0, maskFn('upper'), reliefFn('upper', inn, F)), G()); part('fore' + s, section(PROF.fore, 22, 30, 0, Math.PI * 2, 0, 1, 0, maskFn('fore'), reliefFn('fore', inn, F)), G());
    part('knee' + s, new SphereGeometry(.054 - .005 * F, 20, 14), mat); part('ankleB' + s, new SphereGeometry(.036 - .003 * F, 16, 12), mat);
    part('elbow' + s, new SphereGeometry(.04 - .007 * F, 18, 12), mat); part('wrist' + s, new SphereGeometry(.028 - .004 * F, 14, 10), mat);
    { const dg = new SphereGeometry(.062 - .012 * F, 24, 18), n = dg.attributes.position.count; dg.setAttribute('mA', new Float32BufferAttribute(new Array(n * 4).fill(0).map((_, i) => i % 4 === 0 ? 1 : 0), 4)); dg.setAttribute('mB', new Float32BufferAttribute(new Array(n * 4).fill(0), 4)); part('delt' + s, dg, G()); } part('hipB' + s, new SphereGeometry(.08 + .004 * F, 22, 16), mat);
    // hand: palm + thumb; foot: heel, sole, toes
    const hand = new Group(); const palm = new Mesh(new SphereGeometry(1, 16, 12), mat); palm.scale.set(.026 - .003 * F, .05 - .005 * F, .04 - .005 * F); palm.position.set(0, .05, 0); hand.add(palm);
    const thumb = new Mesh(new SphereGeometry(1, 12, 8), mat); thumb.scale.set(.012, .028, .012); thumb.position.set(.02, .035, .022); hand.add(thumb);
    g.add(hand); M['hand' + s] = hand;
    const foot = new Group(); const sole = new Mesh(new SphereGeometry(1, 20, 12), mat); sole.scale.set(.036 - .003 * F, .12 - .012 * F, .05 - .006 * F); sole.position.set(.036, .09, 0);   /* sole under the ankle (ankle joint sits ~8 cm up) */ foot.add(sole);
    const heel = new Mesh(new SphereGeometry(.04, 14, 10), mat); heel.position.set(.036, -.005, 0); foot.add(heel);
    g.add(foot); M['foot' + s] = foot;
  }
  part('torso', section(PROF.torso, 72, 72, 0, Math.PI * 2, -.22, 1.065, 0, maskFn('torso'), reliefFn('torso', 1, F)), glowSkin(skin)); part('neck', section(PROF.neck, 14, 24, 0, Math.PI * 2, -.15, 1, 0, maskFn('neck')), glowSkin(skin));
  const head = new Group(); const skull = new Mesh(new SphereGeometry(1, 32, 24), skin); skull.scale.set(.1 - .005 * F, .118 - .005 * F, .09 - .004 * F); head.add(skull);
  const jaw = new Mesh(new SphereGeometry(1, 24, 16), skin); jaw.scale.set(.075 - .012 * F, .06 - .01 * F, .066 - .012 * F); jaw.position.set(.03, -.065 + .008 * F, 0); head.add(jaw);
  const nose = new Mesh(new SphereGeometry(1, 12, 8), skin); nose.scale.set(.018, .026, .014); nose.position.set(.098, -.012, 0); head.add(nose);
  for (const z of [.033, -.033]) {
    const eye = new Mesh(new SphereGeometry(.0105, 10, 8), eyeMat); eye.position.set(.086, .018, z); head.add(eye);
    const ear = new Mesh(new SphereGeometry(1, 12, 10), skin); ear.scale.set(.018, .03, .01); ear.position.set(-.005, .0, z * 2.75); head.add(ear);
  }
  if (F) {   // hair: cap over the top and back of the head, and a ponytail
    const cap = new Mesh(new SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * .34), hair); cap.scale.set(.104, .122, .094); cap.position.set(-.004, .004, 0); head.add(cap);
    const back = new Mesh(new SphereGeometry(1, 32, 20, -Math.PI / 2, Math.PI, 0, Math.PI * .66), hair); back.scale.set(.104, .122, .094); back.position.set(-.004, .004, 0); head.add(back);
    const tie = new Mesh(new SphereGeometry(1, 16, 12), hair); tie.scale.set(.036, .036, .034); tie.position.set(-.1, .03, 0); head.add(tie);
    const tail = new Mesh(new SphereGeometry(1, 18, 14), hair); tail.scale.set(.03, .085, .028); tail.position.set(-.122, -.045, 0); tail.rotation.z = -.25; head.add(tail); M.hair = { tie, tail, cap, back };
  }
  g.add(head); M.head = head;
  // muscle shells, built lazily per muscle name
  g.userData.M = M;
  return g;
}

// ---------- props (cached per exercise)
function box(x0, x1, y0, y1, zh, mat) { const m = new Mesh(new BoxGeometry(x1 - x0, y1 - y0, zh * 2), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); return m; }
function cyl(r, len, mat, seg = 24) { return new Mesh(new CylinderGeometry(r, r, len, seg), mat); }
// the skeleton runs through the middle of the body, so pads sit one body-thickness away from it
const PAD_GAP = .04;
function staticProps(ex) {
  const g = new Group();
  for (const p of ex.props) {
    if (p.t === 'mat') { const m = box(-1.25, 1.05, 0, .012, .32, padDark); g.add(m); }
    if (p.t === 'bench' || p.t === 'box') {
      if (p.t === 'box') g.add(box(p.x0, p.x1, 0, p.y, .25, pad));
      else { const y = p.y - PAD_GAP; g.add(box(p.x0, p.x1, y - .07, y, .17, pad)); for (const x of [p.x0 + .08, p.x1 - .08]) { const l = box(x - .02, x + .02, 0, y - .07, .14, steel); g.add(l); } }
    }
    if (p.t === 'seat' || p.t === 'recline') {
      const y = p.y - PAD_GAP; g.add(box(p.x0, p.x1, y - .06, y, .17, pad)); const post = box((p.x0 + p.x1) / 2 - .025, (p.x0 + p.x1) / 2 + .025, 0, y - .06, .025, steel); g.add(post);
      if (p.back) { const d0 = V(p.back[0] - p.x0 - .02, p.back[1] - p.y, 0).normalize(), n = V(-d0.y, d0.x, 0).multiplyScalar(PAD_GAP);   // back pad set behind the body's back, not inside it
        const a = V(p.x0 + .02, y, 0).add(n), b = V(p.back[0], p.back[1], 0).add(n), m = new Mesh(new BoxGeometry(.08, 1, .32), pad); place(m, a, b, V(1, 0, 0), false); m.scale.set(1, a.distanceTo(b), 1); m.position.copy(a).lerp(b, .5); m.position.x -= .0; g.add(m); }
    }
    if (p.t === 'rail') for (const z of [-.27, .27]) { const c = cyl(.02, p.x1 - p.x0, steel); c.rotation.z = Math.PI / 2; c.position.set((p.x0 + p.x1) / 2, p.y, z); g.add(c); if (p.legs) for (const x of [p.x0 + .05, p.x1 - .05]) { const l = cyl(.018, p.y, steel); l.position.set(x, p.y / 2, z); g.add(l); } }
    if (p.t === 'pullbar') { const c = cyl(.018, 1.36, chrome); c.rotation.x = Math.PI / 2; c.position.set(p.x, p.y, 0); g.add(c);
      for (const z of [-.66, .66]) {   /* uprights stand behind the person, arms reach forward to the bar: nothing in front of the body in side view */
        const px = p.x - .45, post = new Mesh(new BoxGeometry(.06, p.y + .06, .06), steel); post.position.set(px, (p.y + .06) / 2, z);
        const arm = new Mesh(new BoxGeometry(.45, .05, .05), steel); arm.position.set(px + .225, p.y + .035, z);
        const foot = new Mesh(new BoxGeometry(.7, .04, .07), steel); foot.position.set(px, .02, z);
        for (const m of [post, arm, foot]) { m.userData.fixed = true; g.add(m); } } }
    if (p.t === 'thighpad') { const c = cyl(.05, .4, pad); c.rotation.x = Math.PI / 2; c.position.set(p.x, p.y, 0); g.add(c); }
    if (p.t === 'preacher') { const m = new Mesh(new BoxGeometry(.3, .06, .4), pad); m.position.set(p.x - .035, p.y - .13, 0); m.rotation.z = .78; g.add(m); }
    if (p.t === 'hyper') { const m = new Mesh(new BoxGeometry(.13, .1, .36), pad); m.position.set(p.x - .002, p.y - .2, 0); m.rotation.z = .75; m.userData.fixed = !mhWant; g.add(m); const l = box(p.x + .005, p.x + .045, 0, p.y - .24, .03, steel); l.userData.fixed = true; g.add(l); /* just below the hip bones, along the front of the thighs */
      if (p.ankle) {   /* ankle roller on the back of the lower calves, footplate under the balls of the feet, frame on the floor */
        const [ax, ay] = p.ankle, r = cyl(.045, .4, pad); r.rotation.x = Math.PI / 2; r.position.set(ax - .05, ay + .07, 0); g.add(r);
        const fp = new Mesh(new BoxGeometry(.03, .16, .42), steel); fp.position.set(ax + .09, ay - .09, 0); fp.rotation.z = .9; g.add(fp);
        const up = box(ax - .07, ax - .03, 0, ay + .03, .03, steel); g.add(up); const base = box(ax - .12, p.x + .12, 0, .035, .2, steel); g.add(base);
        const br = box(ax + .04, ax + .08, 0, ay - .12, .03, steel); g.add(br);
        [r, fp, up, base, br].forEach(o => { o.userData.fixed = true; });
      } }
    if (p.t === 'cable' && p.from_) { const d = new Mesh(new CylinderGeometry(.06, .06, .04, 24), steel); d.rotation.x = Math.PI / 2; d.position.set(p.from_[0], p.from_[1], 0); g.add(d); }
  }
  return g;
}

// ---------- renderer
const bodies = {};
// switch the figure between the male and female body (the female one is built the first time it is asked for)
function useBody(sex) {
  const k = sex === 'f' ? 'f' : 'm'; curSex = k;
  if (!bodies[k]) bodies[k] = buildBody(k === 'f' ? 1 : 0);
  if (body !== bodies[k]) { scene.remove(body); body = bodies[k]; scene.add(body); }
}
function init() {
  if (ok !== null) return ok;
  try {
    const c = document.createElement('canvas'); c.width = c.height = MAX;
    renderer = new WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(1); renderer.setSize(MAX, MAX, false); renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = .92; renderer.outputColorSpace = SRGBColorSpace;
    scene = new Scene();
    scene.add(new HemisphereLight(0xffffff, 0x2a2f36, 1.05));
    const key = new DirectionalLight(0xfff4ea, 1.9); key.position.set(2.5, 4, 3.5); scene.add(key);
    const rim = new DirectionalLight(0xff9a6a, 1.6); rim.position.set(-3, 2.8, -2.2); scene.add(rim); const rim2 = new DirectionalLight(0x9fc0ff, .55); rim2.position.set(-2, 1.5, 3); scene.add(rim2);
    const fill = new DirectionalLight(0xbfd4ff, .45); fill.position.set(-1, 1, 4); scene.add(fill);
    cam = new PerspectiveCamera(24, 1, .05, 60);
    bodies.m = body = buildBody(0); scene.add(body);
      propRoot = new Group(); scene.add(propRoot);
    // contact shadow under the figure
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d'), gr = sx.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.6, 'rgba(0,0,0,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
    shadow = new Mesh(new PlaneGeometry(1.3, .8), new MeshBasicMaterial({ map: new CanvasTexture(sc), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = .002; scene.add(shadow);
    floor = new Mesh(new PlaneGeometry(4, 2), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .022, depthWrite: false }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = .001; scene.add(floor);
    ok = !!renderer.getContext();
  } catch (e) { ok = false; }
  return ok;
}

// ---------- pose the body from 3D joints J
const tmp = V(), tmp2 = V();
function pose(J, front, mo) {
  if (mh) return mo ? mhFast(J, mo, true) : mhPose(J);
  return oldPose(J, front);
}
function oldPose(J, front) {
  const M = body.userData.M, f = P3(front);
  for (const s of ['', '2']) {
    const hip = P3(J['hip' + s]), kn = P3(J['knee' + s]), an = P3(J['ankle' + s]), toe = P3(J['toe' + s]);
    const sh = P3(J['sh' + s]), el = P3(J['elbow' + s]), hd = P3(J['hand' + s]);
    const toeDir = tmp.subVectors(toe, an).clone();
    place(M['thigh' + s], hip, kn, toeDir); place(M['shin' + s], kn, an, toeDir);
    M['knee' + s].position.copy(kn); M['ankleB' + s].position.copy(an); M['hipB' + s].position.copy(hip);
    const fore = tmp2.subVectors(hd, el).clone(), armFront = fore.clone().addScaledVector(f, .3);
    place(M['upper' + s], sh, el, armFront); place(M['fore' + s], el, hd, armFront);
    M['elbow' + s].position.copy(el); M['wrist' + s].position.copy(hd); M['delt' + s].position.copy(sh).addScaledVector(V(0, -1, 0), .01);
    // hand continues the forearm; foot from ankle to toe with the sole down
    // hand continues the forearm, except on the floor: there the wrist bends and the hand lies flat, palm down
    const fd = fore.clone().normalize();
    const dyMin = (.034 - hd.y) / .1;   // the fingertips may come no lower than the floor
    if (fd.y < dyMin) {
      const flat = V(fd.x, 0, fd.z); if (flat.lengthSq() < .01) flat.set(f.x, 0, f.z); if (flat.lengthSq() < .01) flat.set(1, 0, 0); flat.normalize();
      const dy = Math.max(-1, Math.min(0, dyMin)), dir = flat.multiplyScalar(Math.sqrt(1 - dy * dy)); dir.y = dy;
      const w = Math.min(1, (dy - fd.y) / Math.max(.05, -fd.y));   // how far the wrist bends back
      place(M['hand' + s], hd, hd.clone().addScaledVector(dir, .1), f.clone().lerp(V(0, 1, 0), w).normalize(), false);
    } else place(M['hand' + s], hd, hd.clone().addScaledVector(fd, .1), f, false);
    // sole faces the floor (world down, squared to the foot); only when the foot points straight down use the shin
    const legUp = tmp.subVectors(kn, an).clone(), fAx = V().subVectors(toe, an).normalize(), soleDn = Math.abs(fAx.y) < .9 ? V(0, -1, 0) : legUp.negate();
    place(M['foot' + s], an, toe, soleDn, false);
  }
  const pel = P3(J.pelvis), ch = P3(J.chest), nk = P3(J.neck), hd = P3(J.head);
  place(M.torso, pel, ch, f); place(M.neck, ch.clone().addScaledVector(tmp.subVectors(ch, pel).normalize(), -.02), nk, f);
  const up = tmp.subVectors(hd, nk).normalize().clone(); place(M.head, hd.clone().addScaledVector(up, -.02), hd.clone().add(up), f, false);
  if (M.hair) {   // lying on the back: the ponytail lies flat along the floor instead of hanging through it
    M.head.updateMatrixWorld(); const hx = V(1, 0, 0).applyQuaternion(M.head.quaternion);   // where the face points
    const faceUp = hx.y > .25 ? Math.min(1, (hx.y - .25) / .4) : 0, { tie, tail } = M.hair;
    tie.position.set(-.1 + .022 * faceUp, .03 - .02 * faceUp, 0); tie.scale.set(.036 - .02 * faceUp, .036, .034);
    tail.position.set(-.122 + .034 * faceUp, -.045 + .005 * faceUp, (.03) * faceUp); tail.rotation.set(.9 * faceUp, 0, -.25 + .25 * faceUp); tail.scale.set(.03 - .016 * faceUp, .085 - .02 * faceUp, .028 + .008 * faceUp);   // fanned out sideways under the head
  }
  return M;
}

function muscles(list, effort, M) {
  const W = new Map(list.map(([m, w]) => [m, w])), k = effort ? .34 + .66 * effort : 0;
  const set = (mesh, part) => { const u = mesh.material.userData; if (!u.uA) return; const v = CH[part].map(([m]) => (W.get(m) || 0) * k); u.uA.set(v[0] || 0, v[1] || 0, v[2] || 0, v[3] || 0); u.uB.set(v[4] || 0, v[5] || 0, v[6] || 0, v[7] || 0); };
  for (const s of ['', '2']) { for (const p of ['thigh', 'shin', 'upper', 'fore']) set(M[p + s], p); const u = M['delt' + s].material.userData; u.uA.set((W.get('delts') || 0) * k, 0, 0, 0); }
  set(M.torso, 'torso'); set(M.neck, 'neck');
}

function buildDyn(ex) {
  const out = [];
  ex.props.forEach((p, i) => {
    const d = { p, objs: [] };
    if (p.t === 'bar') { const g = new Group(); const shaft = cyl(.014, 1.5, chrome); shaft.rotation.x = Math.PI / 2; g.add(shaft);
      for (const z of [-.58, .58]) { const pl = cyl(p.r, .05, iron, 40); pl.rotation.x = Math.PI / 2; pl.position.z = z; g.add(pl); const pl2 = cyl(p.r * .78, .07, ironLite, 32); pl2.rotation.x = Math.PI / 2; pl2.position.z = z + Math.sign(z) * .04; g.add(pl2); const col = cyl(.03, .04, chrome); col.rotation.x = Math.PI / 2; col.position.z = z - Math.sign(z) * .05; g.add(col); }
      d.objs.push(g); }
    if (p.t === 'db') for (let k = 0; k < 2; k++) { const g = new Group(), handle = cyl(.014, .15, chrome), h1 = cyl(.05, .06, iron, 6), h2 = cyl(.05, .06, iron, 6);
      h1.position.y = .085; h2.position.y = -.085;   /* built along y; turned square to the forearm each frame */
      g.add(handle, h1, h2); d.objs.push(g); }
    if (p.t === 'kb') { const g = new Group(), bell = new Mesh(new SphereGeometry(.085, 28, 20), iron); bell.scale.set(1, .95, 1); const base = cyl(.05, .012, iron), ring = new Mesh(new TorusGeometry(.045, .011, 10, 28), iron);
      g.add(bell, base, ring); g.userData = { bell, base, ring }; d.objs.push(g); }
    if (p.t === 'handle') for (let k = 0; k < 2; k++) { const c = cyl(.016, .12, steel); c.rotation.x = Math.PI / 2; d.objs.push(c); }
    if (p.t === 'roll') { const c = cyl(.05, .4, pad); c.rotation.x = Math.PI / 2; d.objs.push(c); }
    if (p.t === 'footplate') { const m = new Mesh(new BoxGeometry(.05, .34, .6), steel); m.rotation.z = (p.ang || 0) * Math.PI / 180 + Math.PI / 2; d.objs.push(m); }
    if (p.t === 'cable' && p.from_) { for (let k = 0; k < (p.handle === 'bar' ? 1 : 2); k++) d.objs.push(cyl(.004, 1, chrome, 6)); if (p.handle === 'bar') { const bar = cyl(.014, .5, chrome); bar.rotation.x = Math.PI / 2; d.objs.push(bar); } }
    out.push(d);
  });
  return out;
}
function props(ex, J, kb, fitPoses, sex) { curEx = ex;
  let c = propCache.get(ex.id); if (!c) { c = { st: staticProps(ex), dyn: buildDyn(ex), fit: {} }; c.st.traverse(o => { if (o.isMesh) o.userData.base = o.position.clone(); }); propCache.set(ex.id, c); }
  const k = sex === 'f' ? 'f' : 'm';
  const tag = fitPoses && fitPoses.tag || k; if ((!c.fit[k] || c.fitTag?.[k] !== tag) && fitPoses && fitPoses.length) { c.fit[k] = fitPoses.padFit ? padFitMap(c.st, fitPoses.padFit) : fitProps(c.st, fitPoses); (c.fitTag = c.fitTag || {})[k] = tag; c.fitFor = null; }
  if (c.fitFor !== k) { const off = c.fit[k]; c.st.traverse(o => { if (!o.isMesh) return; o.position.copy(o.userData.base).add(off && off.get(o) || V()); if (o.userData.baseScale) o.scale.copy(o.userData.baseScale); const f = off && off.scales && off.scales.get(o); if (f) o.scale[f[0]] *= f[1]; }); c.fitFor = c.fit[k] ? k : null; }
  if (propRoot.userData.id !== ex.id) { propRoot.clear(); propRoot.add(c.st); for (const d of c.dyn) for (const o of d.objs) propRoot.add(o); propRoot.userData.id = ex.id; }
  const mid = (a, b) => P3(a).lerp(P3(b), .5); let kbi = 0;
  for (const { p, objs } of c.dyn) {
    if (p.t === 'bar') { const m = mid(J.hand, J.hand2).add(rOf(J, 'both')); m.z = 0; objs[0].position.copy(m); }
    if (p.t === 'db') ['hand', 'hand2'].forEach((h, k) => { objs[k].position.copy(P3(J[h]).add(rOf(J, h))); objs[k].quaternion.setFromUnitVectors(V(0, 1, 0), dbAxis(p, J, h, ex.view === 'front')); });
    if (p.t === 'kb') { const k = kb.filter(q => q.p === p)[0] || kb[kbi]; kbi++; if (!k) continue; const { bell, base, ring } = objs[0].userData, kr = rOf(J, p.one ? (p.at || 'hand') : 'both'), cc = P3(k.c).add(kr), hd = P3(k.h).add(kr);
      bell.position.copy(cc); base.position.copy(cc).add(V(0, -.08, 0)); base.visible = !p.bu; ring.position.copy(hd).lerp(cc, .42); const dd = cc.clone().sub(hd); ring.rotation.set(0, 0, Math.atan2(dd.y, dd.x) + Math.PI / 2); }
    if (p.t === 'handle') ['hand', 'hand2'].forEach((h, k) => objs[k].position.copy(P3(J[h]).add(rOf(J, h))));
    if (p.t === 'roll') { objs[0].position.copy(P3(J.ankle)); objs[0].position.z = 0; }
    if (p.t === 'footplate') { const a = P3(J.ankle); objs[0].position.set(a.x + .04, a.y, 0); }
    if (p.t === 'cable' && p.from_) { const a = V(p.from_[0], p.from_[1], 0), hs = p.handle === 'bar' ? ['hand'] : ['hand', 'hand2'];
      hs.forEach((h, k) => { const b = P3(J[h]).add(rOf(J, p.handle === 'bar' ? 'both' : h)); if (p.handle === 'bar') b.z = 0; place(objs[k], a, b, V(1, 0, 0)); if (p.handle === 'bar') objs[hs.length].position.copy(b); }); }
  }
}

// a dumbbell sits across the hand: its bar is square to the forearm. Overhand / underhand grips in a side view point it
// sideways (z); a neutral grip (p.up) or a front view turns it to point forward/back, still square to the forearm.
function dbAxis(p, J, h, front) {
  const hd = P3(J[h]), el = P3(J[h === 'hand' ? 'elbow' : 'elbow2']), fa = hd.clone().sub(el).normalize();
  if (!p.up && !front) return V(0, 0, 1);
  const t = V(1, 0, 0).addScaledVector(fa, -fa.x); if (t.lengthSq() < 1e-4) t.set(0, 1, 0).addScaledVector(fa, -fa.y); return t.normalize();
}
// ---------- weights vs body: a bar, dumbbell or kettlebell must never sit inside the body
// shapes: bar shaft = line along z (radius .022 with clearance), dumbbell = capsule between its heads, kettlebell = sphere.
// The hands that hold it (and, for a racked bell, the forearm it rests on) may touch it.
const GRIP = new Set(['hand', 'hand2', 'wrist', 'wrist2']), _q2 = V();
function weightShapes(ex, J, kb, front) {
  const out = [], c = propCache.get(ex.id); if (!c) return out; let kbi = 0;
  for (const { p, objs } of c.dyn) {
    if (p.t === 'bar') { const m = P3(J.hand).lerp(P3(J.hand2), .5).add(rOf(J, 'both')), f = front ? V(front[0], front[1], 0).normalize() : V(1, 0, 0);
      // the bar belongs on the side of the body it is held on: in front (deadlift, row, curl, bench) or behind (back squat)
      const side = V(m.x, m.y, 0).sub(P3(J.chest).setZ(0)).dot(f) < -.02 ? -1 : 1;
      out.push({ kind: 'line', c: V(m.x, m.y, 0), r: .024, u: f.multiplyScalar(side), hands: ['hand', 'hand2'], skip: GRIP }); }
    if (p.t === 'db') ['hand', 'hand2'].forEach(h => { const hc = P3(J[h]).add(rOf(J, h)), ax = dbAxis(p, J, h, ex.view === 'front').multiplyScalar(.085), skip = new Set([h, h === 'hand' ? 'wrist' : 'wrist2']);
      for (const sg of [1, -1]) out.push({ kind: 'sphere', c: hc.clone().addScaledVector(ax, sg), r: .05, hands: [h], skip, pair: h }); });   /* two heads; the thin handle sits in the hand */
    if (p.t === 'kb') { const k = kb.filter(q => q.p === p)[0] || kb[kbi]; kbi++; if (!k) continue; const at = p.at || 'hand';
      const hands = p.one ? [at] : ['hand', 'hand2'], skip = new Set(GRIP); if (p.one) { skip.add(at === 'hand' ? 'fore' : 'fore2'); }
      if (p.horns || !p.one) { skip.add('fore'); skip.add('fore2'); }
      if (k.rack > .5) { const sx = at === 'hand' ? '' : '2'; ['torso', 'upper' + sx, 'delt' + sx, 'fore' + sx, 'elbow' + sx].forEach(n => skip.add(n)); }   /* a racked bell rests on the arm and chest */
      out.push({ kind: 'sphere', c: P3(k.c).add(rOf(J, p.one ? at : 'both')), r: .083, hands, skip, floor: !!p.floor }); }
  }
  return out;
}
// how far each body point is inside a shape (>0 = inside), and the direction that pushes the shape out
function insideOf(sh, v) {
  let d, dir;
  if (sh.kind === 'line') { const dx = sh.c.x - v.x, dy = sh.c.y - v.y, l = Math.hypot(dx, dy) || 1e-6; d = sh.r - l; dir = V(dx / l, dy / l, 0); }
  else if (sh.kind === 'sphere') { const w = sh.c.clone().sub(v), l = w.length() || 1e-6; d = sh.r - l; dir = w.multiplyScalar(1 / l); }
  else { const ab = sh.b.clone().sub(sh.a), t = Math.max(0, Math.min(1, v.clone().sub(sh.a).dot(ab) / ab.lengthSq())), q = sh.a.clone().addScaledVector(ab, t), w = q.sub(v), l = w.length() || 1e-6; d = sh.r - l; dir = w.multiplyScalar(1 / l); }
  return [d, dir];
}
function weightHits(M, shapes, step = 2) {
  const hits = shapes.map(() => ({ depth: 0, push: V(), n: 0, part: '' }));
  if (!shapes.length) return hits;
  body.updateMatrixWorld(true);
  for (const [k, m] of Object.entries(M)) {
    if (!m || !m.isObject3D) continue;
    m.traverse(o => {
      if (!o.isMesh) return; const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += step) {
        _v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        const dHand = k === 'fore' ? M.hand.getWorldPosition(_q2).distanceTo(_v) : k === 'fore2' ? M.hand2.getWorldPosition(_q2).distanceTo(_v) : 9;
        shapes.forEach((sh, si) => { if (sh.skip.has(k) || dHand < (sh.kind === 'line' ? .14 : .11)) return; const [d, dir] = insideOf(sh, _v); if (d <= 0) return;
          const h = hits[si]; h.n++; h.push.addScaledVector(dir, d); if (d > h.depth) { h.depth = d; h.part = k; } });
      }
    });
  }
  return hits;
}
// the shift for each hand that moves the weights clear of the body (a few rounds, smallest move)
function weightFix(spec) { curEx = spec.ex;
  if (!init()) return null;
  useBody(spec.sex); props(spec.ex, spec.J, spec.kb || []);
  const M = pose(spec.J, spec.front), total = {};
  let shapes = weightShapes(spec.ex, spec.J, spec.kb || [], spec.front);
  // a bar slides straight out along its side until nothing of the body is in its way (exact sweep, every point)
  for (const sh of shapes) if (sh.kind === 'line') {
    let need = 0; body.updateMatrixWorld(true);
    for (const [k, m] of Object.entries(M)) {
      if (!m || !m.isObject3D || sh.skip.has(k)) continue;
      m.traverse(o => { if (!o.isMesh) return; const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) { _v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          if ((k === 'fore' && M.hand.getWorldPosition(_q2).distanceTo(_v) < .14) || (k === 'fore2' && M.hand2.getWorldPosition(_q2).distanceTo(_v) < .14)) continue;
          const wx = _v.x - sh.c.x, wy = _v.y - sh.c.y, along = wx * sh.u.x + wy * sh.u.y, perp2 = wx * wx + wy * wy - along * along;
          if (perp2 < sh.r * sh.r && along > -sh.r) need = Math.max(need, along + Math.sqrt(sh.r * sh.r - perp2)); } });
    }
    if (need > .002) { const mv = sh.u.clone().multiplyScalar(Math.min(.22, need + .012)); sh.c.add(mv); for (const hn of sh.hands) total[hn] = (total[hn] || V()).add(mv); }
    sh.done = true;
  }
  // bells and dumbbell heads: try 26 directions, work out exactly how far each must move to be fully clear, take the shortest
  const DIRS = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) DIRS.push(V(x, y, z).normalize());
  const groups = new Map(); shapes.forEach(sh => { if (sh.kind !== 'sphere') return; const g = sh.pair || sh; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(sh); });
  if (groups.size) {
    const pts = []; body.updateMatrixWorld(true);
    for (const [k, m] of Object.entries(M)) { if (!m || !m.isObject3D) continue;
      m.traverse(o => { if (!o.isMesh) return; const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) { const v = V().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          if ((k === 'fore' && M.hand.getWorldPosition(_q2).distanceTo(v) < .11) || (k === 'fore2' && M.hand2.getWorldPosition(_q2).distanceTo(v) < .11)) continue; pts.push([k, v]); } }); }
    for (const [, shs] of groups) {
      const sweep = u => { let need = 0; for (const sh of shs) for (const [k, v] of pts) { if (sh.skip.has(k)) continue;
          const w = v.clone().sub(sh.c), along = w.dot(u), perp2 = w.lengthSq() - along * along; if (perp2 < sh.r * sh.r && along > -sh.r) need = Math.max(need, along + Math.sqrt(sh.r * sh.r - perp2)); } return need; };
      const inside = shs.some(sh => pts.some(([k, v]) => !sh.skip.has(k) && v.distanceTo(sh.c) < sh.r - .004)); if (!inside) { shs.forEach(sh => sh.done = true); continue; }
      let best = null;
      for (const u of DIRS) { if (shs[0].floor && u.y < -.1) continue; if (shs[0].hands.length === 2 && Math.abs(u.z) > .01) continue;   /* held in both hands: never slide sideways (the arms would cross) */
        const d = sweep(u); if (!best || d < best[1]) best = [u, d]; }
      if (best && best[1] < .3) { const mv = best[0].clone().multiplyScalar(best[1] + (mh ? .012 : .004));   /* new body: a little more room, the bell follows the real hand between samples */ shs.forEach(sh => { sh.c.add(mv); sh.done = true; }); for (const hn of shs[0].hands) total[hn] = (total[hn] || V()).add(mv); }
    }
  }
  if (!shapes.length) return total;
  for (let round = 0; round < 9; round++) {
    const hits = weightHits(M, shapes, round < 2 ? 2 : 1);   /* coarse first, then every point */ let moved = false;
    // dumbbell heads belong together: give both heads of a dumbbell the deeper head's push
    shapes.forEach((sh, si) => { if (!sh.pair) return; const mate = shapes.findIndex((o, oi) => oi !== si && o.pair === sh.pair); if (mate > si && hits[mate].depth > hits[si].depth) hits[si] = hits[mate]; else if (mate > si) hits[mate] = hits[si]; });
    const done = new Set();
    hits.forEach((h, si) => { if (h.depth < .004) return; const sh = shapes[si]; if (sh.done) return;
      if (sh.pair) { if (done.has(sh.pair)) { sh.c.add(sh._mv || V()); return; } done.add(sh.pair); }
      const dir = h.push.lengthSq() > 1e-10 ? h.push.clone().normalize() : V(1, 0, 0);
      if (sh.kind === 'line') dir.z = 0;   // a bar only moves forward / back / up / down
      const mv = dir.multiplyScalar(Math.min(.12, h.depth + .006));
      if (sh.kind === 'line') sh.c.add(mv); else if (sh.kind === 'sphere') sh.c.add(mv); else { sh.a.add(mv); sh.b.add(mv); }
      if (sh.pair) shapes.forEach(o => { if (o !== sh && o.pair === sh.pair) { o.c.add(mv); } });
      for (const hn of sh.hands) total[hn] = (total[hn] || V()).add(mv);
      moved = true; });
    if (!moved) break;
  }
  const out = {}; for (const [k, v] of Object.entries(total)) out[k] = [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)];
  return out;
}
// test helper: deepest a body part sits inside any weight, in metres
function probeWeights(spec) { curEx = spec.ex;
  if (!init()) return null;
  useBody(spec.sex); props(spec.ex, spec.J, spec.kb || []);
  const M = pose(spec.J, spec.front, spec.mhOpts), hits = weightHits(M, weightShapes(spec.ex, spec.J, spec.kb || [], spec.front), 1), out = {};
  hits.forEach(h => { if (h.depth > 0 && !(out[h.part] >= h.depth)) out[h.part] = +h.depth.toFixed(3); });
  return out;
}

// ---------- fit the fixed equipment to this body: push each pad out of the body (the skeleton is thin, the body isn't)
const _inv = new Matrix4(), _v = V(), _q = V();
function solidsOf(group) { const out = []; group.updateMatrixWorld(true); group.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); out.push({ o, bb: o.geometry.boundingBox, inv: _inv.clone().copy(o.matrixWorld).invert() }); } }); return out; }
// for each solid: deepest a body vertex sits inside it, per face (local axes): [-x, +x, -y, +y, -z, +z]
function penetration(M, solids, step = 3) {
  const need = solids.map(() => [0, 0, 0, 0, 0, 0]), parts = {}, spread = solids.map(() => ({ n: 0, sum: V(), lo: V(1e9, 1e9, 1e9), hi: V(-1e9, -1e9, -1e9) }));
  body.updateMatrixWorld(true);
  for (const [k, m] of Object.entries(M)) {
    if (!m || !m.isObject3D) continue;
    m.traverse(o => {
      if (!o.isMesh) return; const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += step) {
        _v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        solids.forEach((sd, si) => {
          const q = _q.copy(_v).applyMatrix4(sd.inv), bb = sd.bb;
          if (q.x <= bb.min.x || q.x >= bb.max.x || q.y <= bb.min.y || q.y >= bb.max.y || q.z <= bb.min.z || q.z >= bb.max.z) return;
          const d = [q.x - bb.min.x, bb.max.x - q.x, q.y - bb.min.y, bb.max.y - q.y, q.z - bb.min.z, bb.max.z - q.z];
          let f = 0; for (let j = 1; j < 6; j++) if (d[j] < d[f]) f = j;
          if (d[f] > need[si][f]) need[si][f] = d[f]; if (!(parts[k] >= d[f])) parts[k] = d[f];
          const sp = spread[si]; sp.n++; sp.sum.add(q); sp.lo.min(q); sp.hi.max(q);
        });
      }
    });
  }
  return { need, parts, spread };
}
function fitSnug(st, poses) {
  const solids = solidsOf(st).filter(sd => !sd.o.userData.fixed && sd.o.material === pad).filter(sd => { const { ax, n } = padNormal(sd.o); return !(ax.y === 1 && n.y > .85); });
  const best = solids.map(() => ({ g: 1e9, dir: null })), q = V();
  for (const ps of poses) { const M = pose(ps.J, ps.front, ps.mhOpts);
    solids.forEach((sd, si) => { const sc = sd.o.getWorldScale(V()), rot = sd.o.getWorldQuaternion(new Quaternion()), bb = sd.bb;
      for (const m of Object.values(M)) { const a = m.geometry.attributes.position;
        for (let i = 0; i < a.count; i += 2) { q.set(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix4(sd.inv);
          const c = q.clone().clamp(bb.min, bb.max), dl = q.clone().sub(c).multiply(sc), g = dl.length();
          if (g < best[si].g) { best[si].g = g; best[si].dir = dl.applyQuaternion(rot); } } } }); }
  const out = new Map();
  solids.forEach((sd, si) => { const { g, dir } = best[si]; if (g > .008 && g < .12 && dir) out.set(sd.o, dir.normalize().multiplyScalar(g - .003)); });
  if (window.MH_TRACE) console.log('snug', curEx && curEx.id, solids.length, JSON.stringify(best.map(b => +b.g.toFixed(3))));
  return out;
}
// fit in up to three rounds: each round measures what is still inside and moves / trims a bit more
function fitProps(st, poses) {
  st.traverse(o => { if (o.isMesh) { o.position.copy(o.userData.base); o.scale.copy(o.userData.baseScale || o.scale); o.userData.baseScale = o.scale.clone(); } });
  const total = new Map(); total.scales = new Map();
  for (let round = 0; round < 3; round++) {
    const step = fitRound(st, poses, round === 0); if (!step.size && !step.scales.size) break;
    for (const [o, w] of step) { o.position.add(w); total.set(o, (total.get(o) || V()).add(w)); }
    for (const [o, [ax, k]] of step.scales) { o.scale[ax] *= k; const t = total.scales.get(o); total.scales.set(o, [ax, (t ? t[1] : 1) * k]); }
  }
  if (mh) {   // new body: pads it leans on (back pads, rollers, the preacher pad) move in until they touch it, then check nothing sinks in
    const sn = fitSnug(st, poses); for (const [o, w] of sn) { o.position.add(w); total.set(o, (total.get(o) || V()).add(w)); }
    for (let round = 0; round < 2; round++) { const step = fitRound(st, poses, false); if (!step.size) break;
      for (const [o, w] of step) { o.position.add(w); total.set(o, (total.get(o) || V()).add(w)); } }
  }
  st.traverse(o => { if (o.isMesh) { o.position.copy(o.userData.base); o.scale.copy(o.userData.baseScale); } });
  return total;
}
function fitRound(st, poses, trim) {
  const solids = solidsOf(st).filter(sd => !sd.o.userData.fixed), pads = solids.filter(sd => sd.o.material !== steel && sd.o.material !== chrome);
  // collect, for each pad, every body point that sits inside it over the whole rep (in the pad's own axes), and which side the body is on
  const pts = pads.map(() => []), side = pads.map(() => V());
  for (const ps of poses) {
    const M = pose(ps.J, ps.front, ps.mhOpts); body.updateMatrixWorld(true);
    const c = P3(ps.J.pelvis).multiplyScalar(2).add(P3(ps.J.chest)).multiplyScalar(1 / 3);
    pads.forEach((sd, pi) => {
      if (sd.o.userData.frontPad) {   // this pad belongs against the front of the hips: the body is on its back side
        const r = _inv.clone().extractRotation(sd.inv); side[pi].add(P3(ps.front).negate().applyMatrix4(r)); return;
      }
      const q = c.clone().applyMatrix4(sd.inv), m = V().addVectors(sd.bb.min, sd.bb.max).multiplyScalar(.5); side[pi].add(q.sub(m));
    });
    for (const m of Object.values(M)) {
      if (!m || !m.isObject3D) continue;
      m.traverse(o => {
        if (!o.isMesh) return; const pos = o.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 3) {
          _v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          pads.forEach((sd, pi) => { const q = _q.copy(_v).applyMatrix4(sd.inv), bb = sd.bb;
            if (q.x > bb.min.x && q.x < bb.max.x && q.y > bb.min.y && q.y < bb.max.y && q.z > bb.min.z && q.z < bb.max.z) pts[pi].push(q.clone()); });
        }
      });
    }
  }
  const off = new Map(), scl = new Map();
  pads.forEach((sd, pi) => {
    let P = pts[pi]; if (!P.length) return;
    const bb = sd.bb, sc = sd.o.getWorldScale(V());
    const L = (bb.max.x - bb.min.x) * sc.x >= (bb.max.y - bb.min.y) * sc.y ? 'x' : 'y';   // the pad's long direction
    const len = bb.max[L] - bb.min[L], END = Math.min(.14, len * sc[L] * .3) / sc[L], eps = .006 / sc[L];
    // 1) trim an end where a limb crosses it (points close to that end), so the pad stops short of the limb
    let lo = bb.min[L], hi = bb.max[L];
    const nearLo = trim ? P.filter(q => q[L] - bb.min[L] < END) : [], nearHi = trim ? P.filter(q => bb.max[L] - q[L] < END) : [];
    if (nearLo.length) { const l = Math.max(...nearLo.map(q => q[L])) + eps; if (l < hi - len * .4) { lo = l; P = P.filter(q => q[L] > lo); } }
    if (nearHi.length) { const h = Math.min(...nearHi.map(q => q[L])) - eps; if (h > lo + len * .4) { hi = h; P = P.filter(q => q[L] < hi); } }
    const bbT = { min: bb.min.clone(), max: bb.max.clone() }; bbT.min[L] = lo; bbT.max[L] = hi;
    // 2) move it away from the body for whatever is still inside: the smallest move, never through the body
    const need = { '-y': 0, '+y': 0, '-x': 0, '+x': 0 };
    for (const q of P) { need['-y'] = Math.max(need['-y'], bbT.max.y - q.y); need['+y'] = Math.max(need['+y'], q.y - bbT.min.y); need['-x'] = Math.max(need['-x'], bbT.max.x - q.x); need['+x'] = Math.max(need['+x'], q.x - bbT.min.x); }
    const sd_ = side[pi], away = ([k]) => (k[0] === '-' ? 1 : -1) * sd_[k[1]] > 0;
    const best = P.length ? Object.entries(need).filter(away).map(([k, d]) => [k, d * (k[1] === 'x' ? sc.x : sc.y)]).sort((a, b) => a[1] - b[1])[0] : null;
    const local = V();
    if (best && best[1] <= .25) local[best[0][1]] = (best[0][0] === '-' ? -1 : 1) * (best[1] + .006) / (best[0][1] === 'x' ? sc.x : sc.y);
    // trimming: shrink along x and recentre (local units)
    if (lo !== bb.min[L] || hi !== bb.max[L]) { scl.set(sd.o, [L, (hi - lo) / len]); local[L] += ((lo + hi) / 2 - (bb.min[L] + bb.max[L]) / 2); }
    if (local.lengthSq() < 1e-8 && !scl.has(sd.o)) return;
    const w = local.multiply(sc).applyQuaternion(sd.o.getWorldQuaternion(new Quaternion()));
    off.set(sd.o, w);
    const pb = new Box3().setFromObject(sd.o);
    for (const lg of solids) if (lg.o.material === steel || lg.o.material === chrome) { const lb = new Box3().setFromObject(lg.o); if (lb.max.y <= pb.max.y && lb.max.y >= pb.min.y - .06 && lb.max.x > pb.min.x - .02 && lb.min.x < pb.max.x + .02 && !off.has(lg.o)) off.set(lg.o, scl.has(sd.o) ? V(0, w.y, 0) : w.clone()); }
  });
  off.scales = scl;
  return off;
}

// ---------- camera
const DIRS = { side: V(0, .1, 1).normalize(), '34': V(Math.sin(.9), .26, Math.cos(.9)).normalize(), front: V(1, .1, 0).normalize() };
function frame(view, bounds, aspect, time = 0) {
  const a34 = .9 + Math.sin(time * .28) * .13, d = view === '34' ? V(Math.sin(a34), .26, Math.cos(a34)).normalize() : (DIRS[view] || DIRS.side), c = V((bounds[0] + bounds[3]) / 2, (bounds[1] + bounds[4]) / 2, (bounds[2] + bounds[5]) / 2);
  const right = V().crossVectors(V(0, 1, 0), d).normalize(), upv = V().crossVectors(d, right).normalize();
  let w = 0, h = 0, dep = 0;
  for (const x of [bounds[0], bounds[3]]) for (const y of [bounds[1], bounds[4]]) for (const z of [bounds[2], bounds[5]]) {
    const q = V(x, y, z).sub(c); w = Math.max(w, Math.abs(q.dot(right))); h = Math.max(h, Math.abs(q.dot(upv))); dep = Math.max(dep, Math.abs(q.dot(d)));
  }
  const t = Math.tan(cam.fov * Math.PI / 360), dist = Math.max(h / t, w / (t * aspect)) * 1.08 + dep * .55;
  cam.aspect = aspect; cam.position.copy(c).addScaledVector(d, dist); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateProjectionMatrix();
}

// spec: { ctx, W, H, dpr, ex, J, front, view, bounds, muscles, effort, kb, time, sex ('m' or 'f') }
function draw(spec) { curEx = spec.ex;
  if (!init()) return null;
  const { ctx, W, H, dpr } = spec, w = Math.min(MAX, Math.round(W * dpr)), h = Math.min(MAX, Math.round(H * dpr));
  useBody(spec.sex);
  if (mh) {   // new body: pose from the saved corrections (or plainly until they are worked out), then the equipment, then pose again
    const o = spec.mhOpts || {};
    mhFast(spec.J, o, false); props(spec.ex, spec.J, spec.kb || [], spec.fitPoses, spec.sex); mhFast(spec.J, o, false);
    mhShow(); mhMuscles(spec.muscles, spec.effort);
  } else {
    const M = pose(spec.J, spec.front);
    props(spec.ex, spec.J, spec.kb || [], spec.fitPoses, spec.sex); const M2 = pose(spec.J, spec.front); muscles(spec.muscles, spec.effort, M2);
  }
  if (mh) mhShow();
  const hx = (spec.J.ankle[0] + spec.J.ankle2[0] + spec.J.pelvis[0] * 2) / 4; shadow.position.x = hx; floor.position.x = hx;
  frame(spec.view, spec.bounds, w / h, spec.time || 0);
  renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
  renderer.render(scene, cam);
  ctx.drawImage(renderer.domElement, 0, MAX - h, w, h, 0, 0, W, H);
  // 3D point -> CSS px in this canvas
  return q => { const v = P3(q).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
}

// test helper: lowest and highest point of each body part, in metres (floor = 0)
function probe(spec) { curEx = spec.ex;
  if (!init()) return null;
  useBody(spec.sex); const M = pose(spec.J, spec.front, spec.mhOpts), out = {}, bx = new Box3();
  body.updateMatrixWorld(true);
  for (const [k, m] of Object.entries(M)) { if (!m || !m.isObject3D) continue; bx.setFromObject(m, true); out[k] = [+bx.min.y.toFixed(3), +bx.max.y.toFixed(3), +bx.min.x.toFixed(3), +bx.max.x.toFixed(3)]; }
  return out;
}
// test helper: how deep each body part sinks into the fixed equipment (after fitting), in metres
function probeProps(spec) { curEx = spec.ex;
  if (!init()) return null;
  useBody(spec.sex); props(spec.ex, spec.J, [], spec.fitPoses, spec.sex);
  const M = pose(spec.J, spec.front, spec.mhOpts), r = penetration(M, solidsOf(propCache.get(spec.ex.id).st), 3), out = {};
  for (const [k, d] of Object.entries(r.parts)) out[k] = +d.toFixed(3);
  return out;
}
// ---------- the MakeHuman body: the figure everyone sees. window.MH_BODY = false or ?mh=0 brings back the old body (if this one ever fails to load, it falls back by itself)
let mh = null, mhWant = typeof window !== 'undefined' && window.MH_BODY !== false && !/[?&]mh=0\b/.test(location.search), curEx = null, curSex = 'm';
const mhReady = mhWant ? import(new URL('../body/mhpose.js', import.meta.url).href).then(async M => {
  const b = await M.loadBody(new URL('../body/body.glb', import.meta.url).href); mh = { M, b }; return mh; }).catch(e => { console.error('MakeHuman body failed', e); mhWant = false; }) : Promise.resolve(null);
// the new body's skin, split into the same named parts as the old body, so every check and fit measures the real skin
function mhPartsInit() {
  const mesh = mh.b.mesh, geo = mesh.geometry, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, n = geo.attributes.position.count;
  const names = mh.b.meta.bones, H = mh.b.H0, side = b => (b.endsWith('_R') ? '' : b.endsWith('_L') ? '2' : null);
  const near = (p, b, r) => p.distanceTo(H[b]) < r;
  const rest = new Vector3(), lists = {};
  for (let i = 0; i < n; i++) {
    let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
    const b = names[bi], s = side(b); rest.fromBufferAttribute(geo.attributes.position, i);
    let part = 'torso';
    if (b === 'head' || b.startsWith('neck')) part = b === 'head' ? 'head' : 'neck';
    else if (s === null) part = 'torso';
    else { const X = b.slice(-1);
      if (b.startsWith('pelvis') || b.startsWith('glute')) part = 'hipB' + s;
      else if (b.startsWith('clavicle') || b.startsWith('shoulder')) part = 'delt' + s;
      else if (b.startsWith('upperarm')) part = near(rest, 'lowerarm01_' + X, .05) ? 'elbow' + s : 'upper' + s;
      else if (b.startsWith('lowerarm')) part = near(rest, 'lowerarm01_' + X, .04) ? 'elbow' + s : near(rest, 'wrist_' + X, .035) ? 'wrist' + s : 'fore' + s;
      else if (b.startsWith('wrist') || b.startsWith('finger')) part = near(rest, 'wrist_' + X, .03) ? 'wrist' + s : 'hand' + s;
      else if (b.startsWith('upperleg')) part = near(rest, 'lowerleg01_' + X, .06) ? 'knee' + s : 'thigh' + s;
      else if (b.startsWith('lowerleg')) part = near(rest, 'lowerleg01_' + X, .05) ? 'knee' + s : near(rest, 'foot_' + X, .05) ? 'ankleB' + s : 'shin' + s;
      else if (b.startsWith('foot') || b.startsWith('toe')) part = 'foot' + s;
    }
    (lists[part] = lists[part] || []).push(i);
  }
  mh.parts = {}; for (const [k, idx] of Object.entries(lists)) {
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(new Float32Array(idx.length * 3), 3));
    const m = new Mesh(g); m.userData.idx = idx; mh.parts[k] = m; }
}
function mhSkin() {
  const mesh = mh.b.mesh, v = new Vector3(), low = {};
  for (const [k, m] of Object.entries(mh.parts)) {
    const a = m.geometry.attributes.position, idx = m.userData.idx; let lo = 1e9;
    for (let j = 0; j < idx.length; j++) { mh.M.skinVertex(mh.b, idx[j], v); v.applyMatrix4(mesh.matrixWorld); a.setXYZ(j, v.x, v.y, v.z); if (v.y < lo) lo = v.y; }
    a.needsUpdate = true; m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); low[k] = lo;
  }
  return low;
}
// moves where the body rests on the floor or a mat (nothing else holds it up): after posing, measure the skin and
// set the body down so its lowest point touches the floor, and lift any hand that sinks into it
const HELD = new Set(['hyper', 'pullbar', 'thighpad', 'preacher', 'footplate', 'rail']);
const onFloor = ex => !!ex && !(ex.props || []).some(q => 'x0' in q || HELD.has(q.t));
// benches and seats the body rests on (pads whose top faces up), at their designed spots
const supCache = new Map();
// which way a pad's face points: along its thinnest side
function padNormal(o) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, sc = o.getWorldScale(V()), sz = bb.max.clone().sub(bb.min).multiply(sc);
  const ax = sz.x <= sz.y && sz.x <= sz.z ? V(1, 0, 0) : sz.y <= sz.z ? V(0, 1, 0) : V(0, 0, 1); return { ax, n: ax.clone().applyQuaternion(o.getWorldQuaternion(new Quaternion())) }; }
function supportsOf(ex) {
  if (!ex) return []; let s = supCache.get(ex.id); if (s) return s;
  // only benches and seats the body sits or lies on: not a box you step on, or a bench only a foot or the hands touch
  if ((ex.props || []).some(q => q.t === 'box') || ex.id === 'split-squat' || ex.id === 'bench-dip') { supCache.set(ex.id, []); return []; }
  const g = staticProps(ex); g.updateMatrixWorld(true); s = [];
  g.traverse(o => { if (!o.isMesh || o.material !== pad) return; const { ax, n } = padNormal(o), up = ax.y === 1 ? n : V(0, 0, 0);
    if (up.y > .85) { o.geometry.computeBoundingBox(); s.push({ bb: o.geometry.boundingBox, inv: o.matrixWorld.clone().invert(), sc: o.getWorldScale(V()) }); } });
  supCache.set(ex.id, s); return s;
}
function palmOf(m) { const a = m.geometry.attributes.position, c = V(); for (let i = 0; i < a.count; i++) c.add(V(a.getX(i), a.getY(i), a.getZ(i))); return c.multiplyScalar(1 / a.count); }
// gap between the body (not hands or feet) and the top of each support under it
function supportGap(ex) {
  let gap = 1e9; const q = V();
  for (const sp of supportsOf(ex)) for (const [k, m] of Object.entries(mh.parts)) { if (!/^(torso|hipB|thigh|delt|head|neck)/.test(k)) continue;   // hips, thighs, back and head rest on a bench; feet and shins only stand on it
    const a = m.geometry.attributes.position;
    for (let i = 0; i < a.count; i += 2) { q.set(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix4(sp.inv); const bb = sp.bb;
      if (q.x < bb.min.x || q.x > bb.max.x || q.z < bb.min.z || q.z > bb.max.z || q.y < bb.min.y) continue;
      const g = (q.y - bb.max.y) * sp.sc.y; if (g < gap) gap = g; } }
  return gap;
}
function mhPose(J, init) {
  if (!mh.parts) mhPartsInit();
  mh.M.setSex(mh.b, curSex);
  const grip = mh.M.gripFor(curEx), floor = (curEx && (curEx.props || []).some(q => q.t === 'mat')) ? .012 : 0;
  mh.M.poseBody(mh.b, J, { grip }); let low = mhSkin();
  const handK = k => /^(hand|wrist)/.test(k), minOf = f => Math.min(...Object.entries(low).filter(([k]) => f(k)).map(([, y]) => y));
  let dy = 0, best = null, lastOpts = { grip }; const lift = { '': 0, '2': 0 }, flift = { '': 0, '2': 0 }, elift = { '': 0, '2': 0 }, hoff = {};
  if (init) {   // start from the neighbouring point's answer, so the corrections stay continuous through the rep
    dy = init.dy || 0; for (const s of ['', '2']) { lift[s] = (init.lift && init.lift[s] || [0])[0]; flift[s] = (init.flift && init.flift[s] || [0])[0]; elift[s] = (init.elift && init.elift[s] || [0])[0]; if (init.hoff && init.hoff[s]) hoff[s] = V(...init.hoff[s]); }
    lastOpts = { grip, dy, lift: { ...lift }, flift: { ...flift }, elift: { ...elift }, hoff: Object.fromEntries(Object.entries(hoff).map(([k, v]) => [k, [v.x, v.y, v.z]])) };
    mh.M.poseBody(mh.b, J, lastOpts); low = mhSkin();
  }
  const holds = grip && grip !== 'floor' && grip !== 'side' && grip !== 'head', sup = !onFloor(curEx) && supportsOf(curEx).length > 0, fixedGrip = (curEx && (curEx.props || []).some(q => q.t === 'pullbar' || q.t === 'rail')), rail = !!(curEx && (curEx.props || []).some(q => q.t === 'rail'));
  const lying = onFloor(curEx) && Math.min(J.pelvis[1], J.chest[1]) < .16;   // back, hips or shoulders resting on the floor (a push-up is held up by the hands)
  for (let it = 0; it < 9; it++) {
    let d = 0, more = false;
    // each foot standing on the floor sits on it (skin), within reason
    for (const s of ['', '2']) if (J['ankle' + s][1] < .2) { const f = Math.min(low['foot' + s], low['ankleB' + s] ?? 1e9) - floor;
      if (Math.abs(f) > .003 && Math.abs(flift[s] - f) < .06) { flift[s] -= f; more = true; } }
    // lying on the floor: the back sits on it
    if (lying) { const b = minOf(k => /^(torso|hipB|head|neck|delt)/.test(k)) - floor; if (Math.abs(b) > .003) { d = -b; more = true; } }
    // nothing but hands (and standing feet, which settle on their own above) sinks below the floor
    const standK = k => ['', '2'].some(s => J['ankle' + s][1] < .2 && (k === 'foot' + s || k === 'ankleB' + s));
    const armK = k => /^(elbow|fore|upper)/.test(k);
    const lowest = minOf(k => !handK(k) && !standK(k) && !armK(k)) + d; if (lowest < floor - .002) { d += floor - lowest; more = true; }
    // an elbow or forearm resting on the floor: lift that elbow, not the whole body
    for (const s of ['', '2']) { const e = Math.min(low['elbow' + s] ?? 1e9, low['fore' + s] ?? 1e9) + d; if (e < floor - .002 && elift[s] < .15) { elift[s] += floor - e + .004; more = true; } }
    // a hand never sinks into the floor (at most 6 cm of lift)
    for (const s of ['', '2']) { const h = Math.min(low['hand' + s] ?? 1e9, low['wrist' + s] ?? 1e9) + d; if (h < floor - .001 && lift[s] < .06) { lift[s] = Math.min(.06, lift[s] + floor - h + .002); more = true; } }
    // resting on a bench or seat: the body sits on it
    // (settles the body down onto it, or lifts it a little out of it; anything deeper is left to the pad fitting)
    if (sup) { const gp = supportGap(curEx); if ((gp > .004 && gp < .15) || (gp < -.004 && gp > -.03)) { d -= gp - .002; more = true; } }
    // holding something: the middle of the fist goes on the handle (the rest of the arm follows)
    let eyS = 0, eyN = 0;
    if (holds) for (const s of ['', '2']) { const h = mh.parts['hand' + s]; if (!h) continue;
      // (on dip rails the hand sits on top of the rail)
      const e = P3(J['hand' + s]).add(V(0, rail ? .025 : 0, 0)).sub(palmOf(h)); if (window.MH_TRACE) console.log('hand', s, it, e.toArray().map(x => x.toFixed(3)).join(','), palmOf(h).toArray().map(x => x.toFixed(3)).join(','), J['hand' + s].map(x => x.toFixed(3)).join(',')); eyS += e.y; eyN++; if (e.length() > .006) { hoff[s] = (hoff[s] || V()).addScaledVector(e, .55); if (hoff[s].length() > .14) hoff[s].setLength(.14); more = true; } }
    // a bar that can't move (pull-up bar, dip rails): if the hands still can't reach it, the body moves to it
    if (fixedGrip && eyN && it >= 2) { const ey = eyS / eyN; if (Math.abs(ey) > .006) { d += ey * .7; more = true; } }
    // remember the best pass so far (hands closest to their grips); a locked-straight arm can make passes wobble
    if (holds) { let err = 0; for (const s of ['', '2']) { const h = mh.parts['hand' + s]; if (h) err = Math.max(err, P3(J['hand' + s]).add(V(0, rail ? .025 : 0, 0)).distanceTo(palmOf(h))); }
      if (!best || err < best.err - 1e-4) best = { err, o: lastOpts }; }
    if (!more) break;
    dy += d; lastOpts = { grip, dy, lift: { ...lift }, flift: { ...flift }, elift: { ...elift }, hoff: Object.fromEntries(Object.entries(hoff).map(([k, v]) => [k, [v.x, v.y, v.z]])) };
    mh.M.poseBody(mh.b, J, lastOpts); low = mhSkin();
  }
  let applied = lastOpts;
  if (holds && best && best.o !== lastOpts) {   // the last pass wasn't the best: go back to the best one
    let err = 0; for (const s of ['', '2']) { const h = mh.parts['hand' + s]; if (h) err = Math.max(err, P3(J['hand' + s]).add(V(0, rail ? .025 : 0, 0)).distanceTo(palmOf(h))); }
    if (err > best.err + .002) { mh.M.poseBody(mh.b, J, best.o); mhSkin(); applied = best.o; }
  }
  if (holds) { const r = {}; for (const s of ['', '2']) if (mh.parts['hand' + s]) r[s] = palmOf(mh.parts['hand' + s]).sub(P3(J['hand' + s])); mhResid.set(J, r); }
  else mhResid.delete(J);
  // what was applied, as plain numbers (saved per exercise and point in the rep, so drawing needs none of this work)
  const r4 = x => +(+x).toFixed(4), rv = r => r ? Object.fromEntries(Object.entries(r).map(([k, v]) => [k, (Array.isArray(v) ? v : [v.x, v.y, v.z]).map(r4)])) : {};
  const res = mhResid.get(J);
  mh.final = { dy: r4(applied.dy || 0), lift: rv(applied.lift && Object.fromEntries(Object.entries(applied.lift).map(([k, v]) => [k, [v, 0, 0]]))), flift: rv(applied.flift && Object.fromEntries(Object.entries(applied.flift).map(([k, v]) => [k, [v, 0, 0]]))), elift: rv(applied.elift && Object.fromEntries(Object.entries(applied.elift).map(([k, v]) => [k, [v, 0, 0]]))),
    hoff: rv(applied.hoff), r: rv(res) };
  return mh.parts;
}
// where each hand really is, against where the app wanted it: free weights go in the real hand
const mhResid = new WeakMap();
function rOf(J, h) { const r = mh && mhResid.get(J); if (!r) return V(); if (h === 'both') return (r[''] || V()).clone().add(r['2'] || V()).multiplyScalar(.5); return (r[h === 'hand2' ? '2' : ''] || V()).clone(); }
// new body skin: 18 muscle maps glow like the old body (red-orange, blended), plus shorts (both) and a sports top (female)
function mhSkinMat() {
  const m = new MeshPhysicalMaterial(SKIN), u = m.userData; u.m = [0, 1, 2, 3, 4].map(() => new Vector4()); u.cl = new Vector4(1, 0, 0, 0);
  m.onBeforeCompile = sh => {
    mh.M.dqsPatch(sh, mh.b);
    u.m.forEach((v, k) => { sh.uniforms['uM' + k] = { value: v }; }); sh.uniforms.uCl = { value: u.cl };
    const dec = [0, 1, 2, 3, 4].map(k => `attribute vec4 mus${k}; varying vec4 vM${k};`).join('\n');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + dec + '\nattribute vec4 cloth; varying vec4 vCl;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + [0, 1, 2, 3, 4].map(k => `vM${k} = mus${k};`).join(' ') + ' vCl = cloth;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + [0, 1, 2, 3, 4].map(k => `uniform vec4 uM${k}; varying vec4 vM${k};`).join('\n') + '\nuniform vec4 uCl; varying vec4 vCl;')
      .replace('#include <color_fragment>', `#include <color_fragment>
float cl = clamp(vCl.x * uCl.x + vCl.y * uCl.y, 0., 1.); cl = smoothstep(.46, .54, cl);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .095, .115), cl);
float mg = clamp(dot(vM0, uM0) + dot(vM1, uM1) + dot(vM2, uM2) + dot(vM3, uM3) + dot(vM4, uM4), 0., 1.); mg = mg * mg * (3. - 2. * mg) * (1. - cl * .6);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .17, .03), mg * .92);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.55, .1, .0) * mg * .35;');
  };
  m.customProgramCacheKey = () => 'mh-glow';
  return m;
}
function mhMuscles(list, effort) {
  const u = mh.b.mesh.material.userData; if (!u.m) return;
  const W = new Map(list.map(([m, w]) => [m, w])), k = effort ? .34 + .66 * effort : 0, names = mh.b.meta.muscles || [];
  const v = names.map(n => (W.get(n) || 0) * k); while (v.length < 20) v.push(0);
  u.m.forEach((q, i) => q.set(v[4 * i], v[4 * i + 1], v[4 * i + 2], v[4 * i + 3]));
  u.cl.set(1, curSex === 'f' ? 1 : 0, 0, 0);
}
// her hair: a short cap over the back and top of the head and a ponytail, fixed to the head bone
function mhHair() {
  const b = mh.b, geo = b.mesh.geometry, pos = geo.attributes.position, mp = geo.morphAttributes.position[0], si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const hi = b.meta.bones.indexOf('head'), bb = new Box3(), p = V();
  for (let i = 0; i < pos.count; i++) { if (si.getComponent(i, 0) !== hi || sw.getComponent(i, 0) < .6) continue; p.fromBufferAttribute(pos, i).add(V().fromBufferAttribute(mp, i)); bb.expandByPoint(p); }
  const c = bb.getCenter(V()), sz = bb.getSize(V()), g = new Group(), H0 = V(...b.meta.female.head.head);
  const cap = new Mesh(new SphereGeometry(1, 36, 24, 0, Math.PI * 2, 0, Math.PI * .56), hair);
  cap.scale.set(sz.x / 2 + .007, sz.y * .47 + .006, sz.z / 2 + .009); cap.position.set(0, sz.y * .07, -.008); cap.rotation.x = -.85;   // tipped back: covers top and back, leaves the face clear
  const tie = new Mesh(new SphereGeometry(.024, 16, 12), hair); tie.position.set(0, sz.y * .12, -sz.z / 2 - .012);
  const tail = new Mesh(new CylinderGeometry(.022, .008, .17, 14), hair); tail.position.set(0, sz.y * .12 - .085, -sz.z / 2 - .03); tail.rotation.x = -.35;
  g.add(cap, tie, tail); g.position.copy(c).sub(H0); g.visible = false;
  b.bones.head.add(g); mh.hair = g;
}
// pad fits saved with the app: [mesh number in the equipment, x, y, z] for each pad that moved
// (and [mesh number, 's', axis, factor] for an equipment leg stretched or shortened under a moved pad)
function padFitMap(st, list) { const ms = []; st.traverse(o => { if (o.isMesh) ms.push(o); }); const m = new Map(); m.scales = new Map();
  for (const e of list) { const o = ms[e[0]]; if (!o) continue; if (e[1] === 's') m.scales.set(o, [e[2], e[3]]); else m.set(o, V(e[1], e[2], e[3])); } return m; }
function padFitOf(exId, sex) { const c = propCache.get(exId), k = sex === 'f' ? 'f' : 'm'; if (!c || !c.fit[k]) return null; const ms = []; c.st.traverse(o => { if (o.isMesh) ms.push(o); });
  const off = c.fit[k], out = [];
  ms.forEach((o, i) => { const v = off.get(o); if (v && v.lengthSq() > 1e-10) out.push([i, +v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)]);
    const f = off.scales && off.scales.get(o); if (f) out.push([i, 's', f[0], +(+f[1]).toFixed(4)]); });
  return out; }
// pose from saved corrections (no measuring): for drawing every frame; parts only when a check needs them
function mhFast(J, o, parts) {
  if (!mh.parts) mhPartsInit();
  mh.M.setSex(mh.b, curSex);
  const one = m => Object.fromEntries(Object.entries(m || {}).map(([k, v]) => [k, v[0]]));
  mh.M.poseBody(mh.b, J, { grip: mh.M.gripFor(curEx), dy: o.dy || 0, lift: one(o.lift), flift: one(o.flift), elift: one(o.elift), hoff: o.hoff || {} });
  if (o.r) mhResid.set(J, Object.fromEntries(Object.entries(o.r).map(([k, v]) => [k, V(...v)]))); else mhResid.delete(J);
  if (parts) mhSkin();
  return mh.parts;
}
function mhDebug() { return mh; } if (typeof window !== 'undefined') window.__mhDebug = mhDebug;
function mhFix(spec) { curEx = spec.ex; if (!init() || !mh) return null; useBody(spec.sex); mhPose(spec.J, spec.init); return mh.final; }
function mhShow() {
  if (!mh) return; if (!mh.b.mesh.material.userData.m) { mh.b.mesh.material = mhSkinMat(); mhHair(); }
  if (mh.hair) mh.hair.visible = curSex === 'f';
  if (!mh.b.group.parent) scene.add(mh.b.group);
  body.visible = false; mh.b.group.visible = true;
}
// test helper (new body): how far each hand's palm is from where it should grip, and the gap between the skin and each pad
function probeContact(spec) {
  if (!init() || !mh) return null; curEx = spec.ex; useBody(spec.sex);
  pose(spec.J, spec.front, spec.mhOpts); props(spec.ex, spec.J, spec.kb || [], spec.fitPoses, spec.sex);
  const M = pose(spec.J, spec.front, spec.mhOpts), grip = mh.M.gripFor(spec.ex), out = { hands: {}, pads: [] };
  for (const s of ['', '2']) { const h = M['hand' + s]; if (!h || !grip || grip === 'floor' || grip === 'side' || grip === 'head') continue;
    const a = h.geometry.attributes.position, c = V(); for (let i = 0; i < a.count; i++) c.add(V(a.getX(i), a.getY(i), a.getZ(i))); c.multiplyScalar(1 / a.count);
    const fixed = (spec.ex.props || []).some(q => q.t === 'pullbar' || q.t === 'rail');
    const onRail = (spec.ex.props || []).some(q => q.t === 'rail');
    out.hands[s || '1'] = +c.distanceTo(P3(spec.J['hand' + s]).add(fixed ? V(0, onRail ? .025 : 0, 0) : rOf(spec.J, 'hand' + s))).toFixed(3);
    out.resid = Math.max(out.resid || 0, +rOf(spec.J, 'hand' + s).length().toFixed(3)); }
  const c = propCache.get(spec.ex.id); if (!c) return out;
  const pads = solidsOf(c.st).filter(sd => sd.o.material === pad);
  for (const sd of pads) { let best = 1e9; const q = V(), sc = sd.o.getWorldScale(V());
    for (const m of Object.values(M)) { const a = m.geometry.attributes.position;
      for (let i = 0; i < a.count; i += 2) { q.set(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix4(sd.inv); const bb = sd.bb;
        const dx = Math.max(bb.min.x - q.x, 0, q.x - bb.max.x), dy = Math.max(bb.min.y - q.y, 0, q.y - bb.max.y), dz = Math.max(bb.min.z - q.z, 0, q.z - bb.max.z);
        const d = Math.hypot(dx * sc.x, dy * sc.y, dz * sc.z); if (d < best) best = d; } }
    out.pads.push(+best.toFixed(3)); }
  return out;
}
window.Body3D = { ok: () => init(), draw, probeContact, mhFix, padFitOf, probe, probeProps, probeWeights, weightFix, mhReady: () => mhReady, mhOn: () => !!mh };
window.dispatchEvent(new Event('body3d-ready'));
