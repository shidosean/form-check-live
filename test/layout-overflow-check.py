import re, sys
from playwright.sync_api import sync_playwright
def route(rt): rt.fulfill(path='/tmp/t187/package/build/'+rt.request.url.split('/build/')[-1], content_type='text/javascript', headers={'access-control-allow-origin':'*'})
base = sys.argv[1]; bad=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for w in [320, 360, 412]:
        ctx=b.new_context(viewport={'width':w,'height':800}); ctx.route(re.compile(r'https://cdn\.jsdelivr\.net/npm/three@0\.187\.0/build/.*'), route)
        p=ctx.new_page(); p.goto(base); p.wait_for_timeout(2000)
        # days: text fits in the chip, dot inside the chip
        r = p.evaluate("""[...document.querySelectorAll('.day')].map(d=>{const c=d.getBoundingClientRect(); return [...d.children].filter(x=>{const r=x.getBoundingClientRect(); return r.right>c.right+.5||r.left<c.left-.5||x.scrollWidth>x.clientWidth+1}).map(x=>d.dataset.day+':'+x.tagName)}).flat()""")
        bad += [f'{w}px day {x}' for x in r]
        p.evaluate("document.querySelector('[data-tab=library]').click()"); p.wait_for_timeout(800)
        for c in ['All','Shoulders','Kettlebell','Core']:
            p.evaluate(f"document.querySelector('#cats [data-cat={c}]').click()"); p.wait_for_timeout(300)
            r = p.evaluate("""[...document.querySelectorAll('#lib .ex')].map(e=>{const c=e.getBoundingClientRect(); return [...e.querySelectorAll('.m > *, h3')].filter(x=>{const r=x.getBoundingClientRect(); return r.right>c.right+.5||r.left<c.left-.5}).map(x=>(e.querySelector('[data-open]')||{}).dataset.open+':'+x.className)}).flat()""")
            bad += [f'{w}px {c} {x}' for x in r]
        n = p.evaluate("document.body.scrollWidth > window.innerWidth + 1"); 
        if n: bad.append(f'{w}px page scrolls sideways')
        ctx.close()
    b.close()
print('overflow problems:', len(bad)); [print(' ', x) for x in bad[:20]]
