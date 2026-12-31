"""SEO genome: writes each song page's title, description and opening in the angle it is testing.
A released song belongs to one group; genome.json says which. Songs without a group use the control wording."""
import json,re
import targets

MAX_TITLE=62; MAX_DESC=158
def load(path):
    with open(path,encoding='utf8') as f: return json.load(f)
NOUN={'book':'book','movie':'movie','show':'show','game':'game','topic':''}   # what a song is based on: the K: line in the songs files
def _by(s): return '' if s['author'].lower() in ('','many authors') else f" by {s['author']}"
def _fit(options,n): return next((o for o in options if len(o)<=n),options[-1])
def _fill(text,tail,clip):
    """As many whole sentences as fit, then the tail. Cuts a sentence only when even the first is too long."""
    room=MAX_DESC-len(tail); out=''
    for p in re.findall(r'.+?[.?!](?= |$)',text):
        if len(out)+len(p)>room: break
        out+=p
    return (out if len(out)>=60 else clip(text,room))+tail
def _name(s): return s['title'] if len(s['title'])<=26 else 'it'
def _based(s): return f"based on the {NOUN[s['kind']]}{_by(s)}" if NOUN[s['kind']] else f"about {s['title']}"
def minutes(s): return max(1,round(s['main']['sec']/60))
def _long(n,w): return f"{'an' if n in (8,11,18) else 'a'} {n}-{w}"

def control(s,first,clip):
    T,by,live=s['title'],_by(s),bool(s['main'])
    return dict(title=_fit([f'{T}{by}: Song Summary and Meaning',f'{T}: Song Summary and Meaning',f'{T}: Song Summary'],MAX_TITLE),
        desc=clip(f"{T}{by} as a song. {'Listen, then read' if live else 'Read'} a short summary, what {'the '+NOUN[s['kind']] if NOUN[s['kind']] else 'it'} means, and the story behind the song.{' On Spotify and YouTube.' if live else ''}",160),
        sub=f"{'A song' if live else 'A song on its way'} by Musical Summaries, {_based(s)}",meaning_first=False)
def meaning(s,first,clip):
    T,by=s['title'],_by(s); tail=f' Hear {_name(s)} as a song.'
    return dict(title=_fit([f'{T}{by}: Meaning, Explained in a Song',f'{T}: Meaning, Explained in a Song',f'{T}: Meaning and Song'],MAX_TITLE),
        desc=_fill(s['M'],tail,clip),
        sub=f"What {'the '+NOUN[s['kind']] if NOUN[s['kind']] else 'it'} means, in a song by Musical Summaries, {_based(s)}",meaning_first=True)
def story(s,first,clip):
    T,by,n=s['title'],_by(s),minutes(s); tail=f" Hear {_name(s)} in {_long(n,'minute')} song."
    return dict(title=_fit([f'{T}{by}: Summary in {_long(n,"Minute")} Song',f'{T}: Summary in {_long(n,"Minute")} Song',f'{T}: Summary and Song'],MAX_TITLE),
        desc=_fill(s['S'],tail,clip),
        sub=f'The story in {_long(n,"minute")} song by Musical Summaries, {_based(s)}',meaning_first=False)
def target(s,first,clip):
    t=s['target']; n,by=t['name'],_by(s); tail=f" Hear {n if len(n)<=26 else 'it'} as a song." if s['main'] else ' The song is on its way.'; _,lead,hs,hm=targets.KINDS[t['kind']]
    return dict(title=targets.title(t,MAX_TITLE),desc=_fill(s['M'] if lead else s['S'],tail,clip),
        sub=f"{'A song' if s['main'] else 'A song on its way'} by Musical Summaries, {_based(s)}",meaning_first=lead,
        h_summary=hs.format(n=n),h_meaning=hm.format(n=n))
ANGLES={'control':control,'meaning':meaning,'story':story,'target':target}

def angle(s,g):
    tested=next((a for a,slugs in g['groups'].items() if s['slug'] in slugs),None) if s['main'] else None   # songs not released yet are never tested
    return tested or ('target' if s.get('target') else g['default'])
def express(s,g,first,clip): return ANGLES[angle(s,g)](s,first,clip)
