#!/usr/bin/env python3
"""Judges the running round. Changes nothing; it only prints a verdict.
  python3 src/genome_score.py rows.json [--today YYYY-MM-DD]
rows.json = Search Console rows for the round only: [{"page": "https://.../songs/x/", "clicks": 1, "impressions": 20, "position": 7.5}, ...]
"""
import json,sys,os,random,datetime
HERE=os.path.dirname(os.path.abspath(__file__))
def slug(u):
    p=u.split('?')[0].split('#')[0].rstrip('/').split('/'); return p[-1] if len(p)>1 and p[-2]=='songs' else None
def totals(rows,groups):
    by={}
    for r in rows:
        k=slug(r['page'])
        if k: c,i,w=by.get(k,(0,0,0)); by[k]=(c+r['clicks'],i+r['impressions'],w+r['position']*r['impressions'])
    return {a:[by.get(s,(0,0,0)) for s in ss] for a,ss in groups.items()}
def rate(pages): i=sum(p[1] for p in pages); return sum(p[0] for p in pages)/i if i else 0
def chance(a,b,n=5000,seed=7):
    """How often shuffling whole pages between the two groups gives a click rate gap this big."""
    rnd=random.Random(seed); gap=abs(rate(a)-rate(b)); pool=a+b; hit=0
    for _ in range(n):
        rnd.shuffle(pool); hit+=abs(rate(pool[:len(a)])-rate(pool[len(a):]))>=gap-1e-12
    return (hit+1)/(n+1)
def judge(rows,g,today):
    R=g['rules']; T=totals(rows,g['groups']); base=g['default']
    days=(today-datetime.date.fromisoformat(g['started'])).days if g.get('started') else 0
    table={a:dict(pages=len(p),clicks=sum(x[0] for x in p),impressions=sum(x[1] for x in p),click_rate=round(rate(p)*100,2),
        position=round(sum(x[2] for x in p)/max(1,sum(x[1] for x in p)),1)) for a,p in T.items()}
    out=dict(round=g['round'],days=days,groups=table)
    if not g.get('started'): return dict(out,verdict='NOT_STARTED')
    if days<R['min_days']: return dict(out,verdict='WAIT',why=f"day {days} of {R['min_days']}")
    thin=[a for a,t in table.items() if t['impressions']<R['min_impressions_per_group']]
    if thin or sum(t['clicks'] for t in table.values())<R['min_clicks_total']:
        return dict(out,verdict='WAIT' if days<R['max_days'] else 'NO_WINNER',why='too few searches to tell the groups apart')
    best=max((a for a in T if a!=base),key=lambda a:rate(T[a])); b=rate(T[base]); lift=rate(T[best])/b-1 if b else float('inf')
    p=chance(list(T[best]),list(T[base])); out.update(best=best,lift=None if b==0 else round(lift,2),chance=round(p,3))
    if lift>=R['min_lift'] and p<=R['max_chance']: return dict(out,verdict='WINNER')
    return dict(out,verdict='WAIT' if days<R['max_days'] else 'NO_WINNER',why='the gap could still be luck')
if __name__=='__main__':
    a=sys.argv[1:]; today=datetime.date.fromisoformat(a[a.index('--today')+1]) if '--today' in a else datetime.date.today()
    print(json.dumps(judge(json.load(open(a[0])),json.load(open(HERE+'/genome.json')),today),indent=1))
