// MuscleSire: pose the MakeHuman body (body.glb) from the app's 3D joints.
// App space: x forward, y up, z sideways (side '' is +z, side '2' is -z), metres.
// MakeHuman space: x is the body's left, y up, z forward. The body's left (.L) is the app's side '2'.
// Solving happens in MakeHuman space; the body sits in a group turned 90 degrees so it shows in app space.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const toMH = (p) => new THREE.Vector3(-p[2], p[1], p[0]);          // app point -> MakeHuman space
const SIDES = [['', 'R'], ['2', 'L']];
const GRIP = .07;
// which way each palm faces: 'over' (thumbs in, knuckles up/forward), 'under' (palms up), 'neutral' (palms face in),
// 'floor' (flat on the floor or a bench), or null (relaxed)
const UNDER = new Set(['chinup', 'preacher-curl', 'curl', 'kb-curl']);
const NEUTRAL = new Set(['hammer-curl', 'dips', 'face-pull', 'oh-ext', 'kb-oh-ext', 'kb-goblet-squat', 'kb-goblet-reverse-lunge', 'kb-halo', 'kb-around-the-world',
  'kb-figure-8', 'kb-clean', 'kb-row', 'kb-gorilla-row', 'kb-suitcase-deadlift', 'kb-suitcase-carry', 'kb-rack-carry', 'kb-front-squat', 'kb-racked-lunge',
  'kb-press', 'kb-bottoms-up-press', 'kb-push-press', 'kb-clean-press', 'kb-thruster', 'kb-half-kneeling-press', 'kb-floor-press', 'kb-windmill', 'kb-waiter-walk',
  'kb-turkish-get-up', 'kb-pullover', 'kb-situp', 'kb-dead-bug', 'kb-lateral-lunge', 'kb-cossack-squat', 'kb-side-bend', 'kb-good-morning', 'kb-glute-bridge', 'kb-calf-raise']);
const FLOOR_IDS = new Set(['pushup', 'plank', 'mountain-climber', 'bench-dip', 'kb-renegade-row']);
export function gripFor(ex) {
  if (!ex) return null; const id = ex.id, t = new Set((ex.props || []).map(p => p.t));
  if (FLOOR_IDS.has(id)) return 'floor';
  if (id === 'crunch') return 'head';
  if (id === 'glute-bridge') return 'side';   // lying, arms long on the floor beside the body
  if (UNDER.has(id)) return 'under';
  if (NEUTRAL.has(id)) return 'neutral';
  if (t.has('bar') || t.has('pullbar') || t.has('db') || t.has('kb') || t.has('handle') || t.has('cable')) return 'over';
  return null;
}
export let LUMBAR = .25; export const setLumbar = v => { LUMBAR = v; };
export let DQ_MIX = .5; export const setDqMix = (body, v) => { DQ_MIX = v; if (body) body.dqMixU.value = v; };
export let GLUTE_K = .7;
export let CLAV_K = .12, SCAP_K = .18; export const setShoulderK = (c, sc) => { CLAV_K = c; SCAP_K = sc; }; export const setGluteK = v => { GLUTE_K = v; };
export let HIP_K = .4; export const setHipK = v => { HIP_K = v; };
export let CURL_SIGN = 1; export const setCurlSign = v => { CURL_SIGN = v; };                             // app side -> MakeHuman side

