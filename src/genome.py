"""SEO genome: writes each song page's title, description and opening in the angle it is testing.
A released song belongs to one group; genome.json says which. Songs without a group use the control wording."""
import json,re

MAX_TITLE=62; MAX_DESC=158
def load(path):
    with open(path,encoding='utf8') as f: return json.load(f)
def _by(s): return '' if s['author'].lower()=='many authors' else f" by {s['author']}"
def _fit(options,n): return next((o for o in options if len(o)<=n),options[-1])
def _fill(text,tail,clip):
    """As many whole sentences as fit, then the tail. Cuts a sentence only when even the first is too long."""
    room=MAX_DESC-len(tail); out=''
    for p in re.findall(r'.+?[.?!](?= |$)',text):
        if len(out)+len(p)>room: break
        out+=p
    return (out if len(out)>=60 else clip(text,room))+tail
def _name(s): return s['title'] if len(s['title'])<=26 else 'it'
def minutes(s): return max(1,round(s['main']['sec']/60))
def _long(n,w): return f"{'an' if n in (8,11,18) else 'a'} {n}-{w}"

def control(s,first,clip):
    T,by,live=s['title'],_by(s),bool(s['main'])
    return dict(title=_fit([f'{T}{by}: Song Summary and Meaning',f'{T}: Song Summary and Meaning',f'{T}: Song Summary'],MAX_TITLE),
        desc=clip(f"{T}{by} as a song. {'Listen, then read' if live else 'Read'} a short summary, what the book means, and the story behind the song.{' On Spotify and YouTube.' if live else ''}",160),
        sub=f"{'A song' if live else 'A song on its way'} by Musical Summaries, based on the book{by}",meaning_first=False)
def meaning(s,first,clip):
    T,by=s['title'],_by(s); tail=f' Hear {_name(s)} as a song.'
    return dict(title=_fit([f'{T}{by}: Meaning, Explained in a Song',f'{T}: Meaning, Explained in a Song',f'{T}: Meaning and Song'],MAX_TITLE),
        desc=_fill(s['M'],tail,clip),
        sub=f'What the book means, in a song by Musical Summaries. Based on the book{by}',meaning_first=True)
def story(s,first,clip):
    T,by,n=s['title'],_by(s),minutes(s); tail=f" Hear {_name(s)} in {_long(n,'minute')} song."
    return dict(title=_fit([f'{T}{by}: Summary in {_long(n,"Minute")} Song',f'{T}: Summary in {_long(n,"Minute")} Song',f'{T}: Summary and Song'],MAX_TITLE),
        desc=_fill(s['S'],tail,clip),
        sub=f'The story in {_long(n,"minute")} song by Musical Summaries. Based on the book{by}',meaning_first=False)
ANGLES={'control':control,'meaning':meaning,'story':story}

def angle(s,g):
    if not s['main']: return 'control'          # songs not released yet are never tested
    return next((a for a,slugs in g['groups'].items() if s['slug'] in slugs),g['default'])
def express(s,g,first,clip): return ANGLES[angle(s,g)](s,first,clip)
