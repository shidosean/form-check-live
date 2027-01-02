# MuscleSire body prep (part 1): MakeHuman CC0 base mesh -> one skinned GLB, male base + female morph.
import json, struct, sys, numpy as np
D = '/tmp/mh/makehuman/makehuman/data/'; T = D + 'targets/macrodetails/'
V, faces = [], []; grp = None
for ln in open(D + '3dobjs/base.obj'):
    if ln.startswith('v '): V.append([float(x) for x in ln.split()[1:4]])
    elif ln.startswith('g '): grp = ln.split()[1]
    elif ln.startswith('f ') and grp == 'body': faces.append([int(p.split('/')[0]) - 1 for p in ln.split()[1:]])
V0 = np.array(V)

def target(name):
    d = np.zeros_like(V0)
    for ln in open(T + name):
        if ln[0] in '#\n': continue
        p = ln.split(); d[int(p[0])] = [float(x) for x in p[1:4]]
    return d

def build(sex, muscle, lean, height):
    v = V0.copy()
    for race in ('african', 'asian', 'caucasian'): v += target(f'{race}-{sex}-young.target') / 3   # MakeHuman's default mix
    v += muscle * target(f'universal-{sex}-young-maxmuscle-averageweight.target')
    v += lean * target(f'universal-{sex}-young-averagemuscle-minweight.target')
    v += height * target(f'height/{sex}-young-averagemuscle-averageweight-maxheight.target')
    return v

SMOOTH = int(sys.argv[2]) if len(sys.argv) > 2 else 8
SPEC = dict(male=('male', .8, .35, .08), female=('female', .45, .3, .15))   # fit, lean, a little taller than average
VM, VF = build(*SPEC['male']), build(*SPEC['female'])

# keep only the body (drop helper and joint shapes), triangulate quads
used = sorted({i for f in faces for i in f}); remap = {o: n for n, o in enumerate(used)}
tris = []
for f in faces:
    f = [remap[i] for i in f]
    tris += [[f[0], f[1], f[2]]] + ([[f[0], f[2], f[3]]] if len(f) == 4 else [])
tris = np.array(tris, dtype=np.uint16)

# skeleton: keep the bones the moves need (plus fingers for a grip); everything else folds into its nearest kept parent
sk = json.load(open(D + 'rigs/default.mhskel')); B = sk['bones']; JO = sk['joints']
KEEP = {'root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'head'}
for s in ('L', 'R'):
    KEEP |= {f'{b}.{s}' for b in ('clavicle', 'shoulder01', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist',
                                  'pelvis', 'upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02', 'foot', 'toe1-1')}
    KEEP |= {f'finger{a}-{b}.{s}' for a in range(1, 6) for b in range(1, 4)}
def kept(b):
    while b not in KEEP: b = B[b]['parent']
    return b
order = []                                           # parents before children
def visit(b):
    if b in order: return
    p = B[b]['parent'] if b in B else None
    if p: visit(kept(p))
    order.append(b)
for b in sorted(KEEP): visit(b)
GLUTE = ['glute.L', 'glute.R']            # helper bones at the sit bones (not in MakeHuman's skeleton)
order += GLUTE
bi = {b: i for i, b in enumerate(order)}
def parent_of(b):
    if b in GLUTE: return 'pelvis.' + b[-1]
    p = B[b]['parent']; return kept(p) if p else None
def joints_at(v):
    H = {b: v[JO[B[b]['head']]].mean(0) for b in order if b not in GLUTE}, {b: v[JO[B[b]['tail']]].mean(0) for b in order if b not in GLUTE}
    for g in GLUTE:   # sit bone: 7 cm below and 6 cm behind the hip joint
        hip = H[0]['upperleg01.' + g[-1]]; H[0][g] = hip + np.array([0, -.7, -.6]); H[1][g] = H[0][g] + np.array([0, -.5, 0])
    return H

W = json.load(open(D + 'rigs/default_weights.mhw'))['weights']
nv = len(used); acc = np.zeros((nv, len(order)))
for b, lst in W.items():
    if b not in B: continue
    k = bi[kept(b)]
    for vi, w in lst:
        if vi in remap: acc[remap[vi], k] += w
# smooth the weights over the skin so neighbouring points move together (stops tears at the shoulder and hip)
import scipy.sparse as sp
E2 = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]]).astype(np.int64)
A = sp.coo_matrix((np.ones(len(E2) * 2), (np.r_[E2[:, 0], E2[:, 1]], np.r_[E2[:, 1], E2[:, 0]])), shape=(nv, nv)).tocsr(); A.data[:] = 1
Dn = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)); Avg = Dn @ A
for _ in range(SMOOTH): acc = .5 * acc + .5 * (Avg @ acc)
# the lower bum: most of its thigh weight moves to the glute helper (it turns about the sit bone, not the hip joint)
Pr = VM[used] * .1   # metres
for X in ('L', 'R'):
    hip = VM[JO[B['upperleg01.' + X]['head']]].mean(0) * .1; sg = 1 if X == 'L' else -1
    rel = Pr - hip; back = np.clip((-rel[:, 2] - .0) / .03, 0, 1)
    hgt = np.clip((rel[:, 1] + .24) / .05, 0, 1) * np.clip((.06 - rel[:, 1]) / .05, 0, 1)
    side = np.clip((rel[:, 0] * sg + .11) / .04, 0, 1) * np.clip((.1 - rel[:, 0] * sg) / .04, 0, 1)
    f = .75 * back * hgt * side
    for _ in range(10): f = .5 * f + .5 * (Avg @ f)          # blend the edge of the helper's zone along the skin
    th = [bi[b] for b in order if b.startswith('upperleg') and b.endswith(X)]
    moved = acc[:, th].sum(1) * f
    for k in th: acc[:, k] *= (1 - f)
    acc[:, bi['glute.' + X]] += moved
    print('glute', X, 'points', int((f > .3).sum()))
