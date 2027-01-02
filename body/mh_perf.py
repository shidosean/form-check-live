import re, sys, json
from playwright.sync_api import sync_playwright
def route(rt): rt.fulfill(path='/tmp/t187/package/build/'+rt.request.url.split('/build/')[-1], content_type='text/javascript', headers={'access-control-allow-origin':'*'})
JS = """async(mode)=>{ if (mode!=='old') { await Body3D.mhReady(); await FormFigure.fixesReady(); } else { while(!window.Body3D) await new Promise(r=>setTimeout(r,50)); }
  const lib=(await (await fetch('data/exercises.json')).json()).exercises, out={};
  for (const id of ['squat','bench-press','kb-swing','pullup','curl','crunch']) { const ex=lib.find(e=>e.id===id);
    const c=document.createElement('canvas'); c.width=720; c.height=900; const f=new FormFigure._Figure(c,ex,{big:true}); f.weightFixes(true); if (mode==='fast') f.mhFixes(true);
    if (mode==='live') f.mhFixes=()=>null;
    const ctx=c.getContext('2d'); const t1=performance.now(); f.drawGL(ctx,360,450,2,0); out[id]=+(performance.now()-t1).toFixed(0); }
  return out; }"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for mode, url in [('old','http://127.0.0.1:8771/'),('fast','http://127.0.0.1:8771/?mh=1'),]:
        ctx=b.new_context(); ctx.route(re.compile(r'https://cdn\.jsdelivr\.net/npm/three@0\.187\.0/build/.*'), route)
        p=ctx.new_page(); p.goto(url); p.wait_for_timeout(1500)
        print(mode, 'first frame ms:', p.evaluate(JS, mode)); ctx.close()
    b.close()
