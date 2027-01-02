"""Contact check (new body): hands on their grips, body resting on its pads, through the rep, both bodies."""
import re, sys
from playwright.sync_api import sync_playwright
def route(rt): rt.fulfill(path='/tmp/t187/package/build/'+rt.request.url.split('/build/')[-1], content_type='text/javascript', headers={'access-control-allow-origin':'*'})
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(); ctx.route(re.compile(r'https://cdn\.jsdelivr\.net/npm/three@0\.187\.0/build/.*'), route)
    p=ctx.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto('http://127.0.0.1:8771/?mh=1'); p.wait_for_timeout(1500)
    r=p.evaluate("""async()=>{ await Body3D.mhReady(); await FormFigure.fixesReady(); if (!window.__mhcheck) { const lib0=(await (await fetch('data/exercises.json')).json()).exercises; const f0=new FormFigure._Figure(document.createElement('canvas'),lib0[0],{}); f0.weightFixes(true); if (!f0.mhFixes(true)) return 'no saved corrections'; } const lib=(await (await fetch('data/exercises.json')).json()).exercises, out={};
      for (const ex of lib) for (const sex of ['m','f']) { FormFigure.setBody(sex); let hand=0, pads=null, resid=0;
        for (let i=0;i<=6;i++) { const f=new FormFigure._Figure(document.createElement('canvas'),ex,{}); f.weightFixes(true);
          const {P,J,fr,front3,sh,rack,mh}=f.pose3(i/6,true), kb=f.kbList(P,J,front3,sh,rack);
          const c=Body3D.probeContact({ex,J,front:fr,kb,sex,fitPoses:f.fitPoses(),mhOpts:mh}); if(!c) return 'no probe';
          for (const v of Object.values(c.hands)) hand=Math.max(hand,v); resid=Math.max(resid,c.resid||0);
          if (!pads) pads=c.pads.map(()=>[]); c.pads.forEach((g,k)=>pads[k].push(g)); }
        out[ex.id+' '+sex]={hand, resid, pads: pads.map(a=>[Math.min(...a), Math.max(...a)])}; }
      FormFigure.setBody('m'); return out; }""")
    if isinstance(r,str): print(r); sys.exit(1)
    print('hands more than 3 cm from their grip:')
    for k,v in r.items():
        if v['hand']>.03: print(' ',k,int(v['hand']*100),'cm')
    print('weights moved to the real hand by more than 5 cm:')
    for k,v in r.items():
        if v['resid']>.05: print(' ',k,int(v['resid']*100),'cm')
    print('pads (closest skin gap over the rep, cm: min..max), only where the body never gets within 2 cm:')
    for k,v in r.items():
        for j,(lo,hi) in enumerate(v['pads']):
            if lo>.02: print(' ',k,'pad',j,round(lo*100,1),'..',round(hi*100,1))
    print('errors',errs); b.close()