top = np.argsort(-acc, 1)[:, :4]; tw = np.take_along_axis(acc, top, 1)
tw[tw < .01] = 0; tw = tw / np.maximum(tw.sum(1, keepdims=True), 1e-9)
assert (tw.sum(1) > .99).all(), 'vertex with no bone'
wq = np.round(tw * 255).astype(np.int32); wq[:, 0] += 255 - wq.sum(1)          # ubyte weights that add up exactly
joints4 = np.where(tw > 0, top, 0).astype(np.uint8)

S = 0.1                                              # MakeHuman works in decimetres
def body_arrays(v):
    p = (v[used] * S).astype(np.float32); p[:, 1] -= p[:, 1].min()              # feet on the floor
    n = np.zeros_like(p); a, b, c = p[tris[:, 0]], p[tris[:, 1]], p[tris[:, 2]]; fn = np.cross(b - a, c - a)
    for k in range(3): np.add.at(n, tris[:, k], fn)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    return p, n
# mannequin finish: smooth the nipples away (a small patch round the tip of each breast)
Wb = json.load(open(D + 'rigs/default_weights.mhw'))['weights']
def mannequin(v):
    v = v.copy(); sub = v[used]
    for side in ('L', 'R'):
        ids = [remap[i] for i, w in Wb['breast.' + side] if i in remap and w > .3]
        tip = sub[ids][np.argmax(sub[ids][:, 2])]
        patch = np.where(np.linalg.norm(sub - tip, axis=1) < .5)[0]           # about 5 cm
        inner = patch[np.linalg.norm(sub[patch] - tip, axis=1) < .42]
        for _ in range(60):                                                  # Taubin smoothing: removes the bump without flattening the breast
            for lam in (.6, -.63): sub[inner] = sub[inner] + lam * ((Avg @ sub)[inner] - sub[inner])
    v[used] = sub; return v
VM, VF = mannequin(VM), mannequin(VF)
PM, NM = body_arrays(VM); PF, NF = body_arrays(VF)
hm, tm = joints_at(VM); hf, tf = joints_at(VF)
offM, offF = VM[used][:, 1].min(), VF[used][:, 1].min()

# ---- muscle maps (18 channels) and clothing (top, shorts), painted in the rest pose with soft edges
MUS = ['quads', 'hams', 'adductors', 'hipflexors', 'calves', 'biceps', 'triceps', 'delts', 'forearms',
       'chest', 'abs', 'obliques', 'lats', 'upperback', 'lowerback', 'glutes', 'serratus', 'traps']
