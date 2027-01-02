#!/usr/bin/env python3
"""Builds the Musical Summaries site.
  python3 build.py                 -> ../dist      (live site, clean URLs, embedded players)
  python3 build.py --preview       -> ../preview   (single-folder preview, players replaced by links)
Set SITE_URL below (or as an environment variable) to the real address before going live."""
import json,re,os,sys,html,shutil,datetime
import genome
from PIL import Image,ImageDraw,ImageFont
PREVIEW='--preview' in sys.argv
SITE=os.environ.get('SITE_URL','https://musicalsummaries.com').rstrip('/')
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'..','preview' if PREVIEW else 'dist')
E=lambda s:html.escape(str(s),quote=True)
TOP20='https://open.spotify.com/playlist/0y3VW7KKO5AyZ1veLZE3CU'; ARTIST='https://open.spotify.com/artist/7kHDV2upBcolFSzYWFCXm1'; YT='https://www.youtube.com/@musicalsummaries'
SHELVES=[
('christmas','Christmas books','Unusual Christmas songs based on books','Scrooge, the Grinch, a stolen goose and a locked room full of suspects. These are Christmas songs with a plot, each one made from a story people read when the nights are long. Play them while you cook, wrap or drive home, then read the book by the tree.'),
('classics','Classic literature','Songs inspired by classic literature','The books on the school list, and the ones you always meant to get to. Each of these classics is now a song of a few minutes that follows the real story, with its characters, places and turns. They are a good way in before you read, and a good way back if you already have.'),
('children','Children\u2019s books','Songs inspired by children\u2019s books','Barns, burrows, wardrobes and one very bad banana of a middle school. These songs come from the stories children ask for again. They are made to be shared by a listener of seven and a listener of seventy, on the same sofa or in the same car.'),
('fantasy','Fantasy and wonder','Songs based on fantasy books','Through the wardrobe, down the rabbit hole, over the Misty Mountains. These songs come from books where the map has no edges. We leave the giant film orchestras to the films and tell the tales the older way, by a fire, one voice at a time.'),
('dark','Gothic and dystopian','Songs about dystopia and gothic books','Big houses with a locked door. Governments with a microphone in the wall. These songs come from the books that make you check the hallway, and they are best played at night with one lamp on.'),
('mystery','Mysteries','Murder mystery songs based on books','A clue in every verse, and no spoilers at the end. Our mystery songs set the scene, introduce the suspects and stop before the detective does. If you want to know who did it, you will have to read the book.'),
('ancient','Myth and ancient texts','Songs about Greek mythology and old tales','Long before books were read, they were sung. These songs come from the oldest shelf we have: Greek tragedy, scripture, and tales told in the dark to stay alive until morning. We gave them back some of the instruments they were born with.'),
('modern','Modern fiction and ideas','Book club songs based on modern books','Books from the last sixty years or so, from Gilead to Kabul to a very competitive street in Kringletown. The writers are close to our own time and the songs are too, with one foot in the present and a good story to tell.')]
SHELVES[2]=(SHELVES[2][0],SHELVES[2][1],SHELVES[2][2],SHELVES[2][3].replace('one very bad banana of a middle school','one badly designed middle school'))
SN={s[0]:s for s in SHELVES}
MATCH={'gatsby':['Great Gatsby'],'handmaid':['Handmaid'],'animal':['Animal Farm'],'wimpy':['Wimpy'],'48laws':['48 Laws of Power \u2014','48 Laws of Power (A'],'rebecca':['Rebecca'],'watership':['Watership'],'medea':['Medea'],'kite':['Kite Runner'],'charlotte':["Charlotte's"],'oliver':['Oliver'],'gone':['Gone With'],'carol':['Christmas Carol'],'antonia':['Antonia'],'bible':['The Bible'],'faust':['Faust'],'henryadams':['Henry Adams'],'gulliver':['Gulliver'],'oedipus':['Oedipus'],'willows':['Willows'],'narnia':['Wardrobe'],'cuckoo':['Cuckoo'],'pride':['Pride and Prejudice \u2013','Pride and Prejudice$'],'redblack':['Red and the Black'],'outlander':['Outlander'],'poirot':['Poirot'],'carbuncle':['Carbuncle'],'neighbor':['My Neighbor'],'miracle':['Miracle'],'nutcracker':['Nutcracker'],'grinch':['Grinch'],'skipping':['Skipping'],'polar':['Polar'],'magi':['Magi'],'nightbefore':['Night Before'],'potter':['Harry Potter'],'solace':['Solace'],'hobbit':['Hobbit'],'mistletoe':['Mistletoe'],'1984':['1984'],'letters':['Letters from'],'kingsmen':['King\u2019s Men'],'deadsouls':['Dead Souls'],'ficciones':['Ficciones'],'nights':['One Thousand'],'midnight':["Midnight's"],'tristram':['Tristram']}
MATCH.update(json.load(open(HERE+'/data/releases.json')))  # songs added with add_release.py
THEME=dict(l.rstrip('\n').split('|',1) for l in open(HERE+'/themes.txt',encoding='utf8') if '|' in l)
def load():
    meta=json.load(open(HERE+'/data/spotify.json')); yt=json.load(open(HERE+'/data/youtube.json')); out=[]
    for f in ('songs1.txt','songs2.txt','songs3.txt'):
        for block in open(f'{HERE}/{f}',encoding='utf8').read().split('\n@'):
            L=[l for l in block.strip().lstrip('@').split('\n') if l]
            p=L[0].split('|'); s=dict(slug=p[0],title=p[1],author=p[2],year=p[3],shelves=p[4].split(','),key=p[5],short=p[6] if len(p)>6 else None)
            for l in L[1:]:
                if l[0]!='Q': s[l[0]]=l[3:].strip().replace("'",'\u2019')
            s['Q']=[l[3:].strip().replace("'",'\u2019').split(' | ',1) for l in L[1:] if l[0]=='Q']   # questions people search, with answers
            s['title']=s['title'].replace("'",'\u2019'); s['vers']=[]
            for m in MATCH.get(s['key'],[]):
                rx=re.compile('^'+re.escape(m[:-1])+'$' if m.endswith('$') else re.escape(m),re.I)
                a=next(d for d in meta if rx.search(d['name'])); y=next((y for y in yt if rx.search(y[1])),None)
                s['vers'].append(dict(album=a['album'],track=a['track'],sec=round(a['ms']/1000),date=a['date'],yt=y[2] if y else None,views=(y[4] or 0) if y else 0))
            s['kind']=s.get('K','book').lower(); assert s['kind'] in genome.NOUN,(s['slug'],s['kind'])   # K: movie, show, game or topic; a book when left out
            s['M']=THEME[s['slug']].replace("'",'\u2019')
            s['main']=s['vers'][0] if s['vers'] else None; s['views']=sum(v['views'] for v in s['vers'])
            out.append(s)
    return out
