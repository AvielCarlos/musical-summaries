"""Search targets: the phrase each song page aims for, chosen by searches per month against how strong Google's first page is.
targets.json holds one row per song: phrase, kind, name (what people call the book), vol (Google Ads range, US and Canada) and comp (0-100).
A page that is in a wording test ignores its target until the test ends. See GENOME.md."""
KINDS={ # kind: (title endings, longest first; which part opens the page; heading over the summary; heading over the meaning)
 'explained':(['Explained: Meaning, Summary and Song','Explained: Summary and Song','Explained in a Song'],True,'{n}: a short summary','{n} explained: what it means'),
 'meaning':(['Meaning, Short Summary and Song','Meaning, Summary and Song','Meaning and Song'],True,'{n}: a short summary','The meaning of {n}'),
 'themes':(['Themes, Meaning, Summary and Song','Themes, Meaning and Song','Themes and Song'],True,'{n}: a short summary','{n}: themes and meaning'),
 'story':(['Story: Short Summary, Meaning and Song','Story, Summary, Meaning and Song','Story, Summary and Song','Story and Song'],False,'The story of {n}, in short','What {n} means'),
 'plot':(['Plot, Summary, Meaning and Song','Plot, Meaning and Song','Plot and Song'],False,'{n}: the plot in short','What {n} means'),
 'summary':(['Summary, Meaning and Song','Summary and Song'],False,'{n}: a summary','What {n} means'),
 'short summary':(['Short Summary, Meaning and Song','Short Summary and Song'],False,'{n}: a short summary','What {n} means'),
 'story summary':(['Story Summary, Meaning and Song','Story Summary and Song'],False,'{n}: a story summary','What {n} means'),
 'book summary':(['Book Summary, Meaning and Song','Book Summary and Song'],False,'{n}: a book summary','What {n} means'),
 'song':(['Song, Short Summary and Meaning','Song and Summary'],False,'{n}: a short summary','What {n} means'),
 'about':(['Short Summary, Meaning and Song','Summary and Song'],False,'What is {n} about?','What {n} means'),
}
def title(t,limit):
    n=f"What Is {t['name']} About?" if t['kind']=='about' else t['name']
    ends=KINDS[t['kind']][0]
    return next((x for e in ends if len(x:=f'{n} {e}')<=limit),f'{n} {ends[-1]}')