P0 = PM.astype(np.float64); H = {b: hm[b] * S - np.array([0, offM * S, 0]) for b in order}
dom = np.array([order[top[i, 0]] for i in range(nv)])
def band(x, a, b, f):                      # 1 inside [a, b], soft edges of width f
    return np.clip((x - a) / f + .5, 0, 1) * np.clip((b - x) / f + .5, 0, 1)
def angd(a, c): return np.abs((a - c + np.pi) % (2 * np.pi) - np.pi)
def sector(ph, c, w, f=.35): return np.clip((w - angd(ph, c)) / f + .5, 0, 1)
Wm = np.zeros((nv, 20)); M_ = {m: i for i, m in enumerate(MUS)}
def limb(mask, A, B, front):
    ax = B - A; L = np.linalg.norm(ax); ax /= L; q = P0[mask] - A; t = q @ ax / L
    r = q - np.outer(q @ ax, ax); f = front - ax * (front @ ax); f /= np.linalg.norm(f); sd = np.cross(ax, f)
    return t, np.arctan2(r @ sd, r @ f)
for X in ('L', 'R'):
    sg = 1 if X == 'L' else -1                  # MakeHuman left is +x; the inner side of this limb points to -sg*x
    # thigh
    m = np.char.startswith(dom, 'upperleg') & np.char.endswith(dom, X)
    t, ph = limb(m, H['upperleg01.' + X], H['lowerleg01.' + X], np.array([0, 0, 1.]))
    # make +pi/2 the inner side whichever leg this is
    sdv = np.cross((H['lowerleg01.' + X] - H['upperleg01.' + X]) / np.linalg.norm(H['lowerleg01.' + X] - H['upperleg01.' + X]), [0, 0, 1.])
    if sdv[0] * sg > 0: ph = -ph
    idx = np.where(m)[0]
    Wm[idx, M_['quads']] = band(t, .1, .92, .12) * sector(ph, .25, 1.75)
    Wm[idx, M_['hams']] = band(t, .12, .88, .12) * sector(ph, np.pi - .2, 1.55)
    Wm[idx, M_['adductors']] = band(t, .0, .55, .15) * sector(ph, np.pi / 2, .7)
    Wm[idx, M_['hipflexors']] = band(t, -.1, .18, .1) * sector(ph, .2, 1.0)
    Wm[idx, M_['glutes']] = np.maximum(Wm[idx, M_['glutes']], band(t, -.3, .1, .1) * sector(ph, np.pi - .4, 1.3))
    # shin
    m = np.char.startswith(dom, 'lowerleg') & np.char.endswith(dom, X); idx = np.where(m)[0]
    t, ph = limb(m, H['lowerleg01.' + X], H['foot.' + X], np.array([0, 0, 1.]))
    Wm[idx, M_['calves']] = band(t, .05, .62, .12) * sector(ph, np.pi, 1.7)
    # upper arm (front of the arm is +z in the rest pose)
    m = np.char.startswith(dom, 'upperarm') & np.char.endswith(dom, X); idx = np.where(m)[0]
    t, ph = limb(m, H['upperarm01.' + X], H['lowerarm01.' + X], np.array([0, 0, 1.]))
    Wm[idx, M_['biceps']] = band(t, .2, .9, .12) * sector(ph, 0, 1.5)
    Wm[idx, M_['triceps']] = band(t, .1, .9, .12) * sector(ph, np.pi, 1.6)
    Wm[idx, M_['delts']] = band(t, -.3, .3, .12)
    m = (np.char.startswith(dom, 'shoulder01') | np.char.startswith(dom, 'clavicle')) & np.char.endswith(dom, X); idx = np.where(m)[0]
    Wm[idx, M_['delts']] = np.clip((P0[idx, 0] * sg - .12) / .04, 0, 1)        # the outer cap, not the collarbone
    # forearm
    m = np.char.startswith(dom, 'lowerarm') & np.char.endswith(dom, X); idx = np.where(m)[0]
    t, ph = limb(m, H['lowerarm01.' + X], H['wrist.' + X], np.array([0, 0, 1.]))
    Wm[idx, M_['forearms']] = band(t, -.05, .8, .12)
    # glute (pelvis bone)
    m = np.char.startswith(dom, 'pelvis') & np.char.endswith(dom, X); idx = np.where(m)[0]
    Wm[idx, M_['glutes']] = np.maximum(Wm[idx, M_['glutes']], np.clip((-(P0[idx, 2]) + .0) / .04 + .5, 0, 1))
