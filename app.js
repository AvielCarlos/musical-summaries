{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const base=document.body.dataset.base, songs=window.SONGS||[];
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u2019']/g,'');
const index=songs.map(s=>({...s,h:plain(s.t+' '+s.a),d:plain(s.k)}));
const find=q=>{const w=plain(q).split(/\s+/).filter(Boolean);if(!w.length)return[];
  return index.map(s=>({s,r:w.every(x=>s.h.includes(x))?2:w.every(x=>s.h.includes(x)||new RegExp('\\b'+x.replace(/\W/g,'')).test(s.d))?1:0})).filter(x=>x.r).sort((a,b)=>b.r-a.r).map(x=>x.s)};
/* counts every tap by name; does nothing until Analytics is switched on. Names are listed in src/README.md */
const send=(name,d={})=>{const art=$('article[data-song]');
  window.gtag?.('event',name,{song:art?.dataset.song||'none',angle:art?.dataset.angle||'none',place:'page',...d});window.clarity?.('event',name)};
const SITES=[[/(^|\.)spotify\.com$/,'spotify'],[/(^|\.)youtube\.com$|^youtu\.be$/,'youtube'],[/^(geo\.)?itunes\.apple\.com$/,'itunes'],[/music\.apple\.com$/,'apple'],[/(^|\.)tiktok\.com$/,'tiktok'],[/(^|\.)instagram\.com$/,'instagram'],[/(^|\.)facebook\.com$/,'facebook'],[/^linktr\.ee$/,'linktree'],[/(^|\.)deezer\.com$/,'deezer'],[/(^|\.)tidal\.com$/,'tidal'],[/(^|\.)musicbrainz\.org$/,'musicbrainz'],[/(^|\.)aventi\.app$/,'aventi']];
document.addEventListener('click',e=>{const x=e.target.closest('a,button');if(!x)return;
  const place=x.closest('.dock')?'player':x.closest('dialog')?'search':x.closest('header')?'top':x.closest('footer')?'footer':x.closest('.shelf')?'bookshelf':'page';
  const art=$('article[data-song]'),dk=place==='player'&&$('.dock p')?.textContent,song=x.dataset.slug||dk||art?.dataset.song||'none',d={place,song};
  if(x.matches('.req'))return;if(x.tagName==='BUTTON'){const n=x.matches('.find,.seek')?'search_open':x.closest('.chips')?'filter_tap':x.closest('.dock')?'player_close':x.closest('dialog')?'search_close':'button_tap';send(n,d);return}
  if(x.dataset.track&&!e.metaKey&&!e.ctrlKey){send('song_preview',d);return}
  if(x.protocol==='mailto:'){send('email_tap',d);return}
  if(x.hasAttribute('download')||/\.zip$/.test(x.pathname)){send('press_download',{...d,file:x.pathname.split('/').pop()});return}
  if(x.dataset.short){send('short_play',d);return}
  if(x.host!==location.host){send((SITES.find(v=>v[0].test(x.hostname))?.[1]||'other_site')+'_tap',d);return}
  if(x.matches('.spine')&&!x.parentElement.classList.contains('on')){send('book_pulled',d);return}
  const to=(x.pathname.match(/\/(songs|shelves|press|about)\/([^/]*)/)||[]);
  send(place==='search'?'search_pick':to[1]==='songs'&&to[2]?'song_open':to[1]==='shelves'?'shelf_open':to[1]==='press'?'press_open':'menu_tap',to[1]==='songs'&&to[2]?{...d,song:to[2]}:d)},true);
/* a Short loads only when tapped; without scripts the link opens YouTube */
document.addEventListener('click',e=>{const a=e.target.closest('a[data-short]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();
  const w=document.createElement('div');w.className='yt tall short';
  if(a.dataset.short==='site'){const v=document.createElement('video');v.src=a.href;v.controls=v.autoplay=v.playsInline=true;v.poster=a.querySelector('img').src;v.setAttribute('aria-label',a.dataset.title);w.append(v);a.replaceWith(w);v.focus();return}
  const i=document.createElement('iframe');i.title=a.dataset.title;i.allow='autoplay; encrypted-media; gyroscope; picture-in-picture';i.allowFullscreen=true;
  i.src='https://www.youtube-nocookie.com/embed/'+a.dataset.short+'?autoplay=1&playsinline=1&rel=0';w.append(i);a.replaceWith(w);i.focus()});
/* search dialog */
const dlg=$('dialog.search'), q=$('#q'), hits=$('.hits');
const el=(n,c,x)=>{const e=document.createElement(n);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
/* what a book is about, and 500 well-known books that are not songs yet: loaded the first time someone types */
let meaning,M,wanted=[],net=[];
const wake=()=>meaning??=(async()=>{const v='?v='+(window.SV||'');
  const js=new Promise((ok,no)=>{const s=document.createElement('script');s.src=base+'search/search.js'+v;s.onload=ok;s.onerror=no;document.head.append(s)});
  const get=f=>fetch(base+'search/'+f+v).then(r=>{if(!r.ok)throw r.status;return r});
  const [bk,meta,bin]=await Promise.all([get('books.json').then(r=>r.json()),get('words.json').then(r=>r.json()),get('words.bin').then(r=>r.arrayBuffer()),js]);
  wanted=bk.books.map(b=>({t:b[0],a:b[1],n:b[2],k:b[3],p:b[4],h:plain(b[0]+' '+b[1]+' '+b[2])}));
  window.MEANING.load(new Uint8Array(bin),meta,[...index.map(s=>({t:s.t,a:s.a,k:s.k,p:bk.songs[s.s],song:s})),...wanted]);M=window.MEANING;show()})().catch(()=>{meaning=null});
/* any other book: Open Library, the Internet Archive's free catalogue */
const key=s=>plain(s).replace(/^(the|a|an) /,'').replace(/[:(].*/,'').replace(/[^a-z0-9]/g,'');
const DONE=new Set([...songs.map(s=>key(s.t)),...['Nineteen Eighty-Four','Harry Potter and the Philosopher’s Stone','A Song of Ice and Fire','Arabian Nights','The Arabian Nights','A Visit from St. Nicholas','The Fellowship of the Ring','The Two Towers','The Return of the King','Alice in Wonderland','The Holy Bible','Holy Bible'].map(key)]);
const JUNK=/\b(summary|summaries|study guide|workbook|companion|sparknotes|cliffs ?notes|gradesaver|notes on|analysis|journal|calendar|coloring|colouring|guest book|box(ed)? set|collection set|quiz|erotic\w*|kama ?sutra)\b|\/| \d+-book/i;
const seen=new Map();let wait,ask;
const lookup=q=>{clearTimeout(wait);ask?.abort();const w=plain(q).split(/[^a-z0-9]+/).filter(Boolean);net=[];if(w.join('').length<3)return;
  const k=w.join(' ');if(seen.has(k)){net=seen.get(k);return}
  wait=setTimeout(async()=>{const c=ask=new AbortController(),out=setTimeout(()=>c.abort(),8000);
    try{const s=k+(/\s$/.test(q)||w.at(-1).length<3?'':'*');
      const r=await fetch('https://openlibrary.org/search.json?limit=20&fields=title,author_name,edition_count,readinglog_count&q='+encodeURIComponent(s),{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if(!r.ok)return;const got=new Set();
      const list=(await r.json()).docs.filter(d=>d.title&&d.author_name&&d.title.length<90&&!JUNK.test(d.title)&&((d.readinglog_count||0)>=15||(d.edition_count||0)>=5))
        .map(d=>({t:d.title,a:d.author_name[0],h:plain(d.title+' '+d.author_name[0]).split(/[^a-z0-9]+/)})).filter(d=>w.every(x=>d.h.some(y=>y.startsWith(x))))
        .filter(d=>{const n=key(d.t);return n&&!got.has(n)&&got.add(n)});
      seen.set(k,list);if(q===qq.value){net=list;show()}}catch{}finally{clearTimeout(out)}},450)};
/* requests go to our own Google Form: the title, and the author or the kind of story (Movie, TV show, Other). Nothing about the visitor */
const FORM='https://docs.google.com/forms/d/e/1FAIpQLScXG2yyDqIXTF3T9vPbBC7EfGYJ3V61TxOiGBnRUW-2zIvXxA/formResponse';
let mine;try{mine=new Set(JSON.parse(localStorage.getItem('ms-requests')||'[]'))}catch{mine=new Set()}
const say=$('.said'),qq=q;
const KINDS=[['Movie',', the movie,'],['TV show',', the TV show,'],['Other','']],vote=(t,kind)=>key(t)+(kind?'|'+kind:'');
const request=async(b,t,a,typed,kind)=>{b.disabled=true;b.textContent='Sending';
  try{await fetch(FORM,{method:'POST',mode:'no-cors',keepalive:true,credentials:'omit',body:new URLSearchParams({'entry.1314775222':t,'entry.1542540809':kind||a||''})});
    mine.add(vote(t,kind));try{localStorage.setItem('ms-requests',JSON.stringify([...mine].slice(-300)))}catch{}
    b.textContent='Requested';b.classList.add('got');say.textContent='Thank you. '+t+(KINDS.find(k=>k[0]===kind)?.[1]||'')+' has your vote.';send('book_request',{place:'search',book:typed?'typed in':t,kind:kind||'Book'})}
  catch{b.disabled=false;b.textContent='Try again';say.textContent='That did not send. Please check your connection and try again.'}};
const songRow=s=>{const li=el('li'),a=el('a'),t=el('span');a.href=base+s.u;t.append(el('strong','',s.t),el('small','',s.a+(s.i?'':', coming next')));
  if(s.i){const i=new Image(48,48);i.src=window.IMG?.[s.s]||base+'img/'+s.s+'-320.webp';i.alt='';a.append(i)}else{const i=el('i');i.style.background=s.c;a.append(i)}a.append(t);li.append(a);return li};
const askRow=b=>{const li=el('li','ask'),t=el('span'),x=el('button','req'),had=mine.has(key(b.t));t.append(el('strong','',b.t),el('small','',b.a));
  x.type='button';x.textContent=had?'Requested':'Request +1';if(had){x.disabled=true;x.classList.add('got')}x.setAttribute('aria-label',(had?'Requested: ':'Request a song of ')+b.t);
  x.addEventListener('click',()=>{x.removeAttribute('aria-label');request(x,b.t,b.a)});li.append(t,x);return li};
/* a movie, show or anything else, asked for by the name the visitor typed */
const kindRow=(t,book)=>{const li=el('li','kinds'),p=el('p','','Ask for a song of '),r=el('div'),n=el('strong','',t);n.dataset.clarityMask='true';p.append(n,'. What is it?');
  for(const k of [...(book?['Book']:[]),...KINDS.map(k=>k[0])]){const kind=k==='Book'?'':k,x=el('button','req',k),had=mine.has(vote(t,kind));x.type='button';
    if(had){x.disabled=true;x.classList.add('got');x.textContent=k+' requested'}
    x.addEventListener('click',async()=>{await request(x,t,'',true,kind);if(x.disabled)x.textContent=k+' requested'});r.append(x)}
  li.append(p,r);return li};
const show=()=>{const v=q.value.trim();if(!v){hits.replaceChildren(...index.slice(0,6).map(songRow));return}
  const w=plain(v).split(/\s+/).filter(Boolean),direct=find(v),names=direct.filter(s=>w.every(x=>s.h.includes(x)));
  const near=M&&v.length>2?M.search(v):[],top=near[0]?.r||0,good=near.filter(x=>x.r>=.5&&x.r>=top*.75).map(x=>x.x);
  const list=[...new Set([...names,...good.filter(x=>x.song).map(x=>x.song).slice(0,4),...direct])].slice(0,names.length>6?12:6);
  const byName=[...wanted.filter(b=>w.every(x=>(' '+b.h).includes(' '+x))),...net],got=new Set(),books=[...byName,...good.filter(x=>!x.song)].filter(b=>{const n=key(b.t);return !DONE.has(n)&&!got.has(n)&&got.add(n)}).slice(0,6);
  const out=list.map(songRow);if(books.length)out.push(el('li','cap','Not a song yet. Which should we do next?'),...books.map(b=>askRow(b)));
  const n=key(v),known=!n||DONE.has(n)||got.has(n);
  if(v.length>2&&n){const book=!known&&!names.length&&!byName.length&&!(list.length&&top>=.6)&&!(books.length&&top>=.6);
    out.push(el('li','cap',!book?'Looking for a movie, a show or something else?':list.length||books.length?'Looking for something else?':'No song of that yet.'),kindRow(v.replace(/\s+/g,' ').slice(0,100),book))}
  hits.replaceChildren(...out)};
const open=()=>{show();dlg.showModal();q.focus();q.select()};
document.addEventListener('click',e=>{if(e.target.closest('.find,.seek'))open()});q.addEventListener('input',()=>{say.textContent='';if(q.value.trim().length>1)wake();lookup(q.value);show()});
q.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('a',hits)?.click()}});
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();open()}});
const pageInit=()=>{
/* bookshelf: first tap pulls the book out, second opens its page */
const shelf=$('.shelf');
if(shelf){const pull=(li,go)=>{$$('li.on',shelf).forEach(x=>x!==li&&x.classList.remove('on'));li.classList.add('on');
    if(go)setTimeout(()=>shelf.scrollTo({left:li.offsetLeft-(shelf.clientWidth-li.offsetWidth)/2,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}),380)};
  $$('.spine',shelf).forEach(a=>a.addEventListener('click',e=>{const li=a.parentElement;if(!li.classList.contains('on')&&!e.metaKey&&!e.ctrlKey){e.preventDefault();pull(li,true)}}));}
/* all-songs filter */
const f=$('#filter');
if(f){let shelfName='';const cards=$$('.all>li'),none=$('.none'),count=$('.count');
  const run=()=>{const ok=f.value.trim()?new Set(find(f.value).map(s=>s.s)):null;let n=0;
    cards.forEach(c=>{const s=index.find(x=>x.s===c.dataset.s),v=(!ok||ok.has(s.s))&&(!shelfName||s.f.includes(shelfName));c.hidden=!v;n+=v});
    count.textContent=n+(n===1?' song':' songs');none.hidden=n>0};
  f.addEventListener('input',run);
  $$('.chips button').forEach(b=>b.addEventListener('click',()=>{shelfName=b.dataset.f;$$('.chips button').forEach(x=>x.setAttribute('aria-pressed',x===b));run()}));}
};
pageInit();window.pageInit=pageInit;
/* preview player: Spotify's own embed, docked at the bottom */
if(document.body.dataset.embed==='on'){
  const dock=$('.dock'),frame=$('.frame',dock);let ctl,api;
  const ready=()=>api||(api=new Promise((ok,no)=>{window.onSpotifyIframeApiReady=ok;const s=document.createElement('script');s.src='https://open.spotify.com/embed/iframe-api/v1';s.onerror=no;document.head.append(s);setTimeout(no,8000)}));
  document.addEventListener('click',async e=>{const a=e.target.closest('a[data-track]');if(!a||e.metaKey||e.ctrlKey)return;e.preventDefault();
    const d=a.dataset,uri='spotify:track:'+d.track;dock.hidden=false;document.body.classList.add('docked');
    $('p',dock).textContent=d.title;$('.full',dock).href=base+songs.find(s=>s.s===d.slug).u;
    const y=$('.ytl',dock);y.hidden=!d.yt;y.href='https://www.youtube.com/watch?v='+d.yt;
    if(ctl){ctl.loadUri(uri);ctl.play();return}
    try{const I=await ready();const el=document.createElement('div');frame.replaceChildren(el);
      I.createController(el,{uri,width:'100%',height:80},c=>{ctl=c;c.addListener('ready',()=>c.play())})}
    catch{const i=document.createElement('iframe');i.title='Spotify preview';i.height=80;i.allow='autoplay; encrypted-media';i.src='https://open.spotify.com/embed/track/'+d.track;frame.replaceChildren(i);api=null}});
  $('button',dock).addEventListener('click',()=>{ctl?.destroy?.();ctl=null;frame.replaceChildren();dock.hidden=true;document.body.classList.remove('docked')});}
}
