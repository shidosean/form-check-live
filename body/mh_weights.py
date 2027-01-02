"""Weight check: every exercise with a bar, dumbbell or kettlebell, 11 points through the rep, both bodies. Flags any body part inside a weight (>1 cm)."""
import re, sys
from playwright.sync_api import sync_playwright
def route(rt): rt.fulfill(path='/tmp/t187/package/build/'+rt.request.url.split('/build/')[-1], content_type='text/javascript', headers={'access-control-allow-origin':'*'})
before = len(sys.argv) > 1 and sys.argv[1] == 'before'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(); ctx.route(re.compile(r'https://cdn\.jsdelivr\.net/npm/three@0\.187\.0/build/.*'), route)
    p=ctx.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:200])); p.goto('http://127.0.0.1:8771/?mh=1'); p.wait_for_timeout(1500); p.evaluate('async()=>{await Body3D.mhReady(); await FormFigure.fixesReady(); if(!Body3D.mhOn()) throw new Error("new body not loaded")}')
    if before: p.evaluate("Body3D._wf = Body3D.weightFix; delete Body3D.weightFix")
    r=p.evaluate("""async()=>{const lib=(await (await fetch('data/exercises.json')).json()).exercises, out={};
      for (const ex of lib) { if (!ex.props.some(q=>['bar','db','kb'].includes(q.t))) continue;
        for (const sex of ['m','f']) for (let i=0;i<=10;i++) { const r=FormFigure.probeWeights(ex,i/10,sex); if(!r) return {'3D DID NOT LOAD':[9,'-',0]};
          for (const [k,d] of Object.entries(r)) if (d>.01) { const key=ex.id+' '+k.replace(/2$/,''); if(!(out[key]&&out[key][0]>=d)) out[key]=[d,sex,i]; } } }
      return out;}""")
    byex={}
    for k,(d,sex,i) in sorted(r.items(), key=lambda x:-x[1][0]): ex,part=k.split(' '); byex.setdefault(ex,[]).append(f"{part} {round(d*100)}cm ({sex} @{i})")
    print(('BEFORE fix: ' if before else '')+'exercises with a body part inside a weight:', len(byex))
    for ex,v in byex.items(): print(' ',ex,':',', '.join(v))
    print('errors',errs); b.close()