# trunk: height t from the hips (0) to the shoulders (1), angle round the body (0 front, pi back, pi/2 sides)
hipY = (H['upperleg01.L'][1] + H['upperleg01.R'][1]) / 2; shY = (H['upperarm01.L'][1] + H['upperarm01.R'][1]) / 2
trunk = np.isin(dom, ['root', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03']) | np.char.startswith(dom, 'pelvis')
idx = np.where(trunk)[0]; y = P0[idx, 1]; t = (y - hipY) / (shY - hipY)
# centre of the body at each height: middle of the front and back skin
zs = P0[idx, 2]
hb = np.linspace(y.min(), y.max(), 60); zmid = np.array([(lambda z: (z.max() + z.min()) / 2 if len(z) else 0)(zs[np.abs(y - h) < .02]) for h in hb])
zc = np.interp(y, hb, zmid); ph = np.arctan2(np.abs(P0[idx, 0]), P0[idx, 2] - zc)   # |x|: both sides the same
ax_ = np.abs(P0[idx, 0])
Wm[idx, M_['chest']] = band(t, .62, .95, .07) * sector(ph, 0, 1.2) * (ax_ < .19)
Wm[idx, M_['abs']] = band(t, .12, .62, .06) * np.clip((.085 - ax_) / .03 + .5, 0, 1) * (ph < 1.0)
Wm[idx, M_['obliques']] = band(t, .12, .6, .08) * sector(ph, 1.25, .5)
Wm[idx, M_['serratus']] = band(t, .5, .78, .08) * sector(ph, 1.5, .35)
Wm[idx, M_['lats']] = band(t, .35, .86, .1) * sector(ph, 2.3, .55)
Wm[idx, M_['upperback']] = band(t, .66, 1.0, .08) * sector(ph, np.pi, 1.0)
Wm[idx, M_['lowerback']] = band(t, .0, .45, .08) * sector(ph, np.pi, .45)
Wm[idx, M_['glutes']] = np.maximum(Wm[idx, M_['glutes']], band(t, -.5, .05, .08) * sector(ph, np.pi, 1.1))
Wm[idx, M_['traps']] = band(t, .85, 1.35, .1) * sector(ph, np.pi, 1.1) * (ax_ < .14)
# clothing: shorts (both), top (female): 0/1 with soft edges
Wc = np.zeros((nv, 4))
legs = np.char.startswith(dom, 'upperleg'); yall = P0[:, 1]
kneeY = (H['lowerleg01.L'][1] + H['lowerleg01.R'][1]) / 2
Wc[:, 0] = band(yall, hipY + (kneeY - hipY) * .42, hipY + .11, .015) * (legs | trunk)      # shorts: mid-thigh to just above the hips
Wc[idx, 1] = band(t, .6, .9, .03) * (ax_ < .2)                                                # top: covers the chest
for _ in range(6): Wm = .5 * Wm + .5 * (Avg @ Wm); Wc = .6 * Wc + .4 * (Avg @ Wc)      # soften the edges along the skin
MQ = np.clip(np.round(Wm * 255), 0, 255).astype(np.uint8); CQ = np.clip(np.round(Wc * 255), 0, 255).astype(np.uint8)
for i, mn in enumerate(MUS): print(f'{mn:11s} {int((Wm[:, i] > .5).sum()):5d} points')

# ---- GLB writer
buf = bytearray(); views, accs = [], []
def add(arr, ctype, comp, typ, norm=False, target=None, mm=False):
    global buf
    while len(buf) % 4: buf.append(0)
    raw = arr.tobytes(); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(raw), **({'target': target} if target else {})))
    buf += raw
    a = dict(bufferView=len(views) - 1, componentType=comp, count=len(arr), type=typ)
    if norm: a['normalized'] = True
    if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a); return len(accs) - 1
