"""Smoothness check (new body): steps each rep in 48 steps and flags any body part whose top or bottom jumps more than 3 cm
in one step, more than the app's own joints move. That is what would look like popping on screen."""
import re, sys
from playwright.sync_api import sync_playwright
def route(rt): rt.fulfill(path='/tmp/t187/package/build/'+rt.request.url.split('/build/')[-1], content_type='text/javascript', headers={'access-control-allow-origin':'*'})
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(); ctx.route(re.compile(r'https://cdn\.jsdelivr\.net/npm/three@0\.187\.0/build/.*'), route)
    p=ctx.new_page(); errs=[]; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto('http://127.0.0.1:8771/?mh=1'); p.wait_for_timeout(1500)
    r=p.evaluate("""async()=>{ await Body3D.mhReady(); await FormFigure.fixesReady(); const lib=(await (await fetch('data/exercises.json')).json()).exercises, out=[];
      const N=48, P=['torso','head','hipB','hand','hand2','foot','foot2','thigh','thigh2'];
      for (const ex of lib) for (const sex of ['m','f']) { let prev=null, pj=null, worst=[0,'',0];
        for (let i=0;i<=N;i++) { const f=new FormFigure._Figure(document.createElement('canvas'),ex,{}); const o=f.pose3(i/N,true);
          const r=FormFigure.probe(ex,i/N,sex); const jy={hand:o.J.hand[1],hand2:o.J.hand2[1],foot:o.J.ankle[1],foot2:o.J.ankle2[1],torso:o.J.chest[1],head:o.J.head[1],hipB:o.J.pelvis[1],thigh:o.J.knee[1],thigh2:o.J.knee2[1]};
          if (prev) for (const k of P) { if (!r[k]||!prev[k]) continue; const app=Math.abs(jy[k]-pj[k]);
            const d=Math.max(Math.abs(r[k][0]-prev[k][0]),Math.abs(r[k][1]-prev[k][1]))-app; if (d>worst[0]) worst=[d,k,i]; }
          prev=r; pj=jy; }
        if (worst[0]>.03) out.push(ex.id+' '+sex+' '+worst[1]+' '+Math.round(worst[0]*100)+' cm at step '+worst[2]+'/48'); }
      return out; }""")
    print('parts jumping more than 3 cm in one step (beyond the app joints own movement):', len(r))
    for x in r: print(' ', x)
    print('errors', errs); b.close()
