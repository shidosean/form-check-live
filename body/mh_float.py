"""Floating check: exercises with nothing to hold the body up (floor or mat only) must touch the floor in every frame."""
import re, sys
from playwright.sync_api import sync_playwright
def route(rt): rt.fulfill(path='/tmp/t187/package/build/'+rt.request.url.split('/build/')[-1], content_type='text/javascript', headers={'access-control-allow-origin':'*'})
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(); ctx.route(re.compile(r'https://cdn\.jsdelivr\.net/npm/three@0\.187\.0/build/.*'), route)
    p=ctx.new_page(); p.goto('http://127.0.0.1:8771/?mh=1'); p.wait_for_timeout(1500); p.evaluate('async()=>{await Body3D.mhReady(); await FormFigure.fixesReady(); if(!Body3D.mhOn()) throw new Error("new body not loaded")}')
    r=p.evaluate("""async()=>{const lib=(await (await fetch('data/exercises.json')).json()).exercises, out=[];
      for (const ex of lib) { if (ex.props.some(q=>'x0' in q || ['hyper','pullbar','thighpad','preacher','footplate','rail'].includes(q.t))) continue;
        const floor = ex.props.some(q=>q.t==='mat') ? .012 : 0;
        for (const sex of ['m','f']) for (let i=0;i<=10;i++) { const pr=FormFigure.probe(ex,i/10,sex); if(!pr) return ['3D DID NOT LOAD'];
          const low=Math.min(...Object.values(pr).map(v=>v[0])); if (low-floor>.03) { out.push(ex.id+' '+sex+' @'+i+' '+Math.round((low-floor)*100)+'cm'); break; } } }
      return out;}""")
    print('floating:', len(r)); [print(' ',x) for x in r]
    b.close()
