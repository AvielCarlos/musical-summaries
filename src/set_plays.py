"""Update the play counts from DistroKid Stats (last 365 days).
Usage: python3 src/set_plays.py rows.txt YYYY-MM-DD
Each row: song name|combined|Spotify|Apple Music|YouTube|TikTok, as shown on distrokid.com/stats for that track.
Refuses rows that do not add up or do not match exactly one Spotify release."""
import sys,json,os,re,datetime
H=os.path.dirname(os.path.abspath(__file__)); rows,day=sys.argv[1:3]; datetime.date.fromisoformat(day)
n=lambda t:re.sub(r'[^a-z0-9]','',t.lower())
meta=json.load(open(H+'/data/spotify.json')); out={}; bad=[]
for l in open(rows,encoding='utf8'):
    if not l.strip(): continue
    name,*v=l.strip().rsplit('|',5); v=[int(x) for x in v]
    if v[0]!=sum(v[1:]): bad.append(name+': does not add up'); continue
    m=[d['track'] for d in meta if n(d['name'])==n(name)] or [d['track'] for d in meta if n(d['name']).startswith(n(name)) and len(n(name))>12]
    if len(m)!=1: bad.append(f'{name}: {len(m)} matches'); continue
    out[m[0]]=dict(zip(('spotify','apple','youtube','tiktok'),v[1:]))
if bad: sys.exit('Nothing saved.\n'+'\n'.join(bad))
json.dump(dict(updated=day,songs=out),open(H+'/data/plays.json','w'),indent=0,sort_keys=True); print(len(out),'songs,',sum(sum(x.values()) for x in out.values()),'plays; missing:',[d['name'] for d in meta if d['track'] not in out])
