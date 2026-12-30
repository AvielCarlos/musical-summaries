"""Checks the search box in a real browser: meaning search, book requests and failures. Nothing leaves this machine: Open Library and the form are faked.
Run after a build: python3 tests/test_search.py [folder with screenshots]"""
import sys,os,json,threading,http.server,functools,urllib.parse
from playwright.sync_api import sync_playwright as P
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dist'); SHOT=sys.argv[1] if len(sys.argv)>1 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R)); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{srv.server_port}'
OL={'docs':[dict(title='The Goldfinch',author_name=['Donna Tartt'],edition_count=60,readinglog_count=2500),dict(title='Summary of The Goldfinch',author_name=['X'],edition_count=9,readinglog_count=99),dict(title='Goldfinch Songs',author_name=['Nobody'],edition_count=1,readinglog_count=0)]}
sent=[];fail=[False];down=[False]
def route(r):
    u=r.request.url
    if u.startswith(U): return r.continue_()
    if 'openlibrary.org/search.json' in u: return r.fulfill(status=503) if down[0] else r.fulfill(json=OL if 'goldfin' in u else {'docs':[]},headers={'access-control-allow-origin':'*'})
    if 'formResponse' in u:
        if fail[0]: return r.abort()
        sent.append(urllib.parse.parse_qs(r.request.post_data)); return r.fulfill(status=200,body='ok')
    r.abort()
with P() as p:
    b=p.chromium.launch(); er=[]
    for vw,vh in((1280,900),(390,844)):
        sent.clear(); c=b.new_context(viewport={'width':vw,'height':vh}); g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.route('**/*',route)
        g.goto(U+'/',wait_until='domcontentloaded'); g.wait_for_timeout(500)
        g.locator('.find,.seek').first.click()
        def type_(q): g.fill('#q',''); g.locator('#q').press_sequentially(q,delay=15); g.wait_for_timeout(900)
        songs=lambda:g.eval_on_selector_all('.hits a strong','e=>e.map(x=>x.textContent)'); asks=lambda:g.eval_on_selector_all('.ask strong','e=>e.map(x=>x.textContent)'); kinds=lambda:g.eval_on_selector_all('.kinds .req','e=>e.map(x=>x.textContent)')
        def shot(n):
            if SHOT: g.screenshot(path=f'{SHOT}/{n}-{vw}.png')
        assert len(songs())==6 and not asks()
        type_('whale hunting captain'); g.wait_for_timeout(1500); assert asks()[0]=='Moby-Dick',(songs(),asks()); shot('meaning')
        type_('pig and spider friendship'); assert songs()[0].startswith('Charlotte'),songs(); shot('song')
        type_('gatsby'); assert songs()[0]=='The Great Gatsby' and 'The Great Gatsby' not in asks(),(songs(),asks())
        type_('1984'); assert songs()[0]=='1984',songs()
        type_('harry potter'); assert any('Sorcerer' in s for s in songs()) and any('Azkaban' in s for s in asks()) and not any('Philosopher' in s for s in asks()),(songs(),asks()); shot('harry')
        type_('goldfin'); assert asks()==['The Goldfinch'],asks()
        type_('zzkq blorp'); assert not asks() and g.locator('.kinds strong').text_content()=='zzkq blorp' and kinds()==['Book','Movie','TV show','Other'],(asks(),kinds()); shot('unknown')
        type_('dune'); assert asks()[0]=='Dune' and kinds()==['Movie','TV show','Other'],(asks(),kinds()); fail[0]=True; g.locator('.req').first.click(); g.wait_for_timeout(300); assert g.locator('.req').first.text_content()=='Try again'; fail[0]=False
        g.locator('.req').first.click(); g.wait_for_timeout(300); assert g.locator('.req').first.is_disabled(); shot('requested')
        assert sent==[{'entry.1314775222':['Dune'],'entry.1542540809':['Frank Herbert']}],sent
        g.locator('.kinds .req').first.click(); g.wait_for_timeout(300); assert kinds()==['Movie requested','TV show','Other'] and 'the movie' in g.locator('.said').text_content(); shot('movie')
        assert sent[1]=={'entry.1314775222':['dune'],'entry.1542540809':['Movie']},sent
        type_('zzkq blorp'); g.locator('.kinds .req').first.click(); g.wait_for_timeout(300); assert sent[2]=={'entry.1314775222':['zzkq blorp']},sent
        assert 'blorp' not in g.evaluate('JSON.stringify(dataLayer.map(x=>[...x]))')
        ev=g.evaluate("dataLayer.filter(x=>x[0]==='event').map(x=>x[1])"); assert ev.count('book_request')==3 and 'search_close' not in ev,ev
        type_('dune'); assert g.locator('.req').first.text_content()=='Requested' and kinds()[0]=='Movie requested'
        g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(400); g.locator('.find,.seek').first.click(); down[0]=True; type_('dune'); g.wait_for_timeout(1200); assert g.locator('.req').first.text_content()=='Requested'; down[0]=False
        assert g.evaluate('document.documentElement.scrollWidth<=innerWidth') and g.evaluate("(()=>{const d=document.querySelector('dialog.search');return d.scrollWidth<=d.clientWidth})()")
        print(vw,'OK'); c.close()
    assert not er,er; print('OK')
