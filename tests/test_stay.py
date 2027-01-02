"""Checks the daily game, the player that goes on to the next song, listening times and the counting switch in a real browser.
Nothing leaves this machine: Spotify's player is faked and Analytics is read from the page. Run after a build: python3 tests/test_stay.py [folder with screenshots]"""
import sys,os,json,re,threading,http.server,functools
from playwright.sync_api import sync_playwright as P
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); SHOT=sys.argv[1] if len(sys.argv)>1 else None
G=json.load(open(R+'/dist/game.json',encoding='utf8')); S=json.loads(re.match(r'window.SONGS=(\[.*?\]);window',open(R+'/dist/data.js',encoding='utf8').read()).group(1)); BY={s['s']:s for s in S}
# no clue gives the title away
small={'the','a','an','of','and','in','to','under','how','my','with','from','all','on','one','over'}; W=lambda t:set(re.findall('[a-z0-9]+',t.lower()))-small
for g in G['games']:
    for c in g[1:4]: assert not {w for w in W(BY[g[0]]['t'])&W(c) if len(w)>1},(g[0],c)
# the next song visits every released song once before it repeats
live=[s['s'] for s in S if s['i']]; seen=[];x=live[0]
while x not in seen: seen.append(x);x=BY[x]['n']
assert len(seen)==len(live) and x==live[0],(len(seen),len(live))
print('clues and song order OK')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R+'/dist')); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{srv.server_port}'
FAKE='''window.C=[];setTimeout(()=>onSpotifyIframeApiReady({createController(el,o,cb){const L={},i=document.createElement('iframe');el.replaceWith(i);const c={uri:o.uri,plays:0,addListener(n,f){(L[n]??=[]).push(f)},fire(n,d){(L[n]||[]).forEach(f=>f({data:d}))},loadUri(u){c.uri=u},play(){c.plays++},pause(){c.paused=true},destroy(){c.dead=true;i.remove()}};C.push(c);cb(c);setTimeout(()=>c.fire('ready'),0)}}),0)'''
spotify=[True]
def route(r):
    u=r.request.url
    if '/field.js' in u: return r.abort()   # the 3D figure is slow to draw here and not what this checks
    if u.startswith(U): return r.continue_()
    if 'iframe-api' in u and spotify[0]: return r.fulfill(body=FAKE,content_type='text/javascript')
    r.abort()
