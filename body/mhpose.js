// MuscleSire: pose the MakeHuman body (body.glb) from the app's 3D joints.
// App space: x forward, y up, z sideways (side '' is +z, side '2' is -z), metres.
// MakeHuman space: x is the body's left, y up, z forward. The body's left (.L) is the app's side '2'.
// Solving happens in MakeHuman space; the body sits in a group turned 90 degrees so it shows in app space.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const toMH = (p) => new THREE.Vector3(-p[2], p[1], p[0]);          // app point -> MakeHuman space
const SIDES = [['', 'R'], ['2', 'L']];
const GRIP = .07;
export let LUMBAR = .25; export const setLumbar = v => { LUMBAR = v; };
export let HIP_K = .4; export const setHipK = v => { HIP_K = v; };
export let CURL_SIGN = 1; export const setCurlSign = v => { CURL_SIGN = v; };                             // app side -> MakeHuman side

export async function loadBody(url) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const meta = gltf.parser.json.extras, group = new THREE.Group();
  group.rotation.y = Math.PI / 2; group.add(gltf.scene);
  let mesh = null; gltf.scene.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
  mesh.frustumCulled = false;
  const bones = {}; for (const b of mesh.skeleton.bones) bones[b.name] = b;
  const body = { group, mesh, bones, meta, sex: null };
  setSex(body, 'm');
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

export function poseBody(body, Japp) {
  const { bones, H0, parent } = body, J = {}; for (const k in Japp) J[k] = toMH(Japp[k]);
  const W = {}, P = {};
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
  const back = new THREE.Quaternion().slerp(leanQ, LUMBAR).invert();
  W.root = back.clone().multiply(Wt); P.root = J.pelvis.clone().sub(hipC0.clone().sub(rest('root')).applyQuaternion(W.root));
  const lumb = new THREE.Quaternion().slerp(leanQ, LUMBAR / 5);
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
    const pdir = perp(pole.clone().sub(S), dir);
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
    const qc = new THREE.Quaternion().slerp(full, .12 * lift), qs = new THREE.Quaternion().slerp(full, .18 * lift);
    W[cl] = qc.clone().multiply(W.spine01);
    place(so); W[so] = qs.clone().multiply(W[cl]);
    place(ua);
    // the app's hand point is the grip (middle of the palm): aim the wrist a palm's length short of it
    const fore = J['hand' + s].clone().sub(J['elbow' + s]).normalize(), wristT = J['hand' + s].clone().sub(fore.multiplyScalar(GRIP));
    const qf = limb(ua, 'lowerarm01_' + X, 'wrist_' + X, 'upperarm02_' + X, 'lowerarm02_' + X, wristT, J['elbow' + s]);
    W['wrist_' + X] = qf.clone();
  }
  for (const [s, X] of SIDES) {
    // hip rhythm: the glute (pelvis bone) follows the thigh part of the way, so a deep hip bend
    // spreads over the whole bum instead of folding at one line
    const pv = 'pelvis_' + X, ul = 'upperleg01_' + X, args = ['lowerleg01_' + X, 'foot_' + X, 'upperleg02_' + X, 'lowerleg02_' + X, J['ankle' + s], J['knee' + s]];
    place(pv); W[pv] = W.root.clone(); place(ul);
    limb(ul, ...args);
    const thighTurn = W[ul].clone().multiply(W.root.clone().invert());
    W[pv] = new THREE.Quaternion().slerp(thighTurn, HIP_K).multiply(W.root); place(ul);
    limb(ul, ...args);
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
      const ang = (f === 1 ? [.1, .2, .2] : [.35, .45, .35])[j - 1] * (body.curl ?? 1);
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
  }
  body.group.updateMatrixWorld(true);
  return { P, J };
}
