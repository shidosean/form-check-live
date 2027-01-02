"""Floor check: every exercise, 21 points through the rep, both bodies. Flags any body part lower than the floor (or mat top)."""
import re, json, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8771/?mh=1'
def route(rt): rt.fulfill(path='/tmp/t187/package/build/'+rt.request.url.split('/build/')[-1], content_type='text/javascript', headers={'access-control-allow-origin':'*'})
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(); ctx.route(re.compile(r'https://cdn\.jsdelivr\.net/npm/three@0\.187\.0/build/.*'), route)
    p=ctx.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200]))
    p.goto(BASE); p.wait_for_timeout(1500); p.evaluate('async()=>{await Body3D.mhReady(); await FormFigure.fixesReady(); if(!Body3D.mhOn()) throw new Error("new body not loaded")}')
    res = p.evaluate("""async () => {
      const lib = (await (await fetch('data/exercises.json')).json()).exercises, bad = [];
      for (const ex of lib) {
        const mat = ex.props.some(q => q.t === 'mat'), floor = mat ? .012 : 0;
        for (const sex of ['m', 'f']) for (let i = 0; i <= 20; i++) {
          const pr = FormFigure.probe(ex, i / 20, sex); if (!pr) return 'no probe';
          for (const [k, v] of Object.entries(pr)) { const under = floor - v[0]; if (under > .012) bad.push([ex.id, sex, i, k, +under.toFixed(3)]); }
        }
      }
      return bad;
    }""")
    if isinstance(res, str): print(res); sys.exit(1)
    worst = {}
    for ex, sex, i, k, u in res:
        key = (ex, k.rstrip('2'))
        if key not in worst or u > worst[key][0]: worst[key] = (u, sex, i)
    byex = {}
    for (ex, k), (u, sex, i) in sorted(worst.items(), key=lambda x: -x[1][0]): byex.setdefault(ex, []).append(f"{k} {int(u*100)}cm ({sex} @{i})")
    print('exercises with parts under the floor:', len(byex))
    for ex, parts in byex.items(): print(' ', ex, ':', ', '.join(parts))
    print('errors', errs); b.close()