songs=load(); live=[s for s in songs if s['main']]; soon=[s for s in songs if not s['main']]
# Play counts: DistroKid's last 365 days, saved by set_plays.py. Only the PLAYS_TOP most played songs show their own count; the home page shows the total for all.
PLAYS=json.load(open(HERE+'/data/plays.json')); PLAYS_TOP=3
OTHER=json.load(open(HERE+'/data/plays_other.json'))  # streaming services that only appear in the earnings report, a month or two late
SERVICES=dict(facebook='Facebook and Instagram',tiktok='TikTok',spotify='Spotify',youtube='YouTube',apple='Apple Music',amazon='Amazon Music',deezer='Deezer',tidal='Tidal',pandora='Pandora',qobuz='Qobuz',netease='NetEase',anghami='Anghami',boomplay='Boomplay')
for s in songs: s['plays']={k:sum(d['songs'].get(v['track'],{}).get(k,0) for v in s['vers'] for d in (PLAYS,OTHER)) for k in SERVICES}; s['total']=sum(s['plays'].values())
vrank=sorted(live,key=lambda s:-s['views']); rank=sorted(vrank,key=lambda s:-s['total']); TOP=rank[:PLAYS_TOP]; ALLPLAYS=sum(s['total'] for s in live); newest=sorted(live,key=lambda s:max(v['date'] for v in s['vers']),reverse=True)
SD=lambda d:datetime.date.fromisoformat(d).strftime('%-d %B %Y')
mmss=lambda n:f'{n//60}:{n%60:02d}'
words=lambda n:f'{n//60} min {n%60:02d} s'
LAST=max(max(v['date'] for v in s['vers']) for s in live)
alike=lambda a,b:len(set(a['shelves'])&set(b['shelves']))*2+(a['author']==b['author'])*5+(a['shelves'][0]==b['shelves'][0])
NEXT={}; cur=rank[0]; left=rank[1:]
while left: n=max(left,key=lambda o:(alike(cur,o),-rank.index(o))); NEXT[cur['slug']]=n; left.remove(n); cur=n
NEXT[cur['slug']]=rank[0]
for s in soon: NEXT[s['slug']]=max(rank,key=lambda o:(alike(s,o),-rank.index(o)))
# ---------- SEO genome: which wording each song page is testing (see GENOME.md) ----------
GENOME=genome.load(HERE+'/genome.json')
TARGETS=genome.load(HERE+'/targets.json')
for s in songs: s['target']=TARGETS.get(s['slug'])
GA4=json.load(open(HERE+'/site.json')).get('ga4','')
if GA4 and not re.fullmatch(r'G-[A-Z0-9]{6,12}',GA4): sys.exit('site.json: ga4 must look like G-XXXXXXXXXX')
# Visit counts: no ads, and visitors in Europe are not given a cookie (Google's consent mode).
EU='AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split()
# Not counted: robots that say so (link checkers, search engines, test browsers) and any browser where "Stop counting my visits" was tapped on the About page.
OFF="""window.NC=navigator.webdriver||/bot|crawl|spider|headless|facebookexternal|meta-external|lighthouse/i.test(navigator.userAgent);try{NC=NC||localStorage.getItem('ms-nocount')==='1'}catch(e){}"""
GA='' if PREVIEW or not GA4 else f"""<script>{OFF}window.dataLayer=[];function gtag(){{dataLayer.push(arguments)}}
gtag('consent','default',{{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'}});
gtag('consent','default',{{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',region:{json.dumps(EU)}}});
gtag('js',new Date());gtag('config','{GA4}',{{allow_google_signals:false}});
if(!NC){{const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id={GA4}';document.head.append(s)}}</script>"""
# Microsoft Clarity: heatmaps and recordings of taps and scrolling. Not loaded for visitors whose clock is set to Europe; no ad cookies.
CLARITY=json.load(open(HERE+'/site.json')).get('clarity','')
if CLARITY and not re.fullmatch(r'[a-z0-9]{8,14}',CLARITY): sys.exit('site.json: clarity must be the short project ID')
if CLARITY and not PREVIEW: GA+=f"""<script>if(!window.NC&&!/^(Europe|Arctic)\\/|^Atlantic\\/(Reykjavik|Canary|Madeira|Azores|Faroe)|^Asia\\/Nicosia/.test(Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/')){{window.clarity=function(){{(clarity.q=clarity.q||[]).push(arguments)}};clarity('consentv2',{{ad_Storage:'denied',analytics_Storage:'granted'}});const s=document.createElement('script');s.async=true;s.src='https://www.clarity.ms/tag/{CLARITY}';document.head.append(s)}}</script>"""
# ---------- images ----------
HUES={}
def vivid(im):
    q=im.convert('RGB').resize((80,80)).quantize(12).convert('RGB').getcolors(6400); import colorsys; best=None; cand=[]
    for n,c in q:
        h,l,sat=colorsys.rgb_to_hls(*[x/255 for x in c]); sc=(n/6400)**.45*(sat+.12)*(1-abs(l-.42))
        hb=int(((h+1/16)%1)*8); sc/=(1+.28*HUES.get(hb,0)) if sat>.12 else 3
        if best is None or sc>best[0]: best=(sc,h,l,sat,hb)
    _,h,l,sat,hb=best; HUES[hb]=HUES.get(hb,0)+1; l=min(max(l,.2),.36); sat=min(max(sat,.38),.8)
    return '#%02x%02x%02x'%tuple(round(x*255) for x in colorsys.hls_to_rgb(h,l,sat))
SOONC=['#1f4e79','#7a2f8f','#0f6b63','#355e2b','#6d1220','#2c5f7c','#8a4b12','#7b5a1e','#0b5d3f']
def images():
    os.makedirs(OUT+'/img',exist_ok=True); os.makedirs(OUT+'/og',exist_ok=True)
    F=lambda n:ImageFont.truetype(HERE+'/fonts/Marcellus.ttf',n)
    for s in vrank:
        im=Image.open(f"{HERE}/covers/{s['main']['album']}.jpg").convert('RGB'); s['color']=vivid(im)
        for w in (320,640):
            p=f"{OUT}/img/{s['slug']}-{w}.webp"
            if not os.path.exists(p): im.resize((w,w),Image.LANCZOS).save(p,quality=80,method=5)
    for s,c in zip(soon,SOONC): s['color']=c
    if PREVIEW: return
    def card(path,glow,title,sub,cover=None):
        rgb=tuple(int(glow[i:i+2],16) for i in (1,3,5)); W=Image.new('RGB',(1200,630),'#0c0812')
        if cover:   # the song's own colour, glowing behind its cover
            g=Image.radial_gradient('L').resize((1500,1200)).point(lambda v:int(max(0,181-v)*1.3)); W.paste(Image.new('RGB',g.size,rgb),(315-750,315-600),g); W.paste(cover.resize((510,510),Image.LANCZOS),(60,60)); x=620; R=1140
        else: W=Image.open(HERE+'/still.jpg').convert('RGB').crop((0,45,1600,885)).resize((1200,630),Image.LANCZOS); x=64; R=690
        d=ImageDraw.Draw(W); n=80
        while True:
            lines=[];cur=''
            for w in title.split():
                t=(cur+' '+w).strip()
                if d.textlength(t,F(n))>R-x and cur: lines.append(cur);cur=w
                else: cur=t
            lines.append(cur)
            if (len(lines)*n*1.12<340 and all(d.textlength(l,F(n))<=R-x for l in lines)) or n<34: break
            n-=4
        y=64
        for l in lines: d.text((x,y),l,font=F(n),fill='#f6f1ea'); y+=int(n*1.12)
        d.text((x,y+24),sub,font=F(31),fill='#cfc6cf'); mk=Image.open(HERE+'/logo/card-white.png').convert('RGBA'); W.paste(mk,(x,486),mk); d.text((x+mk.width+18,510),'Musical Summaries',font=F(36),fill='#f6f1ea'); W.save(path,quality=86)
    for s in songs: card(f"{OUT}/og/{s['slug']}.jpg",s['color'],s['title'],'The story behind the song',Image.open(f"{HERE}/covers/{s['main']['album']}.jpg").convert('RGB') if s['main'] else None)
    card(OUT+'/og/home.jpg','#57b9ff','Songs that tell the story of absolutely anything',f'{len(live)} songs and counting')
images()
# ---------- urls ----------
def path(kind,slug=''):
    base={'home':'','songs':'songs','song':f'songs/{slug}','shelf':f'shelves/{slug}','about':'about','teach':'songs-for-teaching-literature','press':'press','guess':'guess','music':'music-websites'}[kind]
    return base
def url(kind,slug='',depth=0):
    b=path(kind,slug); up='../'*depth
    if PREVIEW: return up+(b.replace('/','-') if b else 'index')+'.html'
    return (up+(b+'/' if b else '')) or './'
def canon(kind,slug=''): b=path(kind,slug); return SITE+'/'+(b+'/' if b else '')
def depth(kind): return 0 if PREVIEW else {'home':0,'songs':1,'song':2,'shelf':2,'about':1,'teach':1,'press':1,'guess':1,'music':1}[kind]
PROF=json.load(open(HERE+'/data/profiles.json'))
def plinks(g,cls='',rel='noopener me'): return ''.join(f'<li><a href="{E(u)}" target="_blank" rel="{rel}"{cls}>{E(n)}</a></li>' for n,u in PROF[g])
# a new address whenever these files change, so browsers never pair new pages with old styling
import hashlib
VER=hashlib.md5(b''.join(open(f'{HERE}/{f}','rb').read() for f in ('style.css','app.js','field.js','stars.js'))).hexdigest()[:8]
VERD=hashlib.md5(json.dumps([[s['slug'],s['title'],s.get('color'),bool(s['main'])] for s in songs]).encode()+b''.join(open(f'{HERE}/{f}','rb').read() for f in ('search/books.json','search/screen.txt','search/song_phrases.json','search/words.bin','search.js'))).hexdigest()[:8]
LOGO='<svg class="logo" viewBox="-66 -2 368 308" width="42" height="35" aria-hidden="true"><g transform="translate(0 0) scale(1)"><g fill="currentColor"><path d="M0,22C44,-22 96,-6 138,50V142C96,86 44,70 0,114Z"/><path d="M0,126C44,82 96,98 138,154V174C96,118 44,102 0,146Z"/><path d="M300,22C256,-22 204,-6 162,50V142C204,86 256,70 300,114Z"/><path d="M300,126C256,82 204,98 162,154V174C204,118 256,102 300,146Z"/><path d="M0,140C11,129 22,122 33,117V253H0Z"/><path d="M300,140C289,129 278,122 267,117V253H300Z"/><ellipse cx="-16.299999999999997" cy="262" rx="51" ry="37" transform="rotate(-22 -16.299999999999997 262)"/><ellipse cx="250.7" cy="262" rx="51" ry="37" transform="rotate(-22 250.7 262)"/></g><path d="M138,50L150,60L162,50V236L150,221L138,236Z" fill="#f2411f"/></g></svg>'
SVG_PLAY='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>'
VER=hashlib.md5((VER+open(HERE+'/stay.js',encoding='utf8').read()).encode()).hexdigest()[:8]; VERD=hashlib.md5((VERD+json.dumps([[s['slug'],NEXT[s['slug']]['slug'],s['main'] and [s['main']['track'],s['main']['yt']]] for s in songs])).encode()).hexdigest()[:8]
SP='https://open.spotify.com/track/'; WY='https://www.youtube.com/watch?v='
def cover(s,D,size=320,lazy=True,sizes='(max-width:600px) 45vw, 260px',alt=None):
    a=alt if alt is not None else f"Cover art for the {s['title']} song by Musical Summaries"
    return f'''<img src="{D}img/{s['slug']}-{size}.webp" srcset="{D}img/{s['slug']}-320.webp 320w, {D}img/{s['slug']}-640.webp 640w" sizes="{sizes}" width="{size}" height="{size}" alt="{E(a)}"{' loading="lazy"' if lazy else ' fetchpriority="high"'} decoding="async">'''