// ---------- dual quaternion skinning: bends the skin round each joint and keeps its volume
// (straight-line blending squashes or balloons flesh at big bends: shoulders overhead, deep squats)
export function dqsPatch(sh, body) {
  const n = body.meta.bones.length;
  sh.uniforms.dqA = { value: body.dqA }; sh.uniforms.dqB = { value: body.dqB }; sh.uniforms.dqMix = body.dqMixU;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>\nuniform vec4 dqA[${n}]; uniform vec4 dqB[${n}]; uniform float dqMix;`)
    .replace('#include <skinbase_vertex>', `#include <skinbase_vertex>
      vec4 qa0 = dqA[int(skinIndex.x)], qb0 = dqB[int(skinIndex.x)], qa1 = dqA[int(skinIndex.y)], qb1 = dqB[int(skinIndex.y)];
      vec4 qa2 = dqA[int(skinIndex.z)], qb2 = dqB[int(skinIndex.z)], qa3 = dqA[int(skinIndex.w)], qb3 = dqB[int(skinIndex.w)];
      if (dot(qa0, qa1) < 0.) { qa1 = -qa1; qb1 = -qb1; } if (dot(qa0, qa2) < 0.) { qa2 = -qa2; qb2 = -qb2; } if (dot(qa0, qa3) < 0.) { qa3 = -qa3; qb3 = -qb3; }
      vec4 dA = qa0 * skinWeight.x + qa1 * skinWeight.y + qa2 * skinWeight.z + qa3 * skinWeight.w;
      vec4 dB = qb0 * skinWeight.x + qb1 * skinWeight.y + qb2 * skinWeight.z + qb3 * skinWeight.w;
      float dL = length(dA); dA /= dL; dB /= dL;`)
    .replace('#include <skinnormal_vertex>', `
      mat4 lbM = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW; lbM = bindMatrixInverse * lbM * bindMatrix;
      vec3 nL = (lbM * vec4(objectNormal, 0.)).xyz, nD = objectNormal + 2.0 * cross(dA.xyz, cross(dA.xyz, objectNormal) + dA.w * objectNormal);
      objectNormal = normalize(mix(nL, nD, dqMix));`)
    .replace('#include <skinning_vertex>', `
      vec3 pD = transformed + 2.0 * cross(dA.xyz, cross(dA.xyz, transformed) + dA.w * transformed) + 2.0 * (dA.w * dB.xyz - dB.w * dA.xyz + cross(dA.xyz, dB.xyz));
      vec3 pL = (lbM * vec4(transformed, 1.)).xyz;
      transformed = mix(pL, pD, dqMix);`);
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _t = new THREE.Vector3(), _s = new THREE.Vector3();
export function updateDQ(body) {
  const mesh = body.mesh, sk = mesh.skeleton;
  sk.bones.forEach((bone, i) => {
    _m.multiplyMatrices(mesh.bindMatrixInverse, bone.matrixWorld).multiply(sk.boneInverses[i]).multiply(mesh.bindMatrix);
    body.skM[i].copy(_m); _m.decompose(_t, _q, _s);
    body.dqA[i].set(_q.x, _q.y, _q.z, _q.w);
    // dual part = 0.5 * (t, 0) * q
    body.dqB[i].set(.5 * (_t.x * _q.w + _t.y * _q.z - _t.z * _q.y), .5 * (-_t.x * _q.z + _t.y * _q.w + _t.z * _q.x),
                    .5 * (_t.x * _q.y - _t.y * _q.x + _t.z * _q.w), -.5 * (_t.x * _q.x + _t.y * _q.y + _t.z * _q.z));
  });
}
// the same skinning on the CPU (for the checks), vertex i, into v (mesh space)
export function skinVertex(body, i, v) {
  const g = body.mesh.geometry, pos = g.attributes.position, mp = g.morphAttributes.position[0], si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const f = body.mesh.morphTargetInfluences[0] || 0;
  let px = pos.getX(i) + f * mp.getX(i), py = pos.getY(i) + f * mp.getY(i), pz = pos.getZ(i) + f * mp.getZ(i);
  const A = [0, 0, 0, 0], B = [0, 0, 0, 0]; let a0 = null;
  for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (!w) continue; const j = si.getComponent(i, k), qa = body.dqA[j], qb = body.dqB[j];
    let sgn = 1; if (a0) { if (a0.x * qa.x + a0.y * qa.y + a0.z * qa.z + a0.w * qa.w < 0) sgn = -1; } else a0 = qa;
    const ws = w * sgn; A[0] += qa.x * ws; A[1] += qa.y * ws; A[2] += qa.z * ws; A[3] += qa.w * ws; B[0] += qb.x * ws; B[1] += qb.y * ws; B[2] += qb.z * ws; B[3] += qb.w * ws; }
  const L = Math.hypot(A[0], A[1], A[2], A[3]); for (let k = 0; k < 4; k++) { A[k] /= L; B[k] /= L; }
  const [x, y, z, w] = A;
  // p + 2 a x (a x p + w p)
  const cx = y * pz - z * py + w * px, cy = z * px - x * pz + w * py, cz = x * py - y * px + w * pz;
  const rx = px + 2 * (y * cz - z * cy), ry = py + 2 * (z * cx - x * cz), rz = pz + 2 * (x * cy - y * cx);
  const tx = 2 * (w * B[0] - B[3] * x + (y * B[2] - z * B[1])), ty = 2 * (w * B[1] - B[3] * y + (z * B[0] - x * B[2])), tz = 2 * (w * B[2] - B[3] * z + (x * B[1] - y * B[0]));
  const k = body.dqMixU.value; if (k >= 1) return v.set(rx + tx, ry + ty, rz + tz);
  let lx = 0, ly = 0, lz = 0;
  for (let q = 0; q < 4; q++) { const w = sw.getComponent(i, q); if (!w) continue; const e = body.skM[si.getComponent(i, q)].elements;
    lx += w * (e[0] * px + e[4] * py + e[8] * pz + e[12]); ly += w * (e[1] * px + e[5] * py + e[9] * pz + e[13]); lz += w * (e[2] * px + e[6] * py + e[10] * pz + e[14]); }
  return v.set(lx + (rx + tx - lx) * k, ly + (ry + ty - ly) * k, lz + (rz + tz - lz) * k);
}

// read body.glb ourselves (it is our own simple file), so no extra loader library is needed
export async function loadBody(url) {
  const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf);
  const jlen = dv.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jlen))), bin = 20 + jlen + 8;
  const TA = { 5126: Float32Array, 5123: Uint16Array, 5121: Uint8Array, 5120: Int8Array }, N = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 };
  const acc = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = TA[a.componentType];
    return { arr: new T(buf.slice(bin + v.byteOffset, bin + v.byteOffset + v.byteLength)), n: N[a.type], norm: !!a.normalized }; };
  const attr = (i) => { const a = acc(i); return new THREE.BufferAttribute(a.arr, a.n, a.norm); };
  const pr = g.meshes[0].primitives[0], geo = new THREE.BufferGeometry();
  geo.setAttribute('position', attr(pr.attributes.POSITION)); geo.setAttribute('normal', attr(pr.attributes.NORMAL));
  geo.setAttribute('skinIndex', attr(pr.attributes.JOINTS_0)); geo.setAttribute('skinWeight', attr(pr.attributes.WEIGHTS_0));
  geo.setIndex(attr(pr.indices));
  for (let k = 0; k < 5; k++) if (pr.attributes['_MUS' + k] != null) geo.setAttribute('mus' + k, attr(pr.attributes['_MUS' + k]));   // muscle maps
  if (pr.attributes._CLOTH != null) geo.setAttribute('cloth', attr(pr.attributes._CLOTH));                                         // top and shorts
  geo.morphAttributes.position = [attr(pr.targets[0].POSITION)]; geo.morphAttributes.normal = [attr(pr.targets[0].NORMAL)];
  geo.morphTargetsRelative = true;
  const meta = g.extras, bones = {}, list = meta.bones.map(b => { const bone = new THREE.Bone(); bone.name = b; bones[b] = bone; return bone; });
  meta.bones.forEach((b, i) => { const p = meta.parents[i]; if (p) bones[p].add(bones[b]); });
  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xe9e6e2, roughness: .55 }));
  mesh.morphTargetInfluences = [0]; mesh.frustumCulled = false;
  const skel = new THREE.Skeleton(list), root = bones[meta.bones[meta.parents.indexOf(null)]];
  const group = new THREE.Group(), inner = new THREE.Group(); inner.add(root, mesh); group.add(inner); group.rotation.y = Math.PI / 2;
  mesh.bind(skel);
  const body = { group, mesh, bones, meta, sex: null, dqA: list.map(() => new THREE.Vector4(0, 0, 0, 1)), dqB: list.map(() => new THREE.Vector4()), skM: list.map(() => new THREE.Matrix4()), dqMixU: { value: DQ_MIX } };
  mesh.material.onBeforeCompile = sh => dqsPatch(sh, body); mesh.material.customProgramCacheKey = () => 'mh-dqs';
  setSex(body, 'm'); updateDQ(body);
  return body;
}

// male or female: move every joint to that body's own spot and rebind, so posing pivots in the right places
export function setSex(body, sex) {
  if (body.sex === sex) return;
  const H = body.meta[sex === 'f' ? 'female' : 'male'].head, { bones, meta } = body;
  body.mesh.morphTargetInfluences[0] = sex === 'f' ? 1 : 0;
  meta.bones.forEach((b, i) => {
    const p = meta.parents[i], bone = bones[b]; bone.quaternion.identity();
    bone.position.copy(V(H[b])).sub(p ? V(H[p]) : new THREE.Vector3());
  });
  body.group.updateMatrixWorld(true);
  body.mesh.bind(body.mesh.skeleton, body.mesh.matrixWorld);
  body.mesh.skeleton.calculateInverses();
  body.H0 = {}; for (const b of meta.bones) body.H0[b] = V(H[b]);
  body.parent = Object.fromEntries(meta.bones.map((b, i) => [b, meta.parents[i]]));
  body.sex = sex;
}

// rotation taking an orthonormal frame built from (a, b) at rest to the one built from (a2, b2) now
function frameRot(a, b, a2, b2) {
  const f = (p, q) => { const x = p.clone().normalize(), z = new THREE.Vector3().crossVectors(x, q).normalize(), y = new THREE.Vector3().crossVectors(z, x);
    return new THREE.Matrix4().makeBasis(x, y, z); };
  const m0 = f(a, b), m1 = f(a2, b2);
  return new THREE.Quaternion().setFromRotationMatrix(m1.multiply(m0.transpose()));
}
const perp = (v, axis) => v.clone().sub(axis.clone().multiplyScalar(v.dot(axis))).normalize();

export function poseBody(body, Japp, opts = {}) {
  const { bones, H0, parent } = body, J = {}; for (const k in Japp) J[k] = toMH(Japp[k]);
  const W = {}, P = {}, moved = new Set();
  const rest = (b) => H0[b];
  const place = (b) => { const p = parent[b]; P[b] = P[p].clone().add(H0[b].clone().sub(H0[p]).applyQuaternion(W[p])); };
  const setW = (b, q) => { W[b] = q; };
  const inherit = (b) => { place(b); W[b] = W[parent[b]].clone(); };

  // trunk frame: hips side to side, and pelvis up to the chest
  const hipC0 = rest('upperleg01_L').clone().add(rest('upperleg01_R')).multiplyScalar(.5);
  const shC0 = rest('upperarm01_L').clone().add(rest('upperarm01_R')).multiplyScalar(.5);
  const up0 = shC0.clone().sub(hipC0), side0 = rest('upperleg01_L').clone().sub(rest('upperleg01_R'));
  const up = J.chest.clone().sub(J.pelvis), side = J.hip2.clone().sub(J.hip);
  const Wt = frameRot(up0, side0, up, side);
  // lower back: the pelvis leans a little less than the trunk and the spine rounds to make up the rest
  const upW = up.clone().normalize(), leanQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), upW);
  // only round the back when upright or bent over (chest facing forward or down), never lying face up or leaning back
  const chestFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(Wt), lumbK = LUMBAR * Math.max(0, Math.min(1, 1 - chestFwd.y * 2.5));
  const back = new THREE.Quaternion().slerp(leanQ, lumbK).invert();
  W.root = back.clone().multiply(Wt); P.root = J.pelvis.clone().sub(hipC0.clone().sub(rest('root')).applyQuaternion(W.root));
  if (opts.dy) P.root.y += opts.dy;              // lifts or lowers the whole body onto the floor (measured on the skin)
  // feet on the floor: settle each foot by its own skin (opts.flift), and if a leg is too short to reach its foot, drop the hips
  for (const [s] of SIDES) if (opts.flift && opts.flift[s]) { J['ankle' + s].y += opts.flift[s]; J['toe' + s].y += opts.flift[s]; }
  { let drop = 0; const sideN = side.clone().normalize();
    for (const [s, X] of SIDES) { const wf = Math.max(0, Math.min(1, (.2 - J['ankle' + s].y) / .08)); if (!wf) continue;   // fades out as the foot rises, so a hanging body doesn't jump
      const hip = J.pelvis.clone().add(sideN.clone().multiplyScalar((X === 'L' ? 1 : -1) * rest('upperleg01_L').distanceTo(rest('upperleg01_R')) / 2));
      const len = (rest('lowerleg01_' + X).distanceTo(rest('upperleg01_' + X)) + rest('foot_' + X).distanceTo(rest('lowerleg01_' + X))) * .985;
      const d = hip.distanceTo(J['ankle' + s]); if (d > len) drop = Math.max(drop, (d - len) * wf); }
    P.root.y -= drop; }
  const lumb = new THREE.Quaternion().slerp(leanQ, lumbK / 5);
  // shoulders can twist against the hips (windmill, halo): spread it over the five spine bones
  const upN = up.clone().normalize(), hs = perp(side, upN), ss = perp(J.sh2.clone().sub(J.sh), upN);
  const twist = Math.atan2(new THREE.Vector3().crossVectors(hs, ss).dot(upN), hs.dot(ss));
  const qTw = new THREE.Quaternion().setFromAxisAngle(upN, twist / 5);
  for (const b of ['spine05', 'spine04', 'spine03', 'spine02', 'spine01']) { place(b); W[b] = qTw.clone().multiply(lumb).multiply(W[parent[b]]); }
  // neck and head: turn the neck toward the head, spread over three bones
  { place('neck01'); const cur = rest('head').clone().sub(rest('neck01')).applyQuaternion(W.spine01).normalize();
    // keep the body's own neck angle, and add only how far the app's neck leans away from its trunk
    const lean = new THREE.Quaternion().setFromUnitVectors(upN, J.head.clone().sub(J.neck).normalize());
    const want = cur.clone().applyQuaternion(lean), d = new THREE.Quaternion().setFromUnitVectors(cur, want);
    const part = new THREE.Quaternion().slerp(d, 1 / 3);
    for (const b of ['neck01', 'neck02', 'neck03']) { if (b !== 'neck01') place(b); W[b] = part.clone().multiply(W[parent[b]]); }
    inherit('head'); }

  // two-bone limb: root joint r, middle joint m, end joint e; reach target T with the middle joint pointing at pole
  const limb = (r, m, e, tw1, tw2, T, pole, rhythm) => {
    const a = rest(m).distanceTo(rest(r)), b = rest(e).distanceTo(rest(m)), S = P[r];
    let d = T.clone().sub(S); const L = d.length(); const dl = Math.min(L, (a + b) * .999, ) , dir = d.normalize();
    // which way the knee or elbow faces. The app's middle joint says so when the limb is bent; when it is nearly straight
    // that point sits on the line and a hair either side would flip the whole limb, so blend toward the way it faced at rest,
    // swung round with the limb (no twist added)
    const rr0 = rest(r), rdir0 = rest(e).clone().sub(rr0).normalize(), rm0 = rest(m).clone().sub(rr0);
    let rpole0 = rm0.clone().sub(rdir0.clone().multiplyScalar(rm0.dot(rdir0))); if (rpole0.length() < .004) rpole0 = new THREE.Vector3(0, 0, 1); rpole0.normalize();
    const Wpar = W[parent[r]] || new THREE.Quaternion(), dirRestNow = rdir0.clone().applyQuaternion(Wpar);
    const fall = perp(rpole0.clone().applyQuaternion(Wpar).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(dirRestNow, dir)), dir);
    const pv = pole.clone().sub(S), pOff = pv.sub(dir.clone().multiplyScalar(pv.dot(dir))), wp = Math.max(0, Math.min(1, (pOff.length() - .02) / .06));
    // turn from the rest way toward the app's way by the blend amount (a straight mix of two near-opposite ways would cancel out and flip).
    // A knee can't point backwards, so when the app's knee sits on the back side of the line, the rest way wins
    const fn = fall.clone().normalize(); let pdir = fn;
    if (pOff.lengthSq() > 1e-10) {
      const pn = pOff.clone().normalize(), c = Math.max(-1, Math.min(1, pn.dot(fn)));
      if (r.startsWith('upperleg')) {
        const w = wp * Math.max(0, Math.min(1, (c + .2) / .6)), ang = Math.atan2(new THREE.Vector3().crossVectors(fn, pn).dot(dir), c) * w;
        pdir = fn.clone().applyAxisAngle(dir, ang).normalize();
      } else pdir = pn.multiplyScalar(wp).add(fn.clone().multiplyScalar(1 - wp)).normalize();   // arms: as before (checked against every grip)
    }
    const x = (a * a - b * b + dl * dl) / (2 * dl), h = Math.sqrt(Math.max(0, a * a - x * x));
    const M = S.clone().add(dir.clone().multiplyScalar(x)).add(pdir.clone().multiplyScalar(h)), E = S.clone().add(dir.clone().multiplyScalar(dl));
    // rest pole: which way the middle joint pointed at rest (the arm is slightly bent at rest; for a straight leg use knee-forward)
    const rr = rest(r), rm = rest(m), re = rest(e), rdir = re.clone().sub(rr).normalize();
    let rpole = rm.clone().sub(rr).sub(rdir.clone().multiplyScalar(rm.clone().sub(rr).dot(rdir)));
    if (rpole.length() < .004) rpole = new THREE.Vector3(0, 0, 1); rpole.normalize();
    // the rest pole, carried by the parent's turn, picks the twist
    const q1 = frameRot(rm.clone().sub(rr), rpole, M.clone().sub(S), pdir.clone());
    W[r] = q1; if (tw1) { place(tw1); W[tw1] = q1.clone(); }
    place(m); P[m] = M;
    const q2 = frameRot(re.clone().sub(rm), rpole, E.clone().sub(M), pdir.clone());
    W[m] = q2; if (tw2) { place(tw2); W[tw2] = q2.clone(); }
    place(e); return q2;
  };

  for (const [s, X] of SIDES) {
    // shoulder rhythm: the collarbone and shoulder blade follow the arm part of the way, more the higher the arm goes
    const cl = 'clavicle_' + X, so = 'shoulder01_' + X, ua = 'upperarm01_' + X;
    place(cl); W[cl] = W.spine01.clone();
    place(so); W[so] = W.spine01.clone(); place(ua);
    const armRest = rest('lowerarm01_' + X).clone().sub(rest(ua)).applyQuaternion(W.spine01).normalize();
    const armNow = J['elbow' + s].clone().sub(P[ua]).normalize();
    const lift = Math.max(0, Math.min(1, (armNow.dot(upN) + .3) / 1.3));   // 0 arm hanging, 1 straight overhead
    const full = new THREE.Quaternion().setFromUnitVectors(armRest, armNow);
    // if the hand can't reach its target, the shoulder blade reaches further toward it (up to a point)
    const reachLen = rest('lowerarm01_' + X).distanceTo(rest(ua)) + rest('wrist_' + X).distanceTo(rest('lowerarm01_' + X));
    const handT = J['hand' + s].clone().sub(J['hand' + s].clone().sub(J['elbow' + s]).normalize().multiplyScalar(GRIP));
    const toHand = new THREE.Quaternion().setFromUnitVectors(armRest, handT.clone().sub(P[ua]).normalize());
    let extra = 0;
    for (let it = 0; it < 6; it++) {
      const qc = new THREE.Quaternion().slerp(full, CLAV_K * lift).multiply(new THREE.Quaternion().slerp(toHand, extra * .4));
      const qs = new THREE.Quaternion().slerp(full, SCAP_K * lift).multiply(new THREE.Quaternion().slerp(toHand, extra * .6));
      W[cl] = qc.clone().multiply(W.spine01);
      place(so); W[so] = qs.clone().multiply(W[cl]);
      place(ua);
      if (handT.distanceTo(P[ua]) <= reachLen * .995 || extra >= .3) break;
      extra += .06;
    }
    // the app's hand point is the grip (middle of the palm): aim the wrist a palm's length short of it
    const fore = J['hand' + s].clone().sub(J['elbow' + s]).normalize();
    // flat hand (push-up, plank, bench dip): palm on the surface, fingers forward, wrist just behind and above the hand point
    const side = opts.grip === 'side', flat = opts.grip === 'floor' || side, fwdH = new THREE.Vector3(0, 0, 1).applyQuaternion(W.root); fwdH.y = 0; fwdH.normalize();
    const toFeet = new THREE.Vector3(0, -1, 0).applyQuaternion(W.root); toFeet.y = 0; toFeet.normalize();
    const wristT = flat ? J['hand' + s].clone().sub((side ? toFeet : fwdH).clone().multiplyScalar(.06)).add(new THREE.Vector3(0, .03, 0)) : J['hand' + s].clone().sub(fore.multiplyScalar(GRIP));
    if (opts.grip === 'head') {   // hands at the head: the wrist goes beside this body's own ear
      const hu = new THREE.Vector3(0, 1, 0).applyQuaternion(W.head), hf = new THREE.Vector3(0, 0, 1).applyQuaternion(W.head);
      const hs = rest(ua).clone().sub(rest('upperarm01_' + (X === 'L' ? 'R' : 'L'))).applyQuaternion(W.head).normalize();
      wristT.copy(P.head).addScaledVector(hu, .02).addScaledVector(hs, .1).addScaledVector(hf, -.01);
    }
    if (opts.lift && opts.lift[s]) wristT.y += opts.lift[s];
    if (opts.hoff && opts.hoff[s]) wristT.add(toMH(opts.hoff[s]));   // measured on the skin: puts the middle of the fist on the handle
    let elbowPole = J['elbow' + s];
    if (side) { const o2 = rest(ua).clone().sub(rest('upperarm01_' + (X === 'L' ? 'R' : 'L'))).applyQuaternion(W.root); o2.y = 0; o2.normalize();
      elbowPole = P[ua].clone().addScaledVector(o2, .35); elbowPole.y = J['hand' + s].y + .02; }   // any bend goes out sideways along the floor
    if (opts.grip === 'head') { const out = rest(ua).clone().sub(rest('upperarm01_' + (X === 'L' ? 'R' : 'L'))).applyQuaternion(W.spine01).normalize(); elbowPole = P[ua].clone().addScaledVector(out, .4); }   // elbows out wide
    if (opts.elift && opts.elift[s]) { elbowPole = elbowPole.clone(); elbowPole.y += opts.elift[s] * 3; }   // lifts an elbow off the floor
    const qf = limb(ua, 'lowerarm01_' + X, 'wrist_' + X, 'upperarm02_' + X, 'lowerarm02_' + X, wristT, elbowPole);
    W['wrist_' + X] = qf.clone();
    // grip: roll the forearm so the palm faces the right way (most of the turn in the lower forearm, like a real one)
    const g = opts.grip;
    if (g) {
      const la1 = 'lowerarm01_' + X, la2 = 'lowerarm02_' + X, wr = 'wrist_' + X;
      const f = P[wr].clone().sub(P[la1]).normalize();
      const across = rest('finger5-1_' + X).clone().sub(rest('finger2-1_' + X)).applyQuaternion(W[wr]);
      const other = X === 'L' ? 'R' : 'L', outward = rest(ua).clone().sub(rest('upperarm01_' + other)).applyQuaternion(W.spine01).normalize();
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(W.spine01), upb = new THREE.Vector3(0, 1, 0).applyQuaternion(W.spine01);
      let want = g === 'head' ? outward.clone().negate() : g === 'under' ? outward.clone().negate() : g === 'neutral' ? fwd.clone().add(upb).negate() : outward.clone();
      // when the forearm points along the wanted direction it gives no turn to aim for and would flip half a turn:
      // blend in a backup direction as it fades (over: thumbs forward, under: thumbs back, neutral: thumbs up)
      const backup = g === 'under' ? fwd.clone() : g === 'neutral' ? upb.clone() : fwd.clone().negate();
      const wp = want.clone().sub(f.clone().multiplyScalar(want.dot(f))), wl = wp.length() / Math.max(1e-6, want.length());
      const bp = backup.clone().sub(f.clone().multiplyScalar(backup.dot(f))).normalize();
      const mixB = Math.max(0, Math.min(1, (.45 - wl) / .35));
      const c = perp(across, f), d = wp.normalize().multiplyScalar(1 - mixB).add(bp.multiplyScalar(mixB)).normalize();
      if (c.lengthSq() > .5 && d.lengthSq() > .5) {
        let th = Math.atan2(new THREE.Vector3().crossVectors(c, d).dot(f), c.dot(d));
        const r1 = new THREE.Quaternion().setFromAxisAngle(f, th / 3), r = new THREE.Quaternion().setFromAxisAngle(f, th);
        W[la1] = r1.clone().multiply(W[la1]); place(la2); W[la2] = r.clone().multiply(W[la2]); place(wr); W[wr] = r.clone().multiply(W[wr]);
      }
      if (g === 'head') {   // hands lightly at the sides of the head: fingers back toward the ears, palms in
        const fing = rest('finger3-1_' + X).clone().sub(rest('wrist_' + X)), acr = rest('finger5-1_' + X).clone().sub(rest('finger2-1_' + X));
        const fb = new THREE.Vector3(0, 0, 1).applyQuaternion(W.head).negate().add(new THREE.Vector3(0, 1, 0).applyQuaternion(W.head).multiplyScalar(.35));
        W[wr] = frameRot(fing, acr, fb, new THREE.Vector3(0, 1, 0).applyQuaternion(W.head).negate());
      }
      if (g === 'side') {   // palm down beside the body, fingers toward the feet
        const fing = rest('finger3-1_' + X).clone().sub(rest('wrist_' + X)), acr = rest('finger5-1_' + X).clone().sub(rest('finger2-1_' + X));
        const out2 = rest(ua).clone().sub(rest('upperarm01_' + other)).applyQuaternion(W.root); out2.y = 0; out2.normalize();
        const tf = new THREE.Vector3(0, -1, 0).applyQuaternion(W.root); tf.y = 0; tf.normalize();
        W[wr] = frameRot(fing, acr, tf, out2.clone().cross(tf).cross(tf).negate().length() > .5 ? out2 : out2);
      }
      if (g === 'floor') {   // bend the wrist back so the hand lies flat
        const fing = rest('finger3-1_' + X).clone().sub(rest('wrist_' + X)), acr = rest('finger5-1_' + X).clone().sub(rest('finger2-1_' + X));
        const fwdB = new THREE.Vector3(0, 0, 1).applyQuaternion(W.root); fwdB.y = 0; fwdB.normalize();
        const out2 = rest(ua).clone().sub(rest('upperarm01_' + other)); out2.y = 0; out2.normalize();
        W[wr] = frameRot(fing, acr, fwdB, out2);
      }
    }
  }
  for (const [s, X] of SIDES) {
    // hip rhythm: the glute (pelvis bone) follows the thigh part of the way, so a deep hip bend
    // spreads over the whole bum instead of folding at one line
    const pv = 'pelvis_' + X, ul = 'upperleg01_' + X, args = ['lowerleg01_' + X, 'foot_' + X, 'upperleg02_' + X, 'lowerleg02_' + X, J['ankle' + s], J['knee' + s]];
    place(pv); W[pv] = W.root.clone(); place(ul);
    limb(ul, ...args);
    const thighTurn = W[ul].clone().multiply(W.root.clone().invert());
    const hipAt = P[ul].clone();
    W[pv] = new THREE.Quaternion().slerp(thighTurn, HIP_K).multiply(W.root); place(ul);
    P[ul] = hipAt; moved.add(ul);                       // the glute turns, the hip joint stays where it was
    limb(ul, ...args);
    // sit-bone helper: the lower bum turns about halfway with the thigh, round the sit bone
    const gl = 'glute_' + X; if (bones[gl]) { place(gl); W[gl] = new THREE.Quaternion().slerp(W[ul].clone().multiply(W[pv].clone().invert()), GLUTE_K).multiply(W[pv]); }
    // foot: point the toes where the app's toe is, keeping the sole flat to the shin's turn
    const f = 'foot_' + X, t = 'toe1-1_' + X;
    const fr = rest(t).clone().sub(rest(f)), want = J['toe' + s].clone().sub(P[f]);
    const cur = fr.clone().applyQuaternion(W['lowerleg01_' + X]).normalize();
    W[f] = new THREE.Quaternion().setFromUnitVectors(cur, want.normalize()).multiply(W['lowerleg01_' + X]);
    place(t); W[t] = W[f].clone();
  }
  // fingers: a relaxed curl (grip comes in part 3): each finger joint turns about the knuckle line
  for (const [, X] of SIDES) {
    const across = rest('finger5-1_' + X).clone().sub(rest('finger2-1_' + X)).normalize();
    const ax = across.applyQuaternion(W['wrist_' + X]).multiplyScalar(X === 'L' ? 1 : -1).multiplyScalar(CURL_SIGN);
    for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) {
      const b = `finger${f}-${j}_${X}`; if (!bones[b]) continue; place(b);
      const gc = opts.grip === 'floor' || opts.grip === 'side' ? .25 : opts.grip === 'head' ? .8 : opts.grip ? 2.5 : 1, ang = (f === 1 ? [.3, .35, .3] : [.35, .45, .35])[j - 1] * gc * (f === 1 && opts.grip && opts.grip !== 'floor' && opts.grip !== 'side' && opts.grip !== 'head' ? .9 : 1);
      W[b] = new THREE.Quaternion().setFromAxisAngle(ax, ang).multiply(W[parent[b]]);
    }
  }
  // everything not set (fingers, hand bones) follows its parent
  for (const b of body.meta.bones) if (!W[b]) { place(b); W[b] = W[parent[b]].clone(); }

  // world turns -> each bone's own turn
  for (const b of body.meta.bones) {
    const bone = bones[b], p = parent[b];
    if (!p) { bone.position.copy(P[b]); bone.quaternion.copy(W[b]); }
    else bone.quaternion.copy(W[p].clone().invert().multiply(W[b]));
    if (p && moved.has(b)) bone.position.copy(P[b].clone().sub(P[p]).applyQuaternion(W[p].clone().invert()));
    else if (p) bone.position.copy(H0[b]).sub(H0[p]);
  }
  body.group.updateMatrixWorld(true); updateDQ(body);
  return { P, J };
}
