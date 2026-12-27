#!/usr/bin/env python3
"""Finds the YouTube id of a released song: python3 src/find_youtube.py "To Kill a Mockingbird" """
import json,re,subprocess,sys
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
def curl(*a): return subprocess.run(['curl','-sL','-m','40','-A',UA,*a],capture_output=True).stdout.decode('utf8','ignore')
def walk(o,k,out):
    if isinstance(o,dict):
        if k in o: out.append(o[k])
        for v in o.values(): walk(v,k,out)
    elif isinstance(o,list):
        for v in o: walk(v,k,out)
    return out
key=re.search(r'"INNERTUBE_API_KEY":"([^"]+)"',curl('https://www.youtube.com/@musicalsummaries'))[1]
seen={}
for q in (f'{sys.argv[1]} Musical Summaries',f'Musical Summaries {sys.argv[1]} single',f'{sys.argv[1]} Musical Summaries song summary'):
    b={'context':{'client':{'clientName':'WEB_REMIX','clientVersion':'1.20251201.01.00','hl':'en','gl':'CA'}},'query':q}
    d=json.loads(curl('-H','Content-Type: application/json','-H','Origin: https://music.youtube.com',f'https://music.youtube.com/youtubei/v1/search?key={key}','-d',json.dumps(b)) or '{}')
    for k in('musicResponsiveListItemRenderer','musicCardShelfRenderer'):
        for x in walk(d,k,[]):
            j=json.dumps(x); t=''.join(r['text']+' ' for rs in walk(x,'runs',[]) for r in rs if 'text' in r); v=re.search(r'"videoId": "([\w-]{11})"',j)
            if v and 'Musical Summaries' in t and 'Song' in t: seen[v[1]]=t[:90]
for v,t in seen.items(): print(v,t)
if not seen: print('nothing yet')