EV="n=>dataLayer.filter(a=>a[0]==='event'&&a[1]===n).map(a=>a[2])"
with P() as p:
    b=p.chromium.launch(); er=[]
    for vw,vh in((1280,900),(390,844)):
        if os.environ.get('WIDTH',str(vw))!=str(vw): continue
        c=b.new_context(viewport={'width':vw,'height':vh}); g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.route('**/*',route)
        def shot(n,sel=None):
            if SHOT: (g.locator(sel) if sel else g).screenshot(path=f'{SHOT}/{n}-{vw}.png')
        wide=lambda:g.evaluate('document.documentElement.scrollWidth<=innerWidth')
        g.clock.install(time='2027-01-02T12:00:00'); ev=lambda n:g.evaluate(EV,n)
        # the game: 2 January is number 16
        g.goto(U+'/guess/'); g.wait_for_selector('.gform'); ans=G['games'][15]
        assert g.inner_text('.game .seat')=='Today, number 16' and g.locator('.clues li').count()==1; assert wide(); shot('game-start')
        wrong=next(s for s in S if s['s'] not in (ans[0],) and s['s']!='jurassic-park')
        g.fill('#guess',wrong['t']); g.locator('.gopts button').first.click(); assert g.locator('.clues li').count()==2 and wrong['t'] in g.inner_text('.gsay')
        g.reload(); g.wait_for_selector('.gform'); assert g.locator('.clues li').count()==2 and 'Welcome back' in g.inner_text('.gsay')
        g.fill('#guess',BY[ans[0]]['t']); shot('game-typing'); g.keyboard.press('Enter'); g.wait_for_selector('.gfoot h3')
        assert g.inner_text('.gfoot h3')==BY[ans[0]]['t'] and 'clue 2' in g.inner_text('.gsay'); d=ev('game_done'); assert d and d[0]['value']==2 and d[0]['won']=='yes',d
        g.wait_for_timeout(50); g.clock.run_for(1000); assert wide(); shot('game-done')
        g.get_by_text('Play an earlier one').click(); assert g.inner_text('.game .seat')=='Number 15'
        for _ in range(4): g.locator('.gform .btn').click()
        assert 'got away' in g.inner_text('.gsay') and 'solved 1 of 2' in g.inner_text('.gnote')
        assert 'comes back tomorrow' in g.inner_text('.gsay')
        assert '/?utm' not in g.content(); g.goto(U+'/'); g.wait_for_selector('.gfoot h3'); assert wide(); shot('home-game','#today')
        # the player: counts time, goes on by itself at the end, and by hand
        a=g.locator('.list a[data-track]').first; slug=a.get_attribute('data-slug'); a.click(); g.clock.run_for(100); g.wait_for_function('window.C&&C[0]&&C[0].plays')
        up=lambda **k:g.evaluate('k=>C.at(-1).fire("playback_update",k)',dict(dict(isPaused=False,isBuffering=False,duration=29700,position=0),**k))
        up(); g.clock.run_for(15000); up(position=15000); g.clock.run_for(14000); up(isPaused=True,position=29700)
        l=ev('song_listen'); assert len(l)==1 and 28<=l[0]['value']<=30 and l[0]['finished']=='yes' and l[0]['song']==slug,l
        n1=BY[slug]['n']; assert g.evaluate('C[0].uri')=='spotify:track:'+BY[n1]['p'] and g.inner_text('.dock p')==BY[n1]['t'],g.inner_text('.dock'); assert ev('song_next')[0]['how']=='auto'; assert wide(); shot('player')
        up(); g.clock.run_for(8000); g.locator('.nx').click(); l=ev('song_listen'); assert l[1]['value']==8 and l[1]['finished']=='no',l
        up(); g.clock.run_for(5000); up(isPaused=True,position=5000); assert len(ev('song_next'))==2   # a pause is not an end
        g.clock.run_for(60000); g.locator('.shut').click(); assert ev('song_listen')[2]['value']==5 and not g.locator('.dock').is_visible()
        # a song page: counted player, next story, and a plain player if Spotify's script fails
        g.goto(U+'/songs/rebecca/'); g.clock.run_for(100); g.wait_for_function('window.C&&C[0]'); assert g.locator('.sp iframe').get_attribute('title')=='Spotify preview of Rebecca'; assert g.locator('.upnext strong').inner_text()==BY[BY['rebecca']['n']]['t']
        up(); g.clock.run_for(28000); up(isPaused=True,position=29600); assert ev('song_listen')[0]['place']=='page' and g.locator('.upnext.lit').count()==1; assert wide(); shot('song')
        g.locator('.upnext .play').click(); g.clock.run_for(100); g.wait_for_function('C.length===2'); assert g.evaluate('C[0].paused')
        spotify[0]=False; g.goto(U+'/songs/rebecca/'); g.wait_for_selector('.sp iframe',state='attached'); assert 'embed/track/' in g.locator('.sp iframe').get_attribute('src'); spotify[0]=True
        # a person is noticed once; test browsers are never counted; the switch works
        g.goto(U+'/about/'); assert not ev('real_visit'); g.mouse.move(50,50); g.mouse.move(90,90); g.mouse.wheel(0,200); g.wait_for_timeout(100); assert len(ev('real_visit'))==1
        assert g.evaluate('NC') and not g.locator('script[src*="googletagmanager"]').count() and not g.locator('script[src*="clarity"]').count()
        g.locator('[data-nocount]').click(); g.wait_for_load_state(); assert g.evaluate('localStorage["ms-nocount"]')=='1' and 'again' in g.inner_text('[data-nocount]'); shot('about','[data-nocount]')
        # a story that got away comes back after 1, 2, 3, 5 and 8 days, and only then
        day=2
        def visit(add):
            global day; day+=add; g.clock.set_fixed_time(f'2027-01-{day:02d}T12:00:00'); g.goto(U+'/guess/'); g.wait_for_selector('.game .seat')
            if g.locator('.gform').count():
                seen=g.inner_text('.gsay'); t=BY[G['games'][day+13][0]]['t']; g.fill('#guess',t); g.keyboard.press('Enter'); g.wait_for_selector('.gfoot h3'); return seen
        TRY=g.get_by_role('button',name='Try the one that got away'); old=BY[G['games'][14][0]]['t']
        for i,gap in enumerate((1,2,3,5,8)):
            if gap>1: visit(gap-1); assert not TRY.count(),(gap,'too early')
            assert 'got away is back' in visit(1); TRY.click(); assert g.inner_text('.game .seat')=='Back again, number 15'
            if i==0: shot('game-back')
            g.fill('#guess',old); g.keyboard.press('Enter'); g.wait_for_selector('.gfoot h3'); say=g.inner_text('.gsay')
            assert (f'comes back in {(2,3,5,8)[i]} days' in say) if i<4 else 'you know it now' in say,say; assert ev('game_back')[0]['value']==i+1 and wide()
            if i==0: shot('game-back-done')
        assert g.evaluate('localStorage["ms-back"]')=='{}'
        # missing it again starts over, and a reload does not bring it back early
        g.evaluate("localStorage['ms-back']=JSON.stringify({'"+G['games'][14][0]+"':{n:15,r:3,due:1}})"); visit(1); TRY.click()
        for _ in range(4): g.locator('.gform .btn').click()
        assert 'away again. It comes back tomorrow' in g.inner_text('.gsay'); g.reload(); g.wait_for_selector('.gfoot h3'); assert not TRY.count()
        c.close()
    # an ordinary browser is counted, until the switch is used
    c=b.new_context(user_agent='Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/140 Safari/537.36',timezone_id='America/Vancouver'); c.add_init_script("Object.defineProperty(navigator,'webdriver',{get:()=>false})"); g=c.new_page(); g.route('**/*',route); tags=lambda:g.locator('script[src*="googletagmanager"],script[src*="clarity.ms"]').count()
    g.goto(U+'/about/'); assert tags()==2,tags(); g.locator('[data-nocount]').click(); g.wait_for_timeout(500); assert tags()==0,tags()
    b.close(); assert not er,er
print('game, player, listening times and counting OK')
