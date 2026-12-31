"""Build the press kit zip: every file in src/press plus a fact sheet with the current numbers."""
import json,os,zipfile,datetime
H=os.path.dirname(os.path.abspath(__file__)); P=H+'/press'; Z=P+'/musical-summaries-press-kit.zip'
load=lambda f:json.load(open(f'{H}/data/{f}.json')); a,b,pr=load('plays'),load('plays_other'),load('profiles')
tot=sum(v for d in (a,b) for s in d['songs'].values() for v in s.values()); day=datetime.date.fromisoformat(a['updated']).strftime('%-d %B %Y')
txt=f"""MUSICAL SUMMARIES: FACT SHEET

Musical Summaries sums up anything in an original song a few minutes long. It
started with great books, from The Great Gatsby to A Christmas Carol, and it is
open to movies, history, science, people and ideas.

Made by: Aviel Carlos, Victoria, British Columbia, Canada
How: original songs, written for each subject and created with the help of AI music tools
First release: The Great Gatsby, 23 December 2025
Plays and views in the past year: {tot:,}
  (estimates from DistroKid, updated {day})
Website: https://musicalsummaries.com

LINKS
"""+'\n'.join(f'{n}: {u}' for g in ('listen','follow') for n,u in pr[g])+"""

Musical Summaries is independent and is not affiliated with or endorsed by the
authors, estates, publishers, studios or other rights holders.
"""
with zipfile.ZipFile(Z,'w',zipfile.ZIP_DEFLATED) as z:
    def add(n,data): i=zipfile.ZipInfo('musical-summaries-press-kit/'+n,(2026,1,1,0,0,0)); i.compress_type=zipfile.ZIP_DEFLATED; z.writestr(i,data)
    add('fact-sheet.txt',txt)
    for f in sorted(os.listdir(P)):
        if not f.endswith('.zip'): add(f,open(f'{P}/{f}','rb').read())
print(txt,os.path.getsize(Z))
