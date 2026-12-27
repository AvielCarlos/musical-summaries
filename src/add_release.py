#!/usr/bin/env python3
"""Moves a "coming next" song to released. Run it on or after release day.
  python3 src/add_release.py <slug> <spotify track id> [youtube video id]
Fetches length, date, cover and colour from Spotify and the matching song on Apple Music, checks they agree,
and writes the data files. Then: build, test, commit. Without a YouTube id the page links to the channel;
run it again with the id once YouTube has the song."""
import json,re,sys,os,subprocess,html,unicodedata,datetime
H=os.path.dirname(os.path.abspath(__file__)); UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
def get(u,raw=False):
    r=subprocess.run(['curl','-sfL','-m','60','-A',UA,u],capture_output=True)
    if r.returncode: sys.exit(f'could not fetch {u}')
    return r.stdout if raw else r.stdout.decode('utf8','ignore')
norm=lambda s:re.sub('[^a-z0-9]','',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower())
def data(n,new=None):
    p=f'{H}/data/{n}.json'
    if new is None: return json.load(open(p)) if os.path.exists(p) else {}
    json.dump(new,open(p,'w'),indent=1,ensure_ascii=False)
def main(slug,track,yt=None):
    src=''.join(open(f'{H}/{f}',encoding='utf8').read()+'\n' for f in('songs1.txt','songs2.txt','songs3.txt'))
    m=re.search(rf'^@{re.escape(slug)}\|(.*)$',src,re.M) or sys.exit(f'no page called {slug}')
    title,key=m[1].split('|')[0],m[1].split('|')[4]
    e=json.loads(re.search(r'__NEXT_DATA__"[^>]*>(.*?)</script>',get(f'https://open.spotify.com/embed/track/{track}'),re.S)[1])['props']['pageProps']['state']['data']['entity']
    if not any(a['name']=='Musical Summaries' for a in e['artists']): sys.exit('that track is not by Musical Summaries')
    if norm(title).removeprefix('a')[:10] not in norm(e['name']): sys.exit(f"title mismatch: {title} / {e['name']}")
    date=e['releaseDate']['isoString'][:10]
    if date>datetime.date.today().isoformat() or not e['isPlayable']: sys.exit(f'not out yet: {date}')
    album=track   # only names the cover file; the public page does not show the album id
    c=e['visualIdentity']['backgroundBase']; img=max(e['visualIdentity']['image'],key=lambda i:i.get('maxHeight',0))['url']
    row=dict(track=track,ms=e['duration'],color='#%02x%02x%02x'%(c['red'],c['green'],c['blue']),img=img,date=date,album=album,name=e['name'])
    ap=[r for r in json.loads(get('https://itunes.apple.com/lookup?id=1863788383&entity=song&limit=200&country=ca'))['results'] if r.get('wrapperType')=='track' and r.get('isStreamable')
        and abs(r['trackTimeMillis']-e['duration'])<=1600 and norm(title).removeprefix('a')[:10] in norm(r['trackName'])]
    if yt:
        o=json.loads(get(f'https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v={yt}'))
        if not o['author_name'].startswith('Musical Summaries'): sys.exit('that video is not on Musical Summaries')
        if norm(title).removeprefix('a')[:10] not in norm(o['title']): sys.exit(f"video title mismatch: {o['title']}")
        data('youtube',[y for y in data('youtube') if y[2]!=yt]+[['',e['name'],yt,round(e['duration']/1000),0]])
    open(f'{H}/covers/{album}.jpg','wb').write(get(img,True))
    data('spotify',[x for x in data('spotify') if x['track']!=track]+[row])
    if len(ap)==1: data('apple',{**data('apple'),track:{'album':ap[0]['collectionId'],'song':ap[0]['trackId']}})
    data('releases',{**data('releases'),key:[e['name']+'$']})
    print(json.dumps(dict(slug=slug,name=e['name'],date=date,apple=len(ap)==1,youtube=bool(yt),cover=album+'.jpg'),ensure_ascii=False))
if __name__=='__main__': main(*sys.argv[1:])