def play(s,label='',cls='play'):
    m=s['main']; return f'''<a class="{cls}" href="{SP}{m['track']}" data-track="{m['track']}" data-title="{E(s['title'])}" data-yt="{m['yt'] or ''}" data-slug="{s['slug']}" target="_blank" rel="noopener" aria-label="Play a preview of {E(s['title'])}">{SVG_PLAY}{label}</a>'''
def page(kind,slug,title,desc,body,ld=(),og='home',cls='',hue='',dim=1):
    k=depth(kind); D='../'*k
    nav=''.join(f'<a href="{url(*x[:2],k)}"{" aria-current=page" if (kind,slug)==x[:2] else ""}>{x[2]}</a>' for x in (('songs','','All songs'),('guess','','Daily game'),('shelf','christmas','Christmas'),('about','','About')))
    foot=''.join(f'<li><a href="{url("song",s["slug"],k)}">{E(s["title"])}</a></li>' for s in sorted(songs,key=lambda s:re.sub(r'^(The|A) ','',s['title'])))
    shelf=''.join(f'<li><a href="{url("shelf",x[0],k)}">{E(x[1])}</a></li>' for x in SHELVES)
    j=''.join('<script type="application/ld+json">'+json.dumps(dict({'@context':'https://schema.org'},**x),ensure_ascii=False).replace('</','<\\/')+'</script>' for x in ld)
    hd=f'<meta name="claude:search" content="{E(desc)}">' if PREVIEW else f'<link rel="canonical" href="{canon(kind,slug)}"><meta property="og:url" content="{canon(kind,slug)}"><meta property="og:image" content="{SITE}/og/{og}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="robots" content="index,follow,max-image-preview:large">'
    h=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>{E(title)}</title>
{hd}<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="{E(desc)}">
<meta property="og:type" content="{'music.song' if kind=='song' else 'website'}"><meta property="og:site_name" content="Musical Summaries"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta name="theme-color" content="#0c0812">
<link rel="icon" href="{D}icon.svg" type="image/svg+xml"><link rel="alternate icon" href="{D}favicon.ico" sizes="48x48"><link rel="apple-touch-icon" href="{D}apple-touch-icon.png"><link rel="preload" href="{D}fonts/marcellus.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{D}style.css?v={VER}">{j}</head>
<body class="{cls}" data-base="{D}" data-embed="{'off' if PREVIEW else 'on'}"{f' data-hue="{hue}" style="--a:{hue}"' if hue else ''}{f' data-dim="{dim}"' if dim!=1 else ''}><canvas id="field" aria-hidden="true"></canvas><a class="skip" href="#main">Skip to content</a>
<header class="top"><a class="mark" rel="home" href="{url('home','',k)}">{LOGO}Musical Summaries</a><nav aria-label="Main">{nav}</nav><button class="find" type="button" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>Search</span></button><details class="menu"><summary>Menu</summary><div>{nav}</div></details></header>
<main id="main">{body}</main>
<footer data-cam="rest"><div class="wrap"><p class="big">Listen on Spotify, YouTube and Apple Music.</p><p class="cta"><a class="btn" href="{ARTIST}" target="_blank" rel="noopener me">Follow on Spotify</a><a class="btn line" href="{YT}" target="_blank" rel="noopener me">Subscribe on YouTube</a><a class="btn line" href="{AM}" target="_blank" rel="noopener me">Follow on Apple Music</a></p><ul class="soc"><li><a href="https://www.tiktok.com/@musical.summaries" target="_blank" rel="noopener me">TikTok</a></li><li><a href="https://www.instagram.com/musicalsummaries/" target="_blank" rel="noopener me">Instagram</a></li><li><a href="https://www.facebook.com/musicalsummaries/" target="_blank" rel="noopener me">Facebook</a></li><li><a href="https://www.deezer.com/artist/363727442" target="_blank" rel="noopener me">Deezer</a></li><li><a href="https://tidal.com/artist/72119685" target="_blank" rel="noopener me">Tidal</a></li><li><a href="{url('press','',k)}">Press kit and all links</a></li></ul>
<div class="fam"><a href="https://atdao.org/" target="_blank" rel="noopener">An Ascension Technologies project</a><a href="https://linktr.ee/Avielcarlos" target="_blank" rel="noopener me">All links</a></div>
<div class="fcols"><section><h2>Shelves</h2><ul>{shelf}<li><a href="{url('teach','',k)}">For teachers</a></li>{'' if PREVIEW else f'<li><a href="{url("music","",k)}">The 100 biggest music websites</a></li>'}</ul></section><section class="az"><h2>Every song, A to Z</h2><ul>{foot}</ul></section></div>
<div class="last"><p class="fine">Musical Summaries makes original songs that sum up anything, using AI music tools. We started with books, and we hope you read them. We are independent and are not affiliated with or endorsed by the authors, estates, publishers, studios or other rights holders.</p><button type="button" data-motion hidden>Pause motion</button></div></div></footer>
<dialog class="search" aria-label="Search songs and make requests"><form method="dialog"><label for="q">Find a song, or ask for one about anything</label><div class="row"><input id="q" type="search" autocomplete="off" placeholder="Try Scrooge, whale hunting or black holes"><button value="close">Close</button></div></form><p class="said" role="status"></p><ul class="hits"></ul></dialog>
<div class="dock" hidden><div class="dockbar"><p></p><span><a class="full">Read the story</a><a class="ytl" target="_blank" rel="noopener">YouTube</a><button type="button" class="nx" hidden>Next</button><button type="button" class="shut">Close</button></span></div><div class="frame"></div></div>
<script src="{D}data.js?v={VERD}" defer></script><script src="{D}app.js?v={VER}" defer></script><script src="{D}stay.js?v={VER}" defer></script><script src="{D}field.js?v={VER}" defer></script>{GA}</body></html>'''
    b=path(kind,slug); f=os.path.join(OUT,url(kind,slug,0)) if PREVIEW else os.path.join(OUT,b,'index.html')
    os.makedirs(os.path.dirname(f),exist_ok=True); open(f,'w',encoding='utf8').write(h)
def crumbs(*xs): return {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,'name':n,'item':u} for i,(n,u) in enumerate(xs)]}
# Apple Music: song ids by Spotify track. geo.music.apple.com opens the visitor's own country's store.
APPLE=json.load(open(HERE+'/data/apple.json'))
AM='https://geo.music.apple.com/artist/musical-summaries/1863788383'
def apple(v): x=APPLE.get(v['track']); return f"https://geo.music.apple.com/album/{x['album']}?i={x['song']}" if x else ''
# iTunes Store: same ids; app=itunes opens the store where the song can be bought instead of streamed.
def itunes(v): x=APPLE.get(v['track']); return f"https://geo.itunes.apple.com/album/{x['album']}?i={x['song']}&amp;ls=1&amp;app=itunes" if x else ''
GROUP={'@type':'MusicGroup','@id':SITE+'/#artist','name':'Musical Summaries','url':SITE+'/','logo':SITE+'/press/logo.png','image':SITE+'/og/home.jpg','description':'Original songs that sum up anything, starting with great books.','sameAs':[ARTIST,YT,'https://music.apple.com/us/artist/musical-summaries/1863788383','https://www.tiktok.com/@musical.summaries','https://www.instagram.com/musicalsummaries/','https://www.facebook.com/musicalsummaries/','https://www.deezer.com/artist/363727442','https://tidal.com/artist/72119685','https://musicbrainz.org/artist/cb3e5cf3-466d-495d-8bb8-8851d3ab33be']}
# one light for each shelf, and a light version of a song's own colour for glows and small text
SHUE=dict(christmas='#3fe0a0',classics='#ffd257',children='#ff9a4d',fantasy='#8c8dff',dark='#d3a0ff',mystery='#57b9ff',ancient='#ff8a6a',modern='#6fe3e1')
def light(c):
    import colorsys
    h,l,sat=colorsys.rgb_to_hls(*[int(c[i:i+2],16)/255 for i in (1,3,5)]); return '#%02x%02x%02x'%tuple(round(x*255) for x in colorsys.hls_to_rgb(h,.68,max(sat,.72)))
def qa(items): return ''.join(f'<details class="q"{" open" if i==0 else ""}><summary><h3>{E(q)}</h3></summary><p>{a}</p></details>' for i,(q,a) in enumerate(items))
def tile(s,k): 
    D='../'*k; return f'''<li class="tile"><a href="{url('song',s['slug'],k)}">{cover(s,D,alt='')}<strong>{E(s['title'])}</strong><span>{E(s['author'])}</span></a>{play(s)}</li>'''
def row(s,k,n=None):
    c=f'<small class="count3">{s["total"]:,} plays and views</small>' if n and s in TOP else ''
    D='../'*k; return f'''<li>{f'<b class="n">{n}</b>' if n else ''}<a href="{url('song',s['slug'],k)}">{cover(s,D,sizes='72px',alt='')}<span><strong>{E(s['title'])}</strong><small>{E(s['author'])}</small>{c}</span></a><time>{mmss(s['main']['sec'])}</time>{play(s)}</li>'''
def first(t):
    p=re.findall(r'.+?[.?!](?= |$)',t); return p[0] if len(p[0])>45 or len(p)<2 else p[0]+p[1]
def clip(t,n):
    if len(t)<=n: return t
    return t[:n-1].rsplit(' ',1)[0].rstrip(',;:.')+'\u2026'
# ---------- home ----------
order=rank[:]; 
def spine(s,i):
    w=round(26+ (s['main']['sec']-180)/300*46); h=[100,92,97,88,95,90,99,86][(len(s['author'])+len(s['title']))%8]
    return f'''<li style="--c:{s['color']};--w:{max(w,30)}px;--h:{h}%"{' class="on"' if i==0 else ''}><a class="spine" href="{url('song',s['slug'],0)}"><span{' class="sm"' if len(s['title'])>27 else ''}>{E(s['title'])}</span></a><div class="out"><a href="{url('song',s['slug'],0)}" tabindex="-1" aria-hidden="true">{cover(s,'',size=640,lazy=i>0,sizes='340px',alt='')}</a>{play(s,' Preview','pill')}</div></li>'''
fe=next(s for s in songs if s['slug']=='rebecca'); xmas=[s for s in rank if 'christmas' in s['shelves']]
hi=rank[0]; nw=newest[0]   # the latest release sits near the top, smaller than the most played song (Avi, 29 Dec 2026)
fresh=f'''<div class="fresh"><a href="{url('song',nw['slug'],0)}">{cover(nw,'',sizes='96px',lazy=False,alt='')}<span><small>Latest release, {SD(max(v['date'] for v in nw['vers'])).rsplit(' ',1)[0]}</small><strong>{E(nw['title'])}</strong><small>{E(nw['author'])}</small></span></a>{play(nw)}</div>'''
ASKS=[('What is a musical summary?','It is the whole of something in one song: a book, a movie, a moment in history, a life or an idea. Each song follows the real story or the real facts. With books we usually stop just before the ending, because that part belongs to the author.'),
('Can I ask for a song about anything?','Yes. Type it into the search. If we have not made it yet, tap Request. You can pick a music style too. We save only the title, a few words on what it is and the style, and we do not ask who you are.'),
('Where can I hear the songs?','Tap any play button for a preview here. The full songs are on Spotify, YouTube and Apple Music, and on other services such as Deezer and Tidal.'),
('Are the songs made with AI?','They are created with the help of AI music tools and shaped by people who love a good story. Every song is new and written for its subject.')]
# ---------- guess the story: one a day (data/game.txt) ----------
GSTART='2026-12-18'
def byline(s):
    a,y=s['author'],s['year']; w='It has '+a.lower() if a in ('Many authors','Various authors') else 'It is by '+a
    return w+(f' and was first published in {y}.' if y.isdigit() else f' and dates from {y}.' if 'BC' in y else f' and is {y.lower()}.')
BYSLUG={s['slug']:s for s in songs}; GAMES=[l.strip().split('|') for l in open(HERE+'/data/game.txt',encoding='utf8') if l.strip() and l[0]!='#']
assert all(len(l)==4 and l[0] in BYSLUG for l in GAMES) and len({l[0] for l in GAMES})==len(GAMES),'data/game.txt: each line is a page slug and three clues, once each'
GJ=json.dumps(dict(start=GSTART,games=[[l[0],*(c.replace("'",'\u2019') for c in l[1:]),byline(BYSLUG[l[0]])] for l in GAMES]),ensure_ascii=False,separators=(',',':'))
GV=hashlib.md5(GJ.encode()).hexdigest()[:8]
GAME='' if PREVIEW else f'<section class="wrap guess" id="today" data-cam="page" data-hue="#6fe3e1" style="--a:#6fe3e1"><h2>Guess the story</h2><p class="lede">Four clues, one story. There is a new one every day.</p><div class="game pane" data-game="{GV}"><noscript>The game needs JavaScript.</noscript></div></section>'
home=f'''<nav class="dots" aria-label="On this page">{''.join(f'<a href="#{i}" style="--a:{c}"><span>{n}</span></a>' for i,n,c in (('start','Start','#57b9ff'),('today','Guess the story','#6fe3e1'),('bookshelf','The bookshelf','#ffd257'),('most-played','Most played','#ff9a4d'),('one-story','One story, up close','#ff8a6a'),('christmas','The Christmas shelf','#3fe0a0'),('shelves','All the shelves','#8c8dff'),('new','New and coming next','#d3a0ff')))}</nav>
<section class="hero" id="start" data-cam="hero"><div class="wrap"><div class="copy"><h1>Songs that tell the story of absolutely anything</h1><p class="lede">We started with great books. Here are {len(live)} songs, each one a whole story in a few minutes. Movies, history, science, famous lives, big ideas: ask for anything, and it could be next.</p><p class="cta"><button class="seek" type="button">Find a song, or ask for one</button><a class="btn line" href="#bookshelf">Pull a book off the shelf</a></p><div class="below"><p class="badge"><svg viewBox="0 0 48 60" width="44" height="55" aria-hidden="true"><path d="M13 32 6 57l10-5 6 8 5-24zM35 32l7 25-10-5-6 8-5-24z" fill="#e4572e"/><circle cx="24" cy="21" r="20" fill="#ffc629"/><circle cx="24" cy="21" r="14.5" fill="none" stroke="#24103b" stroke-width="2"/><path d="M21 28.5a3.4 2.7 0 1 1-2-2.4V14l11-2.4v13.6a3.4 2.7 0 1 1-2-2.4v-7.2l-7 1.5z" fill="#24103b"/></svg><span><strong>{ALLPLAYS:,}</strong> <span>plays and views in the past year</span></span></p>{fresh}</div></div></div></section>
{GAME}
<section class="books" id="bookshelf" data-cam="book"><div class="wrap"><h2>Pull a book off the shelf</h2><p class="lede">The most played stand first. The thicker the spine, the longer the song.</p></div>
<div class="shelf" tabindex="0" role="group" aria-label="Bookshelf of songs, most played first"><ul>{''.join(spine(s,i) for i,s in enumerate(order))}</ul></div><div class="board"></div></section>
<section class="wrap most" id="most-played" data-cam="staff" data-hue="#ff9a4d"><h2>Most played</h2><div class="split pane"><a class="lead1" href="{url('song',hi['slug'],0)}">{cover(hi,'',640,sizes='(max-width:800px) 92vw, 480px',alt='')}<strong>{E(hi['title'])}</strong><span class="count3">{hi['total']:,} plays and views</span><span>{E(first(hi['B']))}</span></a><ol class="list">{''.join(row(s,0,i+1) for i,s in enumerate(rank[:9]))}</ol></div><p class="top20"><a class="btn" href="{TOP20}" target="_blank" rel="noopener">Play the Top 20 on Spotify</a><span>Our most played book songs in one playlist, updated every month.</span></p></section>
<section class="near right" id="one-story" data-cam="climb" data-hue="{light(fe['color'])}" style="--a:{light(fe['color'])}"><div class="wrap"><div class="copy"><p class="seat">The story behind the song</p><h2 class="sr">One story, up close</h2><blockquote>The narrator never says her name in the book, and the song keeps her secret too.</blockquote><div class="with">{cover(fe,'',320,sizes='92px',alt='')}<p>Every song here has a page about the book, where it came from, and how we decided what it should sound like. {E(fe['title'])} was slow gothic folk from the first line.</p></div><p class="cta"><a class="btn" href="{url('song','rebecca',0)}">Read about {E(fe['title'])}</a></p></div></div></section>
<section class="xmas" id="christmas" data-cam="staff" data-hue="#3fe0a0" style="--a:#3fe0a0"><div class="wrap"><h2>The Christmas shelf</h2><p>{len(xmas)} songs for the longest nights of the year. <a href="{url('shelf','christmas',0)}">See them all</a></p></div><ul class="rail" tabindex="0" aria-label="Christmas songs">{''.join(tile(s,0) for s in xmas)}</ul></section>
<section class="gather" id="shelves" data-cam="above" data-hue="#8c8dff"><div class="wrap"><h2>Seen from above, it is one record</h2><p class="lede">{len(songs)} stories on {['','one','two','three','four','five','six','seven','eight','nine','ten'][len(SHELVES)] if len(SHELVES)<11 else len(SHELVES)} shelves. Start with the one that sounds like you.</p></div></section>
<section class="wrap dirs" data-cam="above" data-hue="#8c8dff" aria-label="All the shelves"><ul class="pane dir">{''.join(f'<li style="--a:{SHUE.get(x[0],"#57b9ff")}"><a href="{url("shelf",x[0],0)}"><strong>{E(x[1])}</strong><span>{E(first(x[3].replace("'",'\u2019')))}</span><i>{sum(x[0] in s["shelves"] for s in songs)} songs</i></a></li>' for x in SHELVES)}</ul></section>
<section class="wrap" id="new" data-cam="side" data-hue="#d3a0ff"><h2>Just released</h2><ul class="grid">{''.join(tile(s,0) for s in newest[:8])}</ul></section>
<section class="wrap next" data-cam="side" data-hue="#d3a0ff"><h2>Coming next</h2><p class="lede">These songs are written and on their way. Watch the first glimpse of each one on YouTube.</p><ul class="pane dir">{''.join(f'<li style="--a:{light(s["color"])}"><a href="{url("song",s["slug"],0)}"><strong>{E(s["title"])}</strong><span>{E(s["author"])}</span></a></li>' for s in soon)}</ul></section>
<section class="wrap" data-cam="all"><div class="pane two"><h2>Good questions</h2><div>{qa(ASKS)}</div></div></section>
<section class="join" data-cam="above"><div class="wrap"><h2>What should we sing next?</h2><p class="lede">Bring a book, a movie, a hero or a question you cannot shake. It takes a few seconds, and it could be the next song.</p><p class="cta"><button class="seek" type="button">Ask for a song</button><a class="btn line" href="{url('songs','',0)}">See every song, A to Z</a></p></div></section>'''
page('home','','Musical Summaries: Songs Based on Books and Beyond',f'Songs that tell a story, about anything. Hear the first {len(live)}, from The Great Gatsby to A Christmas Carol, then ask for a movie, a moment in history or an idea.',home,[{'@type':'WebSite','@id':SITE+'/#website','name':'Musical Summaries','alternateName':['MusicalSummaries','musicalsummaries.com'],'url':SITE+'/','description':'Original songs that sum up anything, starting with great books.','publisher':{'@id':SITE+'/#artist'}},GROUP,{'@type':'ItemList','name':'Most played book songs','itemListElement':[{'@type':'ListItem','position':i+1,'url':canon('song',s['slug']),'name':s['title']} for i,s in enumerate(rank[:10])]}],cls='home')
# ---------- all songs ----------
chips='<button type="button" data-f="" aria-pressed="true">All</button>'+''.join(f'<button type="button" data-f="{x[0]}" aria-pressed="false">{E(x[1])}</button>' for x in SHELVES)
az=sorted(live,key=lambda s:re.sub(r'^(The|A) ','',s['title']))
allp=f'''<section class="wrap head" data-cam="page"><h1>Songs about books, A to Z</h1><p>Every book we have turned into a song, A to Z. Choose a shelf, or type a title, author or character.</p><label class="filter"><span>Find a song</span><input id="filter" type="search" autocomplete="off" placeholder="Orwell"></label><div class="chips" role="group" aria-label="Shelves">{chips}</div><p class="count" role="status">{len(az)} songs</p></section>
<section class="wrap" data-cam="staff"><ul class="grid all">{''.join(tile(s,depth('songs')).replace('<li class="tile"',f'<li class="tile" data-s="{s["slug"]}"') for s in az)}</ul><p class="none" hidden>No song matches that yet. Try an author, or a character such as Scrooge.</p></section>'''
page('songs','',f'Songs About Books, A to Z: {len(live)} Songs Based on Books',f'Browse {len(live)} songs about books, from classics and children\u2019s stories to fantasy and mysteries. Preview each song and read the story behind it.',allp,[{'@type':'CollectionPage','name':'All book songs','url':canon('songs'),'isPartOf':{'@id':SITE+'/#artist'}},{'@type':'ItemList','itemListElement':[{'@type':'ListItem','position':i+1,'url':canon('song',s['slug']),'name':s['title']} for i,s in enumerate(az)]},crumbs(('Home',SITE+'/'),('All songs',canon('songs')))],dim=.8)
# ---------- shelves ----------
for x in SHELVES:
    k=depth('shelf'); D='../'*k; ms=[s for s in rank if x[0] in s['shelves']]; ns=[s for s in soon if x[0] in s['shelves']]
    b=f'''<section class="wrap head" data-cam="page"><p class="seat">{E(x[1])}, {len(ms)} songs</p><h1>{E(x[2])}</h1><p>{E(x[3].replace("'",'’'))}</p></section><section class="wrap" data-cam="staff"><ul class="stories pane">{''.join(f"""<li><a href="{url('song',s['slug'],k)}">{cover(s,D,alt='')}</a><div><h2><a href="{url('song',s['slug'],k)}">{E(s['title'])}</a></h2><p class="by">{E(s['author'])}, {mmss(s['main']['sec'])}</p><p>{E(first(s['S']))}</p>{play(s,' Preview','pill')}</div></li>""" for s in ms)}</ul>{'<h2>Coming next to this shelf</h2><ul class="plain">'+''.join(f'<li><a href="{url("song",s["slug"],k)}">{E(s["title"])}</a> by {E(s["author"])}</li>' for s in ns)+'</ul>' if ns else ''}<h2>Other shelves</h2><ul class="plain inline">{''.join(f'<li><a href="{url("shelf",y[0],k)}">{E(y[1])}</a></li>' for y in SHELVES if y!=x)}</ul></section>'''
    page('shelf',x[0],' '.join(w if w in ('and','on','by') else w[0].upper()+w[1:] for w in x[2].split())+' | Musical Summaries',genome._fill(x[2]+'. '+x[3],'',clip),b,[{'@type':'CollectionPage','name':x[2],'url':canon('shelf',x[0]),'description':x[3]},{'@type':'ItemList','itemListElement':[{'@type':'ListItem','position':i+1,'url':canon('song',s['slug']),'name':s['title']} for i,s in enumerate(ms)]},crumbs(('Home',SITE+'/'),(x[1],canon('shelf',x[0])))],hue=SHUE.get(x[0],''),dim=.8)
# ---------- songs ----------
# what a page calls its subject: (label, who made it, when, schema.org type, schema.org role)
KINDS={'book':('Book','Author','First published','Book','author'),'movie':('Movie','Director','Released','Movie','director'),'show':('Show','Creator','First shown','TVSeries','creator'),'game':('Game','Made by','Released','VideoGame','creator'),'topic':('Subject','','When','Thing','')}
SHORTS=json.load(open(f'{HERE}/data/shorts.json'))   # song page -> its best YouTube Short; how to choose: README
def related(s):
    return sorted([o for o in live if o is not s],key=lambda o:(-(len(set(o['shelves'])&set(s['shelves']))*2+(o['author']==s['author'])*5+(o['shelves'][0]==s['shelves'][0])),abs(rank.index(o)-(rank.index(s) if s in rank else 0))))[:4]
def upnext(s,k):
    n=NEXT[s['slug']]; return f'<div class="fresh upnext"><a href="{url("song",n["slug"],k)}">{cover(n,"../"*k,sizes="68px",alt="")}<span><small>Next story</small><strong>{E(n["title"])}</strong><small>{E(n["author"])}</small></span></a>{play(n)}</div>'
for s in songs:
    k=depth('song'); D='../'*k; m=s['main']; T=E(s['title']); vs=s['vers']; ys=s['year']; by=f"{E(s['author'])}"
    def players(v,i):
        lab='' if len(vs)==1 else f'<h3>{["Version one","Version two"][i]}, {SD(v["date"])}</h3>'
        sp='' if PREVIEW else f'<div class="sp" data-sp="{v["track"]}"></div><noscript><iframe title="Spotify preview of {T}" src="https://open.spotify.com/embed/track/{v["track"]}" width="100%" height="152" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe></noscript>'
        links=f'<p class="cta"><a class="btn" href="{SP}{v["track"]}" target="_blank" rel="noopener">Listen on Spotify</a>'+(f'<a class="btn line" href="{WY}{v["yt"]}" target="_blank" rel="noopener">Listen on YouTube</a>' if v['yt'] else f'<a class="btn line" href="{YT}" target="_blank" rel="noopener">Our YouTube channel</a>')+(f'<a class="btn line" href="{apple(v)}" target="_blank" rel="noopener">Listen on Apple Music</a><a class="btn line" href="{itunes(v)}" target="_blank" rel="noopener">Buy on iTunes</a>' if apple(v) else '')+'</p>'
        return lab+sp+links
    if m:
        vv=sorted(vs,key=lambda v:v['date']); vs=vv
        listen=''.join(players(v,i) for i,v in enumerate(vv))
        art=cover(s,D,640,lazy=False,sizes='(max-width:800px) 92vw, 520px')
        vid=next((v['yt'] for v in reversed(vv) if v['yt']),None)
    else:
        listen=f'<p>The full song is on its way to Spotify and YouTube. Until then, here is a first glimpse.</p><p class="cta"><a class="btn" href="https://www.youtube.com/shorts/{s["short"]}" target="_blank" rel="noopener">Watch the Short on YouTube</a><a class="btn line" href="{ARTIST}" target="_blank" rel="noopener">Follow on Spotify</a></p>'
        art=f'<div class="blank" aria-hidden="true"><span>{T}</span></div>'; vid=s['short']
    pl=sorted(((n,s['plays'][x]) for x,n in SERVICES.items() if s['plays'][x]),key=lambda x:-x[1])
    plays=f'<div class="plays"><p><strong>{s["total"]:,}</strong> plays and views in the past year</p><ul>'+''.join(f'<li>{n} <b>{c:,}</b></li>' for n,c in pl)+f'</ul><small>Estimates from our distributor, updated {SD(PLAYS["updated"])}</small></div>' if s in TOP else ''
    video='' if PREVIEW or not vid else f'<section class="wrap vid"><h2>{"Listen on YouTube" if m else "Watch the first glimpse"}</h2><div class="yt{"" if m else " tall"}"><iframe title="{T} by Musical Summaries on YouTube" src="https://www.youtube-nocookie.com/embed/{vid}" loading="lazy" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div></section>'
    sh=SHORTS.get(s['slug']) if m and not PREVIEW else None
    vu=(f'{D}img/short-{s["slug"]}.mp4' if sh=='site' else f'https://www.youtube.com/shorts/{sh}')
    if sh: video=video.replace('<section class="wrap vid">','<section class="wrap vid duo"><div>').replace('</section>',f'</div><div><h2>Watch the Short</h2><a class="yt tall short" href="{vu}" data-short="{sh}" data-title="{T}, a Short by Musical Summaries" target="_blank" rel="noopener" aria-label="Play the {T} Short"><img src="{D}img/short-{s["slug"]}.webp" width="540" height="960" alt="" loading="lazy" decoding="async"><i aria-hidden="true"></i></a></div></section>')
    g=genome.express(s,GENOME,first,clip)
    hs,hm=g.get('h_summary',f"{s['title']}: a short summary"),g.get('h_meaning',f"What {s['title']} means")
    blocks=[f"<h2>{E(hs)}</h2><p>{E(s['S'])}</p>",f"<h2>{E(hm)}</h2><p>{E(s['M'])}</p>"]; asked=f'<section class="wrap ask1"><div class="pane two"><h2>Good questions</h2><div>{qa([(q,E(a)) for q,a in s["Q"]])}</div></div></section>' if s['Q'] else ''
    kind,maker,when,made,role=KINDS[s['kind']]; facts=[x for x in ((kind,T),(maker,by),(when,E(ys))) if x[1]]+([('Song length',' and '.join(words(v['sec']) for v in vs)),('Song released',' and '.join(SD(v['date']) for v in vs))] if m else [('Song','Coming next')])+[('Shelves',', '.join(f'<a href="{url("shelf",x,k)}">{E(SN[x][1])}</a>' for x in s['shelves']))]
    body=f'''<article data-song="{s['slug']}" data-angle="{genome.angle(s,GENOME)}" style="--c:{s['color']}"><section class="songhero" data-cam="song"><div class="wrap"><div class="art">{art}</div><div class="txt"><p class="seat">{' · '.join(x for x in (KINDS[s['kind']][0],by,E(ys)) if x)}</p><h1>{T}</h1><p class="sub">{E(g['sub'])}</p>{plays}{listen}{upnext(s,k)}</div></div></section>
<div class="wrap cols pane" data-cam="book"><section class="story">{''.join(blocks if not g['meaning_first'] else blocks[::-1])}<h2>{'The background' if s['kind']=='topic' else 'Where the '+genome.NOUN[s['kind']]+' came from'}</h2><p>{E(s['O'])}</p></section><aside><dl>{''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a,b in facts)}</dl></aside></div>{asked}
<section class="behind" data-cam="staff"><div class="wrap"><h2>The story behind the song</h2><p>{E(s['B'])}</p></div></section>{video}
<section class="wrap" data-cam="side"><h2>If you liked {T}</h2><ul class="grid four">{''.join(tile(o,k) for o in related(s))}</ul></section></article>'''
    ld=[crumbs(('Home',SITE+'/'),('All songs',canon('songs')),(s['title'],canon('song',s['slug'])))]
    book={'@type':made,'name':s['title']}
    if role and s['author']: book[role]={'@type':'Person' if 'author' not in s['author'] else 'Organization','name':s['author']}
    if s['year'].isdigit() and made!='Thing': book['datePublished']=s['year']
    if m:
        for v in vs: ld.insert(0,{'@type':'MusicRecording','name':s['title'],'url':canon('song',s['slug']),'byArtist':{'@type':'MusicGroup','@id':SITE+'/#artist','name':'Musical Summaries','url':SITE+'/'},'duration':f"PT{v['sec']//60}M{v['sec']%60}S",'datePublished':v['date'],'image':f"{SITE}/img/{s['slug']}-640.webp",'sameAs':[SP+v['track']]+([WY+v['yt']] if v['yt'] else [])+([apple(v).replace('geo.music','music').replace('/album/','/us/album/')] if apple(v) else []),'isBasedOn':book,'description':first(s['B'])})
    else: ld.insert(0,dict(book,description=first(s['S'])))
    page('song',s['slug'],g['title'],g['desc'],body,ld,og=s['slug'],cls='song',hue=light(s['color']))
# ---------- about ----------
ab=f'''<section class="wrap head" data-cam="page"><h1>We can turn anything into a song</h1><p>Books came first. Movies, history, science, people and ideas are welcome too. If it can be summed up, it can be sung.</p></section>
<section class="wrap prose pane" data-cam="book"><h2>What a musical summary is</h2><p>It is the whole of something in one song. It can be a book, a movie, a moment in history, a life, a scientific idea or anything else worth understanding. Each song follows the real story or the real facts, so a listener who knows the subject will recognize it and a listener who does not will want to find out more.</p><p>Our first songs all come from books and other well-loved stories. With those we usually stop just before the ending. That part belongs to the author.</p>
<h2>How a song gets its sound</h2><p>The subject decides. We ask when and where it happens, who is telling it, and what the air feels like. A Greek tragedy gets a chorus of men and a bouzouki. A Victorian mystery gets a parlour piano and a raised eyebrow. A farm in Maine gets a fiddle. Then we choose the voice that would be telling the story, and we let it speak.</p>
<h2>How we make them</h2><p>Musical Summaries is a small project from British Columbia, Canada. The songs are created with the help of AI music tools and shaped by people who love a good story. Every song is new, written for its subject. We would rather tell you that than leave you wondering.</p>
<h2>Who is behind it</h2><p>Musical Summaries is made by Aviel Carlos in Victoria, British Columbia, who also built <a href="https://aventi.app/">Aventi, a guide to things to do in Victoria</a>, and keeps <a href="https://linktr.ee/Avielcarlos" rel="me">links to more music and projects</a> in one place. Writing about us? The <a href="{url('press','',depth('about'))}">press kit</a> has facts, pictures and links.</p>
<h2>Where to begin</h2><p>Start with <a href="{url('song','great-gatsby',depth('about'))}">The Great Gatsby</a>, our first song. In December, begin with <a href="{url('song','christmas-carol',depth('about'))}">A Christmas Carol</a>. If you are listening with children, try <a href="{url('song','charlottes-web',depth('about'))}">Charlotte\u2019s Web</a>. Teachers, librarians and book clubs are welcome to play any of them.</p>'''+('' if not GA4 else '<h2>What we count</h2><p>We use Google Analytics to count visits and taps, such as song previews, links, menus and downloads, so we know which songs people enjoy and what is hard to find. Outside Europe we also use Microsoft Clarity, which shows us where people tap and scroll by recording visits, with anything typed hidden. We show no ads. Outside Europe, Google Analytics keeps a cookie with a random number for up to two years, so we can tell a first visit from a return. Visitors in Europe are counted without cookies. We also count how long a preview plays and how many clues a daily game takes. Your game results stay in your own browser. The Spotify and YouTube players follow their own privacy rules.</p><p><button class="btn line" type="button" data-nocount hidden>Stop counting my visits</button></p><h2>Asking for a song about anything</h2><p>When you search, your words are also looked up in Open Library, a free book catalogue run by the Internet Archive, in Wikipedia and in Apple Podcasts, so we can show books, movies, podcasts, people, places, events and ideas we have not turned into songs yet. If you tap Request, we save only the title, the author or a few words on what it is, and the music style if you give one. We do not ask who you are.</p>')+'''</section>'''
page('about','','About Us: How We Turn Books and Anything Else Into Songs','What a musical summary is, how each subject gets its sound, how the songs are made, who makes them, and which one to hear first.',ab,[{'@type':'AboutPage','name':'About Musical Summaries','url':canon('about')},GROUP],dim=.8)
# ---------- teachers ----------
kt=depth('teach'); Dt='../'*kt
TS=['great-gatsby','animal-farm','nineteen-eighty-four','oedipus-rex','medea','pride-and-prejudice','christmas-carol','oliver-twist','gift-of-the-magi','my-antonia','kite-runner','cuckoos-nest','charlottes-web','lion-witch-wardrobe','the-hobbit','gullivers-travels']
tl=[next(s for s in live if s['slug']==x) for x in TS]
tb=f"""<section class="wrap head" data-cam="page"><h1>Songs for teaching literature</h1><p>Each of these songs follows one book on the reading list. Play it before a unit to set the scene, or after one to help the story stay.</p></section>
<section class="wrap prose pane" data-cam="book"><h2>Songs for literary analysis: three ways to use one in class</h2><p><strong>Before reading.</strong> Play the song once. Ask students to write down every person, place and object they hear, then guess what the book is about. Keep the guesses and check them at the end.</p><p><strong>During reading.</strong> Stop after a key chapter and ask which moment deserves a verse. What would the chorus say, and why does it need repeating?</p><p><strong>After reading.</strong> Ask what the song left out. Then ask who is singing, and how the story would change if another character took the microphone. It is a gentle way into narrator, tone and theme.</p><p>Every page has a short summary, the main ideas and the history of the book. Our songs usually stop before the ending, and they do not replace reading. Please listen first to check that a song suits your class, since some of these books deal with violence and grief.</p>
<h2>Songs with literary devices to listen for</h2><p><strong>Refrain.</strong> <a href="{url('song','animal-farm',kt)}">Animal Farm</a> repeats its refrain with small changes, the way the commandments change on the barn wall.</p><p><strong>Point of view.</strong> <a href="{url('song','cuckoos-nest',kt)}">One Flew Over the Cuckoo’s Nest</a> is sung by Chief Bromden, who tells the book. Ask what he sees that others miss, and how far to trust him.</p><p><strong>Chorus and dramatic irony.</strong> In <a href="{url('song','oedipus-rex',kt)}">Oedipus Rex</a> a group of men answers the king, as the chorus did on the Greek stage. The listener guesses the truth before he does.</p><p><strong>Satire.</strong> <a href="{url('song','gullivers-travels',kt)}">Gulliver’s Travels</a> is a sea song with a sneer. Ask who is being laughed at in each land.</p></section>
<section class="wrap"><h2>Songs for English class, by book</h2><ul class="stories pane">{''.join(f"""<li><a href="{url('song',s['slug'],kt)}">{cover(s,Dt,alt='')}</a><div><h2><a href="{url('song',s['slug'],kt)}">{E(s['title'])}</a></h2><p class="by">{E(s['author'])}, {mmss(s['main']['sec'])}</p><p>{E(s['M'])}</p>{play(s,' Preview','pill')}</div></li>""" for s in tl)}</ul></section>"""
page('teach','','Songs for Teaching Literature | Musical Summaries','Songs for teaching literature, matched to books on the reading list. For English class: activities, literary devices, summaries and themes.',tb,[{'@type':'CollectionPage','name':'Songs for teaching literature','url':canon('teach')},crumbs(('Home',SITE+'/'),('Songs for teaching literature',canon('teach')))],dim=.8)
# ---------- the daily game's own page ----------
if not PREVIEW: page('guess','','Guess the Story: A Free Daily Book Guessing Game','A new story to guess every day, from four clues and a blurred cover. Free, no sign-up. Then hear it as a song.',GAME.replace('<h2>Guess the story</h2>','<h1>Guess the story</h1>').replace('class="wrap guess"','class="wrap head guess"')+f'''<section class="wrap prose pane" data-cam="book"><h2>How it works</h2><p>Read the first clue and type a title or an author. Every wrong guess brings another clue and a sharper picture. You have four guesses. Each answer is one of our {len(GAMES)} stories, and you can hear the released ones as a song straight away.</p><p>The story changes at midnight where you are. There is nothing to sign up for. If you miss a day you lose nothing, and you can play earlier ones whenever you like.</p><p>A story that got away comes back the next day. Each time you get it, it stays away longer: 2 days, then 3, 5 and 8. After that it is yours.</p><p class="cta"><a class="btn line" href="{url('songs','',1)}">See every song</a></p></section>''',[crumbs(('Home',SITE+'/'),('Guess the story',canon('guess')))],hue='#6fe3e1',dim=.8)
# ---------- press kit ----------
# ---------- the 100 biggest music websites, as a tree of light (data/music_sites.txt) ----------
if not PREVIEW:
    BRANCH=[('listen','Listen','#57b9ff'),('words','Lyrics, chords and scores','#ffd257'),('discover','Discover','#8c8dff'),('read','Read','#d3a0ff'),('live','See it live','#ff9a4d'),('make','Make music','#3fe0a0'),('gear','Instruments and sound','#ff8a6a')]; BHUE={b[0]:b[2] for b in BRANCH}
    WEB=[l.strip().split('|') for l in open(HERE+'/data/music_sites.txt',encoding='utf8') if l.strip() and l[0]!='#']
    assert len(WEB)==100 and all(len(w)==4 and w[1].startswith('https://') and w[2] in BHUE for w in WEB) and len({w[1] for w in WEB})==100,'data/music_sites.txt: 100 lines of name|https address|branch|words, no address twice'
    TV=hashlib.md5(open(HERE+'/tree.js','rb').read()).hexdigest()[:8]; shutil.copy(HERE+'/tree.js',OUT); shutil.copy(HERE+'/music-og.jpg',OUT+'/og/music-websites.jpg')
    GO='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    mb=f'''<section class="grove" data-cam="sky"><div class="wrap"><div><h1>The 100 biggest music websites on Earth</h1><p class="lede">One tree, a hundred lights. Each light is a place to hear, sing, play or read about music. The brighter it glows, the more people go there.</p><div class="branches" role="group" aria-label="Choose a branch">{''.join(f'<button type="button" disabled data-branch="{k}" aria-pressed="false" style="--a:{c}">{n}</button>' for k,n,c in BRANCH)}</div><p class="cta"><button class="btn" type="button" data-lucky hidden>Surprise me</button><a class="btn line" href="#all">See all 100</a></p></div><div class="tree"><canvas aria-hidden="true"></canvas><a class="leaf" target="_blank" rel="noopener" hidden><b></b><strong></strong><small></small><em>Open the website</em></a></div></div></section>
<section class="wrap linkset" id="all" data-cam="sky"><h2>All 100, most visited first</h2><label class="filter"><span>Find a website</span><input id="sitefind" type="search" autocomplete="off" placeholder="Try karaoke, vinyl or Japan"></label><p class="links-count" role="status">100 websites</p><ol class="links">{''.join(f'<li><a href="{E(u)}" target="_blank" rel="noopener" data-cat="{c}" data-site="{E(n)}" style="--a:{BHUE[c]}"><b>{i}</b><span><strong>{E(n)}</strong><small>{E(w)}</small></span>{GO}</a></li>' for i,(n,u,c,w) in enumerate(WEB,1))}</ol></section>
<section class="wrap prose pane" data-cam="sky"><h2>How we ranked them</h2><p>By visits from the whole world, using the newest public estimates from <a href="https://www.semrush.com/website/top/global/music/" target="_blank" rel="noopener">Semrush</a> and <a href="https://www.similarweb.com/top-websites/arts-and-entertainment/music/" target="_blank" rel="noopener">Similarweb</a> on 1 January 2027, mostly for November 2026. Nobody outside these companies can count visits exactly, so neighbours on the list could easily swap places. Visits inside phone apps are not counted.</p><h2>What we left out</h2><p>Sites that share music without permission, adult and betting sites, general shops and news, pages for a single artist, and second addresses of the same service. Nobody paid to be here, and we are not connected to these websites.</p></section>
<section class="ours" data-cam="rest"><div class="wrap"><h2>And one small light of our own</h2><p class="lede">We turn great stories into songs. {len(live)} so far, and you can ask for the next one.</p><p class="cta"><a class="btn" href="{url('songs','',1)}">Hear the songs</a><button class="seek" type="button">Ask for a song</button></p></div></section><script src="../tree.js?v={TV}" defer></script>'''
    page('music','','Top 100 Music Websites in the World, Ranked (2027)','The 100 most visited music websites in the world in one beautiful page: streaming, lyrics, chords, sheet music, charts, news, tickets and tools to make songs.',mb,[{'@type':'CollectionPage','name':'The 100 biggest music websites on Earth','url':canon('music'),'mainEntity':{'@type':'ItemList','numberOfItems':100,'itemListElement':[{'@type':'ListItem','position':i,'name':w[0],'url':w[1]} for i,w in enumerate(WEB,1)]}},crumbs(('Home',SITE+'/'),('Top 100 music websites',canon('music')))],og='music-websites',dim=.55)
kp=depth('press'); Dp='../'*kp; PK=sorted(os.listdir(HERE+'/press')); PT=[s for s in rank if f"{s['slug']}-cover.jpg" in PK]
byservice=sorted(((n,sum(s['plays'][x] for s in live)) for x,n in SERVICES.items()),key=lambda x:-x[1])
size=lambda f:(lambda b:f'{b/1e6:.1f} MB' if b>=1e6 else f'{b/1e3:.0f} KB')(os.path.getsize(f'{HERE}/press/{f}'))
firstday=min(v['date'] for s in live for v in s['vers'])
SHORT=f'Musical Summaries sums up anything in an original song a few minutes long. It started with great books, from The Great Gatsby to A Christmas Carol, and it is open to movies, history, science, people and ideas. The project is made by Aviel Carlos in Victoria, British Columbia.'
LONG=f'Musical Summaries is a music project that sums up anything in an original song: a book, a movie, a moment in history, a life or an idea. It started with books. Each of those songs follows one story, with its real people, places and turning points, and usually stops just before the ending, because that part belongs to the author. The subject decides the sound: a Greek tragedy gets a chorus of men and a bouzouki, and a Victorian mystery gets a parlour piano. The first song, The Great Gatsby, came out on {SD(firstday)}. There are now {len(live)}, with {ALLPLAYS:,} plays and views across streaming and social platforms in the past year. The project is made by Aviel Carlos in Victoria, British Columbia, with the help of AI music tools.'
pb=f"""<section class="wrap head" data-cam="page"><h1>Press kit</h1><p>Facts, words, pictures and links for anyone writing about Musical Summaries or playing the songs. Use any of it.</p><p class="cta"><a class="btn" href="musical-summaries-press-kit.zip" download>Download everything ({size('musical-summaries-press-kit.zip')})</a></p></section>
<section class="wrap prose pane" data-cam="book"><h2>In short</h2><p>{E(SHORT)}</p><h2>The longer version</h2><p>{E(LONG)}</p></section>
<section class="wrap"><h2>The numbers</h2><div class="pstat"><p><strong>{ALLPLAYS:,}</strong> plays and views in the past year</p><p><strong>{len(live)}</strong> songs released since {SD(firstday)}</p></div><ul class="plain inline">{''.join(f'<li>{E(n)} <b>{c:,}</b></li>' for n,c in byservice if c>=1000)}</ul><p class="fine">Estimates from our distributor, DistroKid, updated {SD(PLAYS['updated'])}. Facebook and Instagram are counted to October 2026, and TikTok from 20 August 2026.</p></section>
<section class="wrap most"><h2>The three most played songs</h2><ol class="list pane">{''.join(row(s,kp,i+1) for i,s in enumerate(TOP))}</ol></section>
<section class="wrap"><h2>Listen and follow</h2><div class="plk pane"><div><h3>Listen</h3><ul class="plain">{plinks('listen')}</ul></div><div><h3>Follow</h3><ul class="plain">{plinks('follow')}</ul></div><div><h3>More</h3><ul class="plain">{plinks('more')}</ul></div></div><p>The songs are also on Amazon Music, Pandora, YouTube Music, TikTok and other services. Search for Musical Summaries.</p></section>
<section class="wrap"><h2>Pictures</h2><ul class="ppic"><li><a href="logo.png" download><img src="logo.png" width="320" height="320" loading="lazy" alt="Musical Summaries logo"><strong>Logo, PNG</strong><span>{size('logo.png')}</span></a></li><li><a href="logo.svg" download><img src="logo.svg" width="320" height="320" loading="lazy" alt="Logo, SVG" style="object-fit:contain;background:none"><strong>Logo, SVG</strong><span>Sharp at any size</span></a></li><li><a href="logo-dark.png" download><img src="logo-dark.png" width="320" height="320" loading="lazy" alt="Logo, dark" style="object-fit:contain;background:none"><strong>Logo, dark</strong><span>{size('logo-dark.png')}</span></a></li><li><a href="logo-with-name.png" download><img src="logo-with-name.png" width="320" height="320" loading="lazy" alt="Logo with name" style="object-fit:contain;background:#fff"><strong>Logo with name</strong><span>{size('logo-with-name.png')}</span></a></li><li><a href="logo-with-name-light.png" download><img src="logo-with-name-light.png" width="320" height="320" loading="lazy" alt="Logo with name, for dark backgrounds" style="object-fit:contain;background:#0c0812"><strong>Logo with name, for dark backgrounds</strong><span>{size('logo-with-name-light.png')}</span></a></li><li><a href="banner.jpg" download><img src="banner.jpg" width="320" height="320" loading="lazy" alt="Musical Summaries banner" style="object-fit:contain;background:#ffc629"><strong>Banner</strong><span>1200 x 630</span></a></li>{''.join(f"""<li><a href="{s['slug']}-cover.jpg" download>{cover(s,Dp,alt='Cover of '+s['title'])}<strong>{E(s['title'])}</strong><span>Cover, {size(s['slug']+'-cover.jpg')}</span></a></li>""" for s in PT)}</ul></section>
<section class="wrap prose pane" data-cam="book"><h2>Get in touch</h2><p>For interviews, playlists, classrooms and book clubs, email <a href="mailto:musicalsummaries@gmail.com">musicalsummaries@gmail.com</a>, or message us on <a href="https://www.instagram.com/musicalsummaries/" target="_blank" rel="noopener">Instagram</a> or <a href="https://www.facebook.com/musicalsummaries/" target="_blank" rel="noopener">Facebook</a>.</p><p class="fine">We are independent and are not affiliated with or endorsed by the authors, estates, publishers, studios or other rights holders.</p></section>"""
page('press','','Press Kit: Musical Summaries Facts, Logo and Links','Press kit for Musical Summaries: a short and long bio, play counts, logo and cover downloads, and links to every platform where you can hear the songs.',pb,[{'@type':'AboutPage','name':'Press kit','url':canon('press'),'about':{'@id':SITE+'/#artist'}},GROUP,crumbs(('Home',SITE+'/'),('Press kit',canon('press')))],cls='press',dim=.7)
os.makedirs(OUT+'/press',exist_ok=True)
for x in SHORTS:
    if SHORTS[x]=='site': shutil.copy(f'{HERE}/shorts/{x}.mp4',f'{OUT}/img/short-{x}.mp4')
    shutil.copy(f'{HERE}/shorts/{x}.webp',f'{OUT}/img/short-{x}.webp')
for f in PK: shutil.copy(f'{HERE}/press/{f}',OUT+'/press/')
# ---------- assets ----------
os.makedirs(OUT+'/fonts',exist_ok=True)
for f in ('marcellus.woff2','instrument-sans.woff2'): shutil.copy(f'{HERE}/fonts/{f}',OUT+'/fonts/')
for f in ('style.css','app.js','field.js','stars.js','still.jpg','icon.svg','apple-touch-icon.png','favicon.ico'): shutil.copy(f'{HERE}/{f}',OUT)
idx=[dict(t=s['title'],a=s['author'],u=url('song',s['slug'],0),s=s['slug'],f=s['shelves'],k=(s['S']).lower(),i=1 if s['main'] else 0,c=s['color']) for s in rank+soon]
# ---------- search by meaning, and books people can ask for (see README) ----------
SR=HERE+'/search'; done={re.sub('[^a-z0-9]','',re.sub('^(the|a|an) ','',s['title'].lower())) for s in songs}
wanted=[b for b in json.load(open(SR+'/books.json',encoding='utf8')) if re.sub('[^a-z0-9]','',re.sub('^(the|a|an) ','',b[0].lower())) not in done]
screen=[];kind=''
for l in open(SR+'/screen.txt',encoding='utf8').read().split('\n')[1:]:
    if l.startswith('# '): kind=l[2:]
    elif l: t,y,k=l.split('|'); assert kind and y.isdigit(),l; screen.append([t,kind,y,k])
bk=json.dumps(dict(books=wanted,screen=screen,songs=json.load(open(SR+'/song_phrases.json',encoding='utf8'))),ensure_ascii=False,separators=(',',':'))
os.makedirs(OUT+'/search',exist_ok=True); open(OUT+'/search/books.json','w',encoding='utf8').write(bk)
os.makedirs(OUT+'/scenes',exist_ok=True)
for f in os.listdir(HERE+'/scenes'):
    if f.endswith(('.mp4','.jpg')): shutil.copy(f'{HERE}/scenes/{f}',OUT+'/scenes/')   # films behind the music style step
for f in ('words.bin','words.json'): shutil.copy(f'{SR}/{f}',OUT+'/search/')
shutil.copy(HERE+'/search.js',OUT+'/search/')
SV=hashlib.md5(bk.encode()+b''.join(open(f,'rb').read() for f in (SR+'/words.bin',SR+'/words.json',HERE+'/search.js'))).hexdigest()[:8]
for d,s in zip(idx,rank+soon):   # what the player needs: track, YouTube id, and the song after it
    d['n']=NEXT[s['slug']]['slug']
    if s['main']: d.update(p=s['main']['track'],y=s['main']['yt'] or '')
shutil.copy(HERE+'/stay.js',OUT); open(OUT+'/game.json','w',encoding='utf8').write(GJ)
open(OUT+'/data.js','w',encoding='utf8').write('window.SONGS='+json.dumps(idx,ensure_ascii=False)+f";window.SV='{SV}';")
if not PREVIEW:
    U=[('home',''),('songs',''),('about',''),('teach',''),('guess',''),('music',''),('press','')]+[('shelf',x[0]) for x in SHELVES]+[('song',s['slug']) for s in songs]
    today=os.environ.get('BUILD_DATE',datetime.date.today().isoformat())
    open(OUT+'/sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f'\n<url><loc>{canon(*u)}</loc><lastmod>{today}</lastmod></url>' for u in U)+'\n</urlset>\n')
    # ---------- short addresses for captions: /gatsby, and /ig /tiktok /yt /fb for profiles (see README) ----------
    APPS={'ig':'instagram','tiktok':'tiktok','yt':'youtube','fb':'facebook'}; SHORT=json.load(open(HERE+'/data/short_links.json'))
    miss={s['slug'] for s in songs}-set(SHORT.values()); assert not miss,f'add a short address for {miss} in data/short_links.json'
    def hop(name,to,title,img,camp,app=''):
        f=f'{OUT}/{name}/index.html'  # may replace an earlier short address, never a real page
        assert not os.path.exists(f'{OUT}/{name}') or (os.path.exists(f) and 'utm_campaign=' in open(f,encoding='utf8').read()),f'/{name} is already a page'
        os.makedirs(f'{OUT}/{name}',exist_ok=True); full=SITE+to
        open(f'{OUT}/{name}/index.html','w',encoding='utf8').write(f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>{E(title)}</title><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex,follow"><link rel="canonical" href="{full}"><meta property="og:url" content="{full}"><meta property="og:title" content="{E(title)}"><meta property="og:image" content="{SITE}/og/{img}.jpg"><meta name="twitter:card" content="summary_large_image">
<script>(function(){{var a={json.dumps(APPS)},k='{app}';if(!k){{var q=location.search.slice(1).split(/[&=]/)[0].toLowerCase();if(a[q])k=q}}location.replace('{to}?utm_source='+(k?a[k]:'shortlink')+'&utm_medium='+(k?'social':'typed')+'&utm_campaign={camp}')}})()</script><noscript><meta http-equiv="refresh" content="0;url={to}"></noscript></head><body><p><a href="{to}">{E(title)}</a></p></body></html>''')
    for n,sl in SHORT.items():
        s=next(x for x in songs if x['slug']==sl); hop(n,f'/songs/{sl}/',s['title']+(' by '+s['author'] if s['author'] else '')+', as a song',sl if os.path.exists(f'{OUT}/og/{sl}.jpg') else 'home',sl)
    for n in APPS: hop(n,'/','Musical Summaries: Songs Based on Books and Beyond','home','profile',n)
    open(OUT+'/robots.txt','w').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
    open(OUT+'/404.html','w').write(f'<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Page not found | Musical Summaries</title><style>@font-face{{font-family:Marcellus;src:url(/fonts/marcellus.woff2)}}</style><body style="margin:0;min-height:76vh;background:#0c0812 url(/still.jpg) center/cover;color:#f6f1ea;font:18px/1.5 system-ui;padding:12vh 24px"><h1 style="font:400 48px/1.05 Marcellus,Georgia,serif;margin:0 0 20px">That page is missing from the shelf</h1><p><a style="color:inherit" href="{SITE}/songs/">See all the songs</a></p>')
    open(OUT+'/.nojekyll','w').write('')
print(len(live),'live',len(soon),'soon ->',OUT)