i8 = lambda n: np.round(n * 127).astype(np.int8)
pad4 = lambda a: np.concatenate([a, np.zeros((len(a), 1), a.dtype)], 1)             # BYTE vec3 rows padded to 4 bytes
iPos = add(PM, None, 5126, 'VEC3', mm=True, target=34962)
iNrm = add(pad4(i8(NM)), None, 5120, 'VEC4', norm=True, target=34962)
iJ = add(joints4, None, 5121, 'VEC4', target=34962)
iW = add(wq.astype(np.uint8), None, 5121, 'VEC4', norm=True, target=34962)
iMP = add((PF - PM).astype(np.float32), None, 5126, 'VEC3', mm=True, target=34962)
iMN = add(pad4(i8(NF) - i8(NM)).astype(np.int8), None, 5120, 'VEC4', norm=True, target=34962)
iIdx = add(tris.reshape(-1), None, 5123, 'SCALAR', target=34963)
iMus = [add(MQ[:, 4 * k:4 * k + 4].copy(), None, 5121, 'VEC4', norm=True, target=34962) for k in range(5)]
iCl = add(CQ, None, 5121, 'VEC4', norm=True, target=34962)

nodes = [dict(name='body', mesh=0, skin=0)]
def node_for(b, H):
    p = parent_of(b); pos = (H[b] - (H[p] if p else 0)) * S
    if not p: pos = H[b] * S - np.array([0, offM * S, 0])
    return dict(name=b.replace('.', '_'), translation=[float(x) for x in pos])
for b in order: nodes.append(node_for(b, hm))
for b in order:
    kids = [1 + bi[c] for c in order if parent_of(c) == b]
    if kids: nodes[1 + bi[b]]['children'] = kids
ibm = []
for b in order:
    m = np.eye(4); m[:3, 3] = -(hm[b] * S - np.array([0, offM * S, 0])); ibm.append(m.T.reshape(-1))   # column-major
iIBM = add(np.array(ibm, dtype=np.float32), None, 5126, 'MAT4')
# each body's own joint spots (head and tail of each bone), for fitting the moves in part 2
nm = lambda b: b.replace('.', '_') if b else None   # three.js drops dots from node names
meta = dict(bones=[nm(b) for b in order], parents=[nm(parent_of(b)) for b in order],
            male=dict(head={nm(b): (hm[b] * S - [0, offM * S, 0]).round(4).tolist() for b in order}, tail={nm(b): (tm[b] * S - [0, offM * S, 0]).round(4).tolist() for b in order}),
            female=dict(head={nm(b): (hf[b] * S - [0, offF * S, 0]).round(4).tolist() for b in order}, tail={nm(b): (tf[b] * S - [0, offF * S, 0]).round(4).tolist() for b in order}),
            muscles=MUS, height=dict(male=float(PM[:, 1].max()), female=float(PF[:, 1].max())), source='MakeHuman CC0 base mesh hm08, default skeleton and weights')
g = dict(asset=dict(version='2.0', generator='MuscleSire body prep', copyright='CC0 (MakeHuman)'),
         extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'],
         scene=0, scenes=[dict(nodes=[0, 1 + bi['root']])], nodes=nodes,
         meshes=[dict(name='body', primitives=[dict(attributes=dict(POSITION=iPos, NORMAL=iNrm, JOINTS_0=iJ, WEIGHTS_0=iW, **{f'_MUS{k}': iMus[k] for k in range(5)}, _CLOTH=iCl), indices=iIdx,
                      targets=[dict(POSITION=iMP, NORMAL=iMN)])], weights=[0], extras=dict(targetNames=['female']))],
         skins=[dict(joints=[1 + bi[b] for b in order], inverseBindMatrices=iIBM, skeleton=1 + bi['root'])],
         accessors=accs, bufferViews=views, buffers=[dict(byteLength=0)], extras=meta)
while len(buf) % 4: buf.append(0)
g['buffers'][0]['byteLength'] = len(buf)
js = json.dumps(g, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
out = sys.argv[1]
with open(out, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(buf)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
    f.write(struct.pack('<II', len(buf), 0x004E4942)); f.write(buf)
print(f'verts {nv}  tris {len(tris)}  bones {len(order)}  height m {PM[:,1].max():.3f} f {PF[:,1].max():.3f}  size {len(js)+len(buf)} bytes')
