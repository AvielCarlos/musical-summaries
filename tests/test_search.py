"""Checks the search box in a real browser: meaning search, book requests and failures. Nothing leaves this machine: Open Library, Wikipedia and our request service are faked.
Run after a build: python3 tests/test_search.py [folder with screenshots]"""
import sys,os,json,threading,http.server,functools,urllib.parse
from playwright.sync_api import sync_playwright as P
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dist'); SHOT=sys.argv[1] if len(sys.argv)>1 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R)); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{srv.server_port}'
OL={'docs':[dict(title='The Goldfinch',author_name=['Donna Tartt'],edition_count=60,readinglog_count=2500),dict(title='Summary of The Goldfinch',author_name=['X'],edition_count=9,readinglog_count=99),dict(title='Goldfinch Songs',author_name=['Nobody'],edition_count=1,readinglog_count=0)]}
WP={'query':{'pages':[dict(index=i,title=t,description=d) for i,(t,d) in enumerate([('Moon Harbor (film)','2009 film by Ann Example'),('Moon Harbor','Topics referred to by the same term'),('Moon Harbor (soundtrack)','2009 soundtrack album by B'),('Moon Harbor (TV series)','American television series (2012–2014)'),('Moon Harbor (video game)','2016 video game'),('Moon Harbor Jones','American film director (born 1970)'),('Moon Harbor season 2','Season of television series')])][::-1]}}
TP={'query':{'pages':[dict(index=1,title='Quillon Revolution',description='1789 revolution in Quillonia'),dict(index=2,title='Quillon Revolution (album)',description='2001 studio album by B'),dict(index=3,title='Quillon Revolutionary Calendar',description='Calendar used in Quillonia')]}}
CP={'query':{'pages':[dict(index=1,title='Norvania',description='country in Norland'),dict(index=2,title='Norvania Day',description='Public holiday in Norvania'),dict(index=3,title='Norvania in 1990'),dict(index=4,title='Norvanian Church',description='Religion of Norvania'),dict(index=5,title='List of Norvania things',description='Things')]}}
FT={'query':{'pages':[dict(index=1,title='Quarrel over Brindles',description='Political debate')]}}
AP={'results':[dict(collectionName='The Tangle Hour',artistName='Pat Example',trackCount=300),dict(collectionName='Tangle Hour Fans',artistName='X',trackCount=3)]}
wp=[];sent=[];fail=[False];down=[False]
def route(r):
    u=r.request.url
    if u.startswith(U): return r.continue_()
    if 'openlibrary.org/search.json' in u and 'norvania' in u: return  # never answers
    if 'openlibrary.org/search.json' in u: return r.fulfill(status=503) if down[0] else r.fulfill(json=OL if 'goldfin' in u else {'docs':[]},headers={'access-control-allow-origin':'*'})
    if 'en.wikipedia.org' in u:
        wp.append(u); return r.fulfill(status=429) if down[0] else r.fulfill(json=WP if 'moon%20harb' in u else TP if 'quillon' in u else CP if 'norvania' in u else FT if 'gsrsearch=brindle' in u else {'batchcomplete':True},headers={'access-control-allow-origin':'*'})
    if 'itunes.apple.com/search' in u: return r.fulfill(status=403) if down[0] else r.fulfill(json=AP if 'tangle' in u else {'results':[]},headers={'access-control-allow-origin':'*'})
    if u.endswith('/api/requests'):
        if fail[0]: return r.fulfill(status=500,headers={'access-control-allow-origin':'*'})
        sent.append(urllib.parse.parse_qs(r.request.post_data)); return r.fulfill(status=201,json={'saved':True},headers={'access-control-allow-origin':'*'})
    r.abort()
