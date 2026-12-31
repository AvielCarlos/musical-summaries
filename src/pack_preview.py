
import re,glob,os,base64,json,io
from PIL import Image
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','preview'); b=lambda f:base64.b64encode(open(f,'rb').read()).decode()
css=open(P+'/style.css').read()
for f in('marcellus','instrument-sans'): css=css.replace(f'url(fonts/{f}.woff2)',f'url(data:font/woff2;base64,{b(P+"/fonts/"+f+".woff2")})')
css=css.replace('url(still.jpg)',f'url(data:image/jpeg;base64,{b(P+"/still.jpg")})')
img={}
for f in glob.glob(P+'/img/*-640.webp'):
    o=io.BytesIO(); Image.open(f).resize((480,480),Image.LANCZOS).save(o,'WEBP',quality=76); img[os.path.basename(f)[:-9]]='data:image/webp;base64,'+base64.b64encode(o.getvalue()).decode()
pages={}
for f in glob.glob(P+'/*.html'):
    h=open(f).read(); m=re.search(r'<main id="main">(.*)</main>',h,re.S)[1]
    m=re.sub(r'src="img/([\w-]+)-(?:320|640)\.webp" srcset="[^"]*" sizes="[^"]*"',r'data-i="\1"',m)
    bd=re.search(r'<body class="([^"]*)"([^>]*)>',h); at=dict(re.findall(r'(data-hue|data-dim)="([^"]*)"',bd[2]))
    pages[os.path.basename(f)[:-5]]=[m,re.search('<title>(.*?)</title>',h)[1],bd[1],at.get('data-hue',''),at.get('data-dim','1')]
h=open(P+'/index.html').read()
h=re.sub(r'<link rel="(?:icon|preload|stylesheet)"[^>]*>','',h).replace('</head>','<style>'+css+'</style></head>',1)
h=re.sub(r'<script type="application/ld\+json">.*?</script>','',h,flags=re.S)
h=re.sub(r'<main id="main">.*</main>','<main id="main"></main>',h,flags=re.S)
js=lambda x:json.dumps(x,ensure_ascii=False).replace('</','<\\/')
route="""{const M=document.getElementById('main'),name=()=>{const n=location.hash.slice(1);return PAGES[n]?n:'index'};
const go=()=>{const n=name();M.innerHTML=PAGES[n][0];M.querySelectorAll('[data-i]').forEach(i=>i.src=IMG[i.dataset.i]);const d=document.createElement('textarea');d.innerHTML=PAGES[n][1];document.title=d.value;const b=document.body;b.className=PAGES[n][2];b.dataset.dim=PAGES[n][4];if(PAGES[n][3]){b.dataset.hue=PAGES[n][3];b.style.setProperty('--a',PAGES[n][3])}else{delete b.dataset.hue;b.style.removeProperty('--a')}window.pageInit?.();scrollTo({top:0,behavior:'instant'});dispatchEvent(new Event('pagechange'))};
addEventListener('hashchange',()=>{if(location.hash!=='#main'&&(PAGES[location.hash.slice(1)]||!location.hash))go()});
document.addEventListener('click',e=>{const a=e.target.closest('a');const m=a&&/^([\\w-]+)\\.html$/.exec(a.getAttribute('href')||'');if(m&&!e.defaultPrevented){e.preventDefault();document.querySelector('dialog.search').close();location.hash===('#'+m[1])?go():location.hash=m[1]}});go()}"""
h=re.sub(r'<script src="data\.js[^"]*".*?</body>',lambda _:'<script>window.IMG='+js(img)+';window.PAGES='+js(pages)+';</script><script>'+open(P+'/data.js').read().replace('</','<\\/')+'</script><script>'+route+'</script><script>'+open(P+'/app.js').read()+'</script><script>'+open(P+'/field.js').read()+'</script></body>',h,flags=re.S)
open(P+'/../preview.html','w').write(h); print(len(h)//1024,'KB',len(pages))
