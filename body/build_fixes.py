"""Works out the new body's corrections (and the weight fixes) for every exercise and both bodies,
and writes data/body-fixes.json, which ships with the app so phones don't work them out.
Run against the branch served on port 8771 (python3 -m http.server 8771)."""
import json, re, sys, time
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/form-check-live/data/body-fixes.json'
def route(rt): rt.fulfill(path='/tmp/t187/package/build/' + rt.request.url.split('/build/')[-1], content_type='text/javascript', headers={'access-control-allow-origin': '*'})
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ctx = b.new_context(); ctx.route(re.compile(r'https://cdn\.jsdelivr\.net/npm/three@0\.187\.0/build/.*'), route)
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto('http://127.0.0.1:8771/?mh=1'); p.wait_for_timeout(1500)
    p.evaluate("async()=>{ await Body3D.mhReady(); await FormFigure.fixesReady(); localStorage.clear(); }")
    ids = p.evaluate("async()=> (await (await fetch('data/exercises.json')).json()).exercises.map(e=>e.id)")
    t0 = time.time()
    pads = {}
    for n, i in enumerate(ids):
        pads.update(p.evaluate("""async(id)=>{ const lib=(await (await fetch('data/exercises.json')).json()).exercises, ex=lib.find(e=>e.id===id);
          const pads={}; for (const sx of ['m','f']) { FormFigure.setBody(sx); const c=document.createElement('canvas'); const f=new FormFigure._Figure(c,ex,{big:true}); f.weightFixes(true); f.mhFixes(true);
            f.drawGL(c.getContext('2d'),260,330,1,0); const pf=Body3D.padFitOf(id,sx); if (pf) pads[id+'|'+sx]=pf; }
          FormFigure.setBody('m'); return pads; }""", i) or {})
        if n % 10 == 9: print(n + 1, 'of', len(ids), int(time.time() - t0), 's', flush=True)
    d = p.evaluate("FormFigure._fixes()"); d['pad'] = pads
    json.dump(d, open(OUT, 'w'), separators=(',', ':'))
    import subprocess; subprocess.run(['python3', '/home/claude/form-check-live/body/compact_fixes.py', OUT], check=True)
    print('wrote', OUT, len(d['mhf']), 'corrections', len(d['wff']), 'weight fixes', len(pads), 'pad fits', 'errors', errs); b.close()