with P() as p:
    b=p.chromium.launch(); er=[]
    for vw,vh in((1280,900),(390,844)):
        if os.environ.get("WIDTH",str(vw))!=str(vw): continue  # WIDTH=390 checks one size, so the two can run side by side
        sent.clear(); c=b.new_context(viewport={'width':vw,'height':vh}); g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.route('**/*',route)
        g.goto(U+'/',wait_until='domcontentloaded'); g.wait_for_timeout(500)
        g.locator('.find,.seek').first.click()
        def type_(q): g.fill('#q',''); g.locator('#q').press_sequentially(q,delay=15); g.wait_for_timeout(1050)
        songs=lambda:g.eval_on_selector_all('.hits a strong','e=>e.map(x=>x.textContent)'); asks=lambda:g.eval_on_selector_all('.ask strong','e=>e.map(x=>x.textContent)')
        small=lambda:g.eval_on_selector_all('.ask','e=>e.map(x=>x.querySelector("strong").textContent+" / "+x.querySelector("small").textContent)')
        def ask(i,style=None):
            g.locator('.req').nth(i).click(); g.wait_for_selector('.step:not([hidden])'); g.wait_for_timeout(100)
            if style is not None: g.fill('#genre',style)
            g.locator('.send').click(); g.wait_for_selector('.step',state='hidden'); g.wait_for_timeout(150)
        def shot(n):
            if SHOT: g.screenshot(path=f'{SHOT}/{n}-{vw}.png')
        assert len(songs())==6 and not asks()
        type_('whale hunting captain'); g.wait_for_timeout(1500); assert asks()[0]=='Moby-Dick',(songs(),asks()); shot('meaning')
        type_('pig and spider friendship'); assert songs()[0].startswith('Charlotte'),songs(); shot('song')
        type_('gatsby'); assert songs()[0]=='The Great Gatsby' and small()[:3]==['The Great Gatsby / Movie, 1974','The Great Gatsby / Movie, 2013','The Great Gatsby / Musical, 2023'],(songs(),small()); shot('gatsby')
        type_('1984'); assert songs()[0]=='1984' and small()==['1984 / Movie, 1984'],(songs(),small())
        type_('harry potter'); assert any('Sorcerer' in s for s in songs()) and any('Azkaban' in s for s in asks()) and not any('Philosopher' in s for s in asks()),(songs(),asks()); shot('harry')
        type_('goldfin'); assert asks()==['The Goldfinch'],asks()
        type_('zzkq blorp'); assert asks()==['zzkq blorp'],asks(); shot('unknown')
        wp.clear(); type_('incept'); assert small()==['Inception / Movie, 2010'],small(); shot('movie')
        type_('lion king movie'); assert small()[0]=='The Lion King / Movie, 1994',small()
        type_('thieves enter dreams'); assert 'Inception / Movie, 2010' in small()[:2],small(); shot('movie-meaning')
        type_('jurassic park'); assert songs()[0]=='Jurassic Park' and small()==['Jurassic Park / Movie, 1993'],(songs(),small())
        type_('dune'); assert small()[:4]==['Dune / Book, Frank Herbert','Dune / Movie, 1984','Dune / Movie, 2021','Dune: Part Two / Movie, 2024'],small(); shot('dune')
        type_('pride and prejudice'); assert small()==['Pride and Prejudice / TV show, 1995','Pride & Prejudice / Movie, 2005'],small()
        type_('moon harbor'); assert small()==['Moon Harbor / Movie, 2009','Moon Harbor / TV show, 2012','Moon Harbor / Game, 2016','Moon Harbor Jones / American film director (born 1970)'],small(); shot('wikipedia')
        ask(1); assert sent.pop()=={'title':['Moon Harbor'],'about':['TV show, 2012']}; type_('moon harbor'); assert [x.text_content() for x in g.locator('.req').all()]==['Request +1','Requested','Request +1','Request +1']
        type_('the quillon revolution'); assert small()==['Quillon Revolution / 1789 revolution in Quillonia'],small(); shot('topic')
        ask(0); assert sent.pop()=={'title':['Quillon Revolution'],'about':['1789 revolution in Quillonia']}
        type_('norvania'); g.wait_for_timeout(600); assert small()==['Norvania / Country in Norland','Norvania Day / Public holiday in Norvania','Norvanian Church / Religion of Norvania'],small()
        type_('tangle hour'); assert small()==['The Tangle Hour / Podcast, Pat Example'],small()
        type_('brindle fight'); assert small()==['Quarrel over Brindles / Political debate','brindle fight / Ask for a song about this.'],small()
        ask(1); assert sent.pop()=={'title':['brindle fight'],'typed':['1']}
        gen=lambda:g.eval_on_selector_all('.ideas .gen','e=>e.map(x=>x.textContent)')
        type_('norvania'); g.locator('.req').first.click(); g.wait_for_timeout(700); assert g.locator('.dust').count()==1; g.wait_for_timeout(3200); assert g.locator('.step h2').text_content()=='Norvania' and not g.locator('.hits').is_visible() and 'Jazz' in gen() and not g.locator('.dust').count() and g.locator('.scene').evaluate('e=>getComputedStyle(e).opacity')=='1'; shot('style')
        g.locator('#genre').press_sequentially('heavy'); assert gen()==['Heavy metal'],gen(); g.locator('.ideas .gen').first.click(); assert g.input_value('#genre')=='Heavy metal' and g.locator('.send').text_content()=='Send it as Heavy metal'
        g.locator('.send').click(); g.wait_for_timeout(1500); assert sent.pop()=={'title':['Norvania'],'about':['Country in Norland'],'style':['Heavy metal']} and 'Heavy metal' in g.locator('.said').text_content() and g.locator('.hits').is_visible() and g.locator('.req').first.text_content()=='Requested'; shot('thanks')
        ask(1,'whale polka opera'); assert sent.pop()=={'title':['Norvania Day'],'about':['Public holiday in Norvania'],'style':['whale polka opera']}
        assert 'whale polka' not in g.evaluate('JSON.stringify(dataLayer.map(x=>[...x]))')
        n=len(sent); g.locator('.req').nth(2).click(); g.wait_for_timeout(700); g.locator('.bar .gen').click(); g.wait_for_timeout(700); assert len(sent)==n and g.locator('.req').nth(2).text_content()=='Request +1','Back must not send'
        g.locator('.req').nth(2).click(); g.wait_for_timeout(700); g.keyboard.press('Escape'); g.wait_for_timeout(300); assert sent.pop()=={'title':['Norvanian Church'],'about':['Religion of Norvania']} and len(sent)==n
        g.locator('.find,.seek').first.click(); assert g.locator('#q').is_visible() and not g.locator('.step').is_visible()
        # closing halfway through the shift counts the request once and leaves the page as it was
        n=len(sent); type_('moon harbor'); g.locator('.req:enabled').first.click(); g.wait_for_timeout(150); g.keyboard.press('Escape'); g.wait_for_timeout(900); assert len(sent)==n+1 and not g.locator('.dust,.fly,.shift,.away').count() and g.locator('main').evaluate('e=>getComputedStyle(e).opacity')=='1'; sent.pop()
        # less motion: a plain switch
        g.emulate_media(reduced_motion='reduce'); g.locator('.find,.seek').first.click(); type_('moon harbor'); g.locator('.req:enabled').first.click(); assert g.locator('.step').is_visible() and not g.locator('.dust,.fly').count(); g.locator('.bar .gen').click(); assert g.locator('.hits').is_visible(); g.emulate_media(reduced_motion='no-preference')
        down[0]=True; type_('zzkq blorq'); assert asks()==['zzkq blorq'],asks(); n=len(wp); type_('zzkq blorr'); assert len(wp)==n,'asked Wikipedia again after a refusal'; down[0]=False
        type_('dune'); assert asks()[0]=='Dune',asks(); fail[0]=True; g.locator('.req').first.click(); g.wait_for_timeout(700); g.locator('.send').click(); g.wait_for_timeout(300); assert g.locator('.send').text_content()=='Try again'; fail[0]=False
        g.locator('.send').click(); g.wait_for_timeout(1000); assert g.locator('.req').first.is_disabled(); shot('requested')
        assert sent==[{'title':['Dune'],'about':['Frank Herbert']}],sent
        ev=g.evaluate("dataLayer.filter(x=>x[0]==='event').map(x=>x[1])"); assert ev.count('book_request')==8 and 'search_close' not in ev,ev
        type_('dune'); assert g.locator('.req').first.text_content()=='Requested'
        scene=g.evaluate("sessionStorage.getItem('ms-scene')"); assert scene in('galaxy','nursery','lights'),scene
        g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(400); g.locator('.find,.seek').first.click(); down[0]=True; type_('dune'); g.wait_for_timeout(1200); assert g.locator('.req').first.text_content()=='Requested'; down[0]=False
        # one scene for the whole visit, another for the next
        src=g.evaluate("sessionStorage.getItem('ms-scene')"); assert src==scene; g.evaluate('sessionStorage.clear()'); down[0]=False; g.reload(wait_until='domcontentloaded'); g.wait_for_timeout(400); assert g.evaluate("sessionStorage.getItem('ms-scene')")!=scene; g.locator('.find,.seek').first.click(); type_('dune')
        assert g.evaluate('document.documentElement.scrollWidth<=innerWidth') and g.evaluate("(()=>{const d=document.querySelector('dialog.search');return d.scrollWidth<=d.clientWidth})()")
        print(vw,'OK'); g.unroute_all(behavior='ignoreErrors'); c.close()
    assert not er,er; print('OK')
