"""Shrinks data/body-fixes.json: millimetres are plenty, and zero entries are left out."""
import json, sys
p = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/form-check-live/data/body-fixes.json'
d = json.load(open(p))
def r(v): return round(v, 3) + 0.0
def vec(m):
    out = {k: [r(x) for x in v] for k, v in (m or {}).items()}
    return {k: v for k, v in out.items() if any(abs(x) >= .0005 for x in v)}
for k, arr in d['mhf'].items():
    na = []
    for o in arr:
        n = {}
        if abs(o.get('dy', 0)) >= .0005: n['dy'] = r(o['dy'])
        for f in ('lift', 'flift', 'elift', 'hoff', 'r'):
            v = vec(o.get(f));
            if v: n[f] = v
        na.append(n)
    d['mhf'][k] = na
for k, arr in d['wff'].items(): d['wff'][k] = [vec(o) for o in arr]
json.dump(d, open(p, 'w'), separators=(',', ':'))
