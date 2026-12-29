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
  if(x.tagName==='BUTTON'){const n=x.matches('.find,.seek')?'search_open':x.closest('.chips')?'filter_tap':x.closest('.dock')?'player_close':x.closest('dialog')?'search_close':'button_tap';send(n,d);return}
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
const show=()=>{const list=q.value.trim()?find(q.value):index.slice(0,6);hits.replaceChildren(...list.slice(0,12).map(s=>{
  const li=document.createElement('li'),a=document.createElement('a'),t=document.createElement('span'),b=document.createElement('strong'),m=document.createElement('small');
  a.href=base+s.u;b.textContent=s.t;m.textContent=s.a+(s.i?'':', coming next');t.append(b,m);
  if(s.i){const i=new Image(48,48);i.src=window.IMG?.[s.s]||base+'img/'+s.s+'-320.webp';i.alt='';a.append(i)}else{const i=document.createElement('i');i.style.background=s.c;a.append(i)}
  a.append(t);li.append(a);return li}));
  if(!list.length){const li=document.createElement('li');li.textContent='No song matches that yet. Try an author, or a character such as Scrooge.';hits.append(li)}};
const open=()=>{show();dlg.showModal();q.focus();q.select()};
document.addEventListener('click',e=>{if(e.target.closest('.find,.seek'))open()});q.addEventListener('input',show);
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
