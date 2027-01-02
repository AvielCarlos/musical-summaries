"""Checks the page of 100 music websites in a real browser: every light opens its site, filters, surprise, phones, less motion and no scripts.
Nothing leaves this machine. Run after a build: python3 tests/test_music_sites.py"""
import os,threading,http.server,functools
from playwright.sync_api import sync_playwright as P
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R+'/dist')); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{srv.server_port}'
def route(r):
    u=r.request.url
    return r.continue_() if u.startswith(U) and '/field.js' not in u else r.fulfill(body='ok',content_type='text/html') if r.request.is_navigation_request() else r.abort()
LINKS=[l.split('|')[1] for l in open(R+'/src/data/music_sites.txt',encoding='utf8') if l.strip() and l[0]!='#']
with P() as p:
    b=p.chromium.launch(); er=[]
    for vw,vh,touch in((1440,900,False),(390,844,True)):
        x=b.new_context(viewport=dict(width=vw,height=vh),has_touch=touch,is_mobile=touch,reduced_motion='reduce'); x.route('**/*',route); g=x.new_page(); g.on('pageerror',lambda e:er.append(str(e)))
        g.goto(U+'/music-websites/'); g.wait_for_selector('[data-lucky]:visible')
        assert g.eval_on_selector_all('.links a','a=>a.map(x=>x.href)')==LINKS
        assert g.evaluate('document.documentElement.scrollWidth<=innerWidth')
        g.click('[data-lucky]'); one=g.get_attribute('.leaf','href'); assert one in LINKS
        g.click('[data-lucky]'); assert g.get_attribute('.leaf','href')!=one
        g.keyboard.press('Escape'); assert not g.is_visible('.leaf')
        # look for lights across the crown; on a computer a click opens the site, on a phone the card does
        box=g.locator('.tree canvas').bounding_box(); got=set(); opened=0
        for i in range(12,90,6):
            for j in range(4,62,5):
                X,Y=box['x']+box['width']*i/100,box['y']+box['height']*j/100
                if touch: g.touchscreen.tap(X,Y)
                else: g.mouse.move(X,Y)
                if g.is_visible('.leaf'):
                    got.add(g.get_attribute('.leaf','href'))
                    if not opened and not touch:
                        with x.expect_page() as n: g.mouse.click(X,Y)
                        assert n.value.url==g.get_attribute('.leaf','href'); n.value.close(); opened=1
        assert len(got)>(40 if touch else 15),len(got)
        g.click('[data-branch=words]'); n=g.locator('.links li:visible').count(); assert n==int(g.inner_text('.links-count').split()[0]) and 0<n<100
        g.click('[data-branch=words]'); g.fill('#sitefind','japan'); assert 0<g.locator('.links li:visible').count()<20
        g.fill('#sitefind','zzzz'); assert 'Nothing' in g.inner_text('.links-count'); x.close()
        print(f'{vw}px OK, lights found: {len(got)}')
    x=b.new_context(java_script_enabled=False); g=x.new_page(); g.goto(U+'/music-websites/'); assert g.locator('.links a:visible').count()==100; print('without scripts OK')
    assert not er,er; b.close()
