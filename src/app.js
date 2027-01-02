{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const base=document.body.dataset.base, songs=window.SONGS||[];
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u2019']/g,'').replace(/&/g,' and ');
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
  if(x.matches('.req,.gen,.send'))return;if(x.tagName==='BUTTON'){const n=x.matches('.find,.seek')?'search_open':x.closest('.chips')?'filter_tap':x.closest('.dock')?'player_close':x.closest('dialog')?'search_close':'button_tap';send(n,d);return}
  if(x.dataset.track&&!e.metaKey&&!e.ctrlKey){send('song_preview',d);return}
  if(x.protocol==='mailto:'){send('email_tap',d);return}
  if(x.hasAttribute('download')||/\.zip$/.test(x.pathname)){send('press_download',{...d,file:x.pathname.split('/').pop()});return}
  if(x.dataset.short){send('short_play',d);return}
  if(x.dataset.site){send('music_site_tap',{...d,site:x.dataset.site});return}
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
/* what a book is about, and well-known books, films, shows, games and stage works that are not songs yet: loaded the first time someone types */
let meaning,M,wanted=[],screen=[],net=[],wiki=[],busy=false;
const wake=()=>meaning??=(async()=>{const v='?v='+(window.SV||'');
  const js=new Promise((ok,no)=>{const s=document.createElement('script');s.src=base+'search/search.js'+v;s.onload=ok;s.onerror=no;document.head.append(s)});
  const get=f=>fetch(base+'search/'+f+v).then(r=>{if(!r.ok)throw r.status;return r});
  const [bk,meta,bin]=await Promise.all([get('books.json').then(r=>r.json()),get('words.json').then(r=>r.json()),get('words.bin').then(r=>r.arrayBuffer()),js]);
  wanted=bk.books.map(b=>({t:b[0],a:b[1],n:b[2],k:b[3],p:b[4],h:plain(b[0]+' '+b[1]+' '+b[2])}));
  screen=bk.screen.map(b=>work(...b));
  window.MEANING.load(new Uint8Array(bin),meta,[...index.map(s=>({t:s.t,a:s.a,k:s.k,p:bk.songs[s.s],song:s})),...wanted,...screen]);M=window.MEANING;show()})().catch(()=>{meaning=null});
/* any other book: Open Library, the Internet Archive's free catalogue */
const key=s=>plain(s).replace(/^(the|a|an) /,'').replace(/[:(].*/,'').replace(/[^a-z0-9]/g,'');
const DONE=new Set([...songs.map(s=>key(s.t)),...['Nineteen Eighty-Four','Harry Potter and the Philosopher’s Stone','A Song of Ice and Fire','Arabian Nights','The Arabian Nights','A Visit from St. Nicholas','The Fellowship of the Ring','The Two Towers','The Return of the King','Alice in Wonderland','The Holy Bible','Holy Bible'].map(key)]);
const JUNK=/\b(summary|summaries|study guide|workbook|companion|sparknotes|cliffs ?notes|gradesaver|notes on|analysis|journal|calendar|coloring|colouring|guest book|box(ed)? set|collection set|quiz|erotic\w*|kama ?sutra)\b|\/| \d+-book/i;
/* any other film, show, game or stage work: Wikipedia's title search. Its one-line description says what each page is */
const work=(t,kind,year,k='')=>({t:t.replace(/ \([^)]*\)$/,''),a:kind+(year?', '+year:''),kind,year,k,h:plain(t),x:plain(kind+(kind==='Movie'?' film ':' ')+year)});
/* does the title hold every typed word? The kind and year may help (dune movie, dune 2021) but do not count alone */
const holds=(b,w)=>{const t=' '+b.h.replace(/[^a-z0-9]+/g,' '),x=' '+(b.x||'');return w.some(y=>t.includes(' '+y))&&w.every(y=>t.includes(' '+y)||x.includes(' '+y))};
let rest=0;
const NOTWORK=/\b(albums?|soundtracks?|songs?|singles?|episodes?|seasons?|characters?|awards?|ceremony|festival|born|actors?|actress|actor's|directors?|producers?|composers?|singers?|musicians?|writers?|company|studios?|developers?|publishers?|franchise|lists?|topics|genre|band|magazine|convention|awareness|console|engine|artist|marathon|critics?|erotic|porn\w*)\b/i;
const KINDS=[['TV show',/\b(tv|television|web|anime|animated|drama|comedy)\b.*\b(series|show|sitcom|miniseries|programme?|serial)\b|\bsitcom\b|\bminiseries\b|\bgame show\b/i],['Movie',/\b(films?|movie)\b/i],['Game',/\b(video|computer|mobile|board|card|role-playing|adventure|puzzle|horror|platform|strategy)\b.*\bgames?\b/i],['Musical',/\bmusical\b/i],['Opera',/\bopera\b/i],['Ballet',/\bballet\b/i],['Play',/\b(stage )?play\b/i],['Podcast',/\bpodcast\b/i],['Comic',/\b(comics?|manga|graphic novel|webtoon)\b/i],['Fairy tale',/\b(fairy|folk) ?tale\b/i],['Poem',/\bpoem\b/i]];
const kindOf=d=>NOTWORK.test(d)?'':KINDS.find(k=>k[1].test(d))?.[0]||'';
/* anything else worth a song: a person, a country, a holiday, a religion, an event, an issue, an idea. Wikipedia's one line says what it is */
const NOTTOPIC=/^$|\b(topics referred to|wikimedia|disambiguation|surname|given name|(album|single|song|soundtrack|discography)\b.*\bby|soundtrack|episodes?|seasons?|porn\w*|erotic\w*)\b/i;
const topic=(t,d)=>{d=d[0].toUpperCase()+d.slice(1);return{t:t.replace(/ \([^)]*\)$/,''),a:d.length>70?d.slice(0,69).replace(/\s+\S*$/,'')+'…':d,kind:'Topic',year:'',k:'',h:plain(t),x:''}};
const wikipedia=async(how,signal)=>{if(Date.now()<rest)throw 429;
  const r=await fetch('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=description&'+how,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(r.status===429)rest=Date.now()+60000;if(!r.ok)throw r.status;const j=await r.json();if(j.error)throw j.error.code;
  return(j.query?.pages||[]).sort((a,b)=>a.index-b.index).filter(p=>!/^(List|Outline|Index|Timeline) of /.test(p.title)).map((p,i)=>{const d=p.description||'',kind=kindOf(d);
    return kind?work(p.title,kind,((d+' '+(p.title.match(/\(.*\)$/)||[''])[0]).match(/\b(1[5-9]|20)\d\d\b/)||[''])[0]):NOTTOPIC.test(d)?null:{...topic(p.title,d),first:i===0}}).filter(Boolean)};
const titles=async(k,w,signal)=>{
  const all=await wikipedia('generator=prefixsearch&gpslimit=20&gpssearch='+encodeURIComponent(k),signal);
  /* no title starts like that: pages about it, shown after everything else */
  if(!all.length)return w.length<2||w.length>6?[]:(await wikipedia('generator=search&gsrlimit=8&gsrsearch='+encodeURIComponent(k),signal)).slice(0,4).map(b=>({...b,loose:true}));
  const works=all.filter(b=>b.kind!=='Topic'),same=works.filter(b=>holds(b,w)),asked=key(k);
  const about=all.filter(b=>b.kind==='Topic'&&(b.first||holds(b,w))).sort((a,b)=>(key(b.t)===asked)-(key(a.t)===asked)).slice(0,5);
  return[...(same.length||about.length?same:works.slice(0,3)),...about]};
/* podcasts: Apple's free search. Only the exact name, or a long-running show that holds two of the typed words */
let quiet=0;
const podcasts=async(w,signal)=>{const said=w.includes('podcast'),t=w.filter(x=>x!=='podcast');if(!t.length||w.length>8||Date.now()<quiet)return[];
  const r=await fetch('https://itunes.apple.com/search?media=podcast&limit=10&term='+encodeURIComponent(t.join(' ')),{signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(r.status===403||r.status===429)quiet=Date.now()+60000;if(!r.ok)throw r.status;
  return(await r.json()).results.filter(p=>p.collectionName&&p.collectionName.length<90&&p.collectionExplicitness!=='explicitOnly'&&!/\b(porn\w*|erotic\w*|sex stories)\b/i.test(p.collectionName))
    .map(p=>({t:p.collectionName,a:'Podcast, '+p.artistName,kind:'Podcast',year:'',k:'',h:plain(p.collectionName),x:'podcast',n:p.trackCount||0}))
    .filter(b=>b.n>=5&&key(b.t)===key(t.join(' '))||b.n>=50&&holds(b,t)&&(said||t.length>1)).slice(0,said?4:1)};
const found=h=>[h.books||[],[...(h.wiki||[]),...(h.pods||[]).filter(x=>!(h.wiki||[]).some(y=>y.kind==='Podcast'&&key(y.t)===key(x.t)))]];
const seen=new Map();let wait,ask;
const lookup=q=>{clearTimeout(wait);ask?.abort();const w=plain(q).split(/[^a-z0-9]+/).filter(Boolean);net=[];wiki=[];busy=false;if(w.join('').length<3)return;
  const k=w.join(' ');const had=seen.get(k);if(had){[net,wiki]=found(had);if(had.books&&had.wiki&&had.pods)return}
  busy=true;
  wait=setTimeout(async()=>{const c=ask=new AbortController(),out=setTimeout(()=>c.abort(),8000);
    const books=async()=>{const s=k+(/\s$/.test(q)||w.at(-1).length<3?'':'*');
      const r=await fetch('https://openlibrary.org/search.json?limit=20&fields=title,author_name,edition_count,readinglog_count&q='+encodeURIComponent(s),{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if(!r.ok)throw r.status;const got=new Set();
      return(await r.json()).docs.filter(d=>d.title&&d.author_name&&d.title.length<90&&!JUNK.test(d.title)&&((d.readinglog_count||0)>=15||(d.edition_count||0)>=5))
        .map(d=>({t:d.title,a:d.author_name[0],h:plain(d.title+' '+d.author_name[0]).split(/[^a-z0-9]+/)})).filter(d=>w.every(x=>d.h.some(y=>y.startsWith(x))))
        .filter(d=>{const n=key(d.t);return n&&!got.has(n)&&got.add(n)})};
    /* Wikipedia limits how often a visitor may ask: no long descriptions, and a minute's rest when it says no */
    const others=async()=>{if(w.length>8)return[];return titles(k,w,c.signal)};
    /* one slow source must not hold up the others: wait a moment for all three, then show what is in and add the rest as it comes */
    const has=seen.get(k)||{};seen.set(k,has);let early=true;
    const fill=()=>{if(c===ask&&q===qq.value){[net,wiki]=found(has);show()}};
    const get=(n,f)=>has[n]?0:f().then(v=>{has[n]=v;if(!early)fill()},()=>{});
    const all=Promise.all([get('books',books),get('wiki',others),get('pods',()=>podcasts(w,c.signal))]);
    await Promise.race([all,new Promise(r=>setTimeout(r,700))]);early=false;fill();
    await all;clearTimeout(out);if(c===ask&&q===qq.value){busy=false;show()}},600)};
/* requests go to our own Google Form: the title and the author (or the kind and year, such as "Movie, 2010"), nothing about the visitor */
const FORM='https://docs.google.com/forms/d/e/1FAIpQLScXG2yyDqIXTF3T9vPbBC7EfGYJ3V61TxOiGBnRUW-2zIvXxA/formResponse';
let mine;try{mine=new Set(JSON.parse(localStorage.getItem('ms-requests')||'[]'))}catch{mine=new Set()}
const say=$('.said'),qq=q;
/* the music they would like: search the list or make one up. One choice for whatever they ask for next. It goes in the form's second answer, so the form stays as it is */
const GENRES="Pop,Rock,Hip hop,Country,Jazz,Heavy metal,Folk,Musical theatre,Classical,Electronic,Reggae,Gospel,Blues,Soul,R&B,Funk,Disco,Punk,Pop punk,Indie rock,Indie folk,Indie pop,Alternative rock,Classic rock,Hard rock,Glam rock,Progressive rock,Psychedelic rock,Soft rock,Southern rock,Surf rock,Folk rock,Garage rock,Grunge,Emo,Shoegaze,Post-rock,Rockabilly,Rock and roll,Doo-wop,Barbershop,A cappella,Death metal,Black metal,Symphonic metal,Power metal,Thrash metal,Nu metal,Industrial,Hardcore,Ska,Dub,Dancehall,Reggaeton,Salsa,Bachata,Cumbia,Merengue,Tango,Bossa nova,Samba,Mariachi,Ranchera,Corrido,Flamenco,Latin pop,Afrobeats,Afrobeat,Amapiano,Highlife,Rap,Trap,Drill,Boom bap,Lo-fi hip hop,Spoken word,House,Deep house,Techno,Trance,Dubstep,Drum and bass,Ambient,Synthwave,Synth-pop,New wave,Hyperpop,Chiptune,Trip hop,EDM,Eurodance,K-pop,J-pop,City pop,Anime theme,Bollywood,Bhangra,Qawwali,Raga,Arabic pop,Klezmer,Celtic,Irish folk,Scottish pipes,Sea shanty,Bluegrass,Americana,Honky-tonk,Outlaw country,Country pop,Zydeco,Cajun,Swing,Big band,Bebop,Smooth jazz,Ragtime,Dixieland,Cabaret,Torch song,Opera,Baroque,Romantic piano,Orchestral,Film score,Choral,Gregorian chant,Medieval ballad,Madrigal,Waltz,Polka,March,Lullaby,Children's song,Nursery rhyme,Christmas carol,Hymn,Worship,Spiritual,Throat singing,Yodelling,Singer-songwriter,Acoustic,Power ballad,Dream pop,Gothic folk,Dark cabaret,Steampunk,Comedy song".split(',');
const vote=b=>key(b.t)+(b.kind?'|'+b.a:'');
const post=(item,g)=>fetch(FORM,{method:'POST',mode:'no-cors',keepalive:true,credentials:'omit',body:new URLSearchParams({'entry.1314775222':item.t,'entry.1542540809':[item.a,g&&'Style: '+g].filter(Boolean).join('; ')})});
const counted=(item,typed,g)=>{mine.add(vote(item));try{localStorage.setItem('ms-requests',JSON.stringify([...mine].slice(-300)))}catch{}
  send('book_request',{place:'search',book:typed?'typed in':item.t,kind:typed?'typed in':item.kind||'Book',genre:!g?'any':GENRES.find(x=>plain(x)===plain(g))||'their own'})};
/* the second step: what was asked for dissolves into a search for its music style */
const step=el('div','step'),pick=el('input'),ideas=el('div','ideas'),goal=el('h2'),what=el('p','what'),go=el('button','send');let asked=null;
const style=()=>pick.value.trim().replace(/\s+/g,' ');
{const bar=el('div','bar'),back=el('button','gen','Back'),shut=el('button','','Close'),l=el('label','','What should it sound like?');
  for(const b of [back,shut,go])b.type='button';goal.tabIndex=-1;l.htmlFor=pick.id='genre';pick.type='text';pick.maxLength=60;pick.autocomplete='off';pick.placeholder='Search styles, or make one up';
  bar.append(back,shut);step.append(bar,goal,what,l,pick,ideas,go,el('p','note','If you close this now, we still count your request.'));step.hidden=true;dlg.append(step);
  const suggest=()=>{const w=plain(pick.value).split(/[^a-z0-9]+/).filter(Boolean),fit=GENRES.filter(g=>{const t=' '+plain(g).replace(/[^a-z0-9]+/g,' ');return w.every(x=>t.includes(' '+x))});
    const chosen=GENRES.some(g=>plain(g)===plain(style()));
    ideas.replaceChildren(...(chosen?[]:fit.slice(0,12)).map(g=>{const b=el('button','gen',g);b.type='button';b.addEventListener('click',()=>{pick.value=g;suggest();go.focus()});return b}));
    if(w.length&&!fit.length)ideas.append(el('small','','Your own style. We like it.'));
    go.textContent=style()?'Send it as '+style():'Send it in any style'};
  pick.addEventListener('input',suggest);pick.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go.click()}});
  step.fresh=()=>{pick.value='';go.disabled=false;suggest()};
  back.addEventListener('click',()=>{asked=null;say.textContent='';flow(false)});shut.addEventListener('click',()=>dlg.close());
  go.addEventListener('click',async()=>{if(!asked||go.disabled)return;const it=asked,g=style();asked=null;go.disabled=true;go.textContent='Sending';
    try{await post(it.item,g);counted(it.item,it.typed,g);say.textContent='Thank you. '+it.item.t+' has your vote'+(g?', in the style of '+g:'')+'.';if(dlg.open)flow(false)}
    catch{asked=it;go.disabled=false;go.textContent='Try again';say.textContent='That did not send. Please check your connection and try again.'}});
  /* they already tapped Request, so leaving without a style still counts */
  const leave=()=>{if(!asked)return;const it=asked,g=style();asked=null;post(it.item,g).then(()=>counted(it.item,it.typed,g),()=>{})};
  dlg.addEventListener('close',leave);addEventListener('pagehide',leave)}
/* the shift to the music style: the page gives way to a scene, and the words come apart into its stars and settle as the next panel (stars.js).
   The title that was tapped stays in view throughout. Avi, 1 Jan 2027: a random one of the three scenes for each visit, here never the same twice in a row */
const SHIFT=3400,parts=on=>on?[...step.children]:[dlg.querySelector('form'),say,...hits.children];
const SCENE=(()=>{const all=['galaxy','nursery','lights'];try{const now=sessionStorage.getItem('ms-scene');if(all.includes(now))return now;const last=localStorage.getItem('ms-scene'),left=all.filter(x=>x!==last),x=left[Math.random()*left.length|0];sessionStorage.setItem('ms-scene',x);localStorage.setItem('ms-scene',x);return x}catch{return all[Math.random()*3|0]}})();
let scene,still='';
const stage=()=>{if(scene)return;const v=(document.querySelector('script[src*="app.js"]')?.src.match(/\?.*/)||[''])[0],f=base+'scenes/'+SCENE+(innerWidth>innerHeight?'-wide':'');still=`url("${f}.jpg${v}")`;
  scene=el('video','scene');scene.muted=true;scene.playsInline=true;scene.tabIndex=-1;scene.setAttribute('aria-hidden','true');document.body.append(scene);
  if(calm()||navigator.connection?.saveData){scene.style.backgroundImage=still;return}
  scene.preload='auto';scene.src=f+'.mp4'+v;const s=document.createElement('script');s.src=base+'stars.js'+v;document.head.append(s)};
/* the film plays once and rests on its last frame. Where it can't start in time, a still of that frame stands in */
const curtain=on=>{document.body.classList.toggle('away',on);dispatchEvent(new CustomEvent('fieldhold',{detail:on}));if(!on){scene?.pause();return}stage();if(!scene.src)return;
  const stop=()=>{if(scene.currentTime>.05)return;scene.style.backgroundImage=still;scene.removeAttribute('src');scene.load()};scene.currentTime=0;scene.play().catch(e=>{if(e.name!=='AbortError')stop()});setTimeout(()=>{if(document.body.classList.contains('away'))stop()},900)};
/* stars and title travel in a layer of their own above the dialog, whose frosted glass would otherwise drag them along */
const veil=el('div','veil');if(veil.showPopover){veil.popover='manual';document.body.append(veil)}else{dlg.append(veil);dlg.classList.add('plain')}
const lift=()=>{try{veil.hidePopover()}catch{}try{veil.showPopover()}catch{}},drop=()=>{veil.replaceChildren();try{veil.hidePopover()}catch{}};
let turn=0;
const calm=()=>{try{if(localStorage.getItem('motion')==='off')return true}catch{}return !dlg.animate||matchMedia('(prefers-reduced-motion:reduce)').matches};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const flow=async(on,row)=>{const n=++turn,old=parts(!on),tag=row?.querySelector('strong')?.getBoundingClientRect(),top=dlg.scrollTop;
  const side=v=>{dlg.classList.toggle('styling',v);step.hidden=!v};
  const settle=()=>{if(matchMedia('(pointer:fine)').matches)(on?pick:q).focus({preventScroll:true});else(on?goal:dlg.querySelector('form button')).focus({preventScroll:true})};
  if(!on)show();side(on);dlg.scrollTop=0;if(calm()){curtain(on);settle();return}
  const now=parts(on),G=window.stars,b=G?.sample(tag?now.filter(e=>e!==goal):now),end=on&&tag?goal.getBoundingClientRect():null;side(!on);dlg.scrollTop=top;
  const fly=tag&&el('span','fly',goal.textContent);if(fly){if(goal.dataset.clarityMask)fly.dataset.clarityMask='true';fly.style.cssText=`left:${end.left}px;top:${end.top}px;width:${end.width}px`;veil.append(fly);row.querySelector('strong').style.visibility='hidden';
    const s=.42;fly.animate([{transform:`translate(${tag.left-end.left}px,${tag.top-end.top}px) scale(${s})`,easing:'cubic-bezier(.4,0,.3,1)'},{transform:'translate(0,0) scale(1)'}],{duration:SHIFT*.6,fill:'both'})}
  dlg.classList.add('shift');if(on)curtain(true);lift();G?.run(veil,G.sample(old),b,SHIFT,SCENE);
  const gone=(on?old:old.filter(e=>e.isConnected)).map((e,i)=>e.animate([{opacity:1,filter:'blur(0)',transform:'none'},{opacity:0,filter:'blur(8px)',transform:`translateY(${-10-i*3}px) scale(1.06)`}],{duration:320,delay:Math.min(i*22,120),easing:'ease-in',fill:'both'}));
  await pause(450);gone.forEach(x=>x.cancel());if(n!==turn||!dlg.open){fly?.remove();return}
  side(on);dlg.scrollTop=0;settle();
  now.forEach((e,i)=>{if(fly&&e===goal)return;e.animate([{opacity:0,filter:'blur(12px)',transform:'translateY(16px) scale(.97)'},{opacity:1,filter:'blur(0)',transform:'none'}],{duration:620,delay:SHIFT*.68-450+Math.min(i*60,340),easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'})});
  if(fly)goal.style.visibility='hidden';await pause(SHIFT*.6-450);if(n===turn){dlg.classList.remove('shift');if(!on)curtain(false)}
  await pause(SHIFT*.12);goal.style.visibility='';fly?.remove();await pause(SHIFT*.3);if(n===turn)drop()};
const land=()=>{turn++;dlg.classList.remove('shift','styling');curtain(false);drop();goal.style.visibility=''};
dlg.addEventListener('close',land);
const restyle=(item,typed,row)=>{if(asked)return;asked={item,typed};say.textContent='';step.fresh();goal.textContent=item.t;if(typed)goal.dataset.clarityMask='true';else delete goal.dataset.clarityMask;what.textContent=item.kind?item.a:item.a?'Book, '+item.a:'';flow(true,row)};
const songRow=s=>{const li=el('li'),a=el('a'),t=el('span');a.href=base+s.u;t.append(el('strong','',s.t),el('small','',s.a+(s.i?'':', coming next')));
  if(s.i){const i=new Image(48,48);i.src=window.IMG?.[s.s]||base+'img/'+s.s+'-320.webp';i.alt='';a.append(i)}else{const i=el('i');i.style.background=s.c;a.append(i)}a.append(t);li.append(a);return li};
const askRow=(b,typed)=>{const li=el('li','ask'),t=el('span'),x=el('button','req'),had=mine.has(vote(b));t.append(el('strong','',b.t),el('small','',b.kind?b.a:b.a?'Book, '+b.a:'Ask for a song about this.'));if(typed)t.dataset.clarityMask='true';
  x.type='button';x.textContent=had?'Requested':'Request +1';if(had){x.disabled=true;x.classList.add('got')}x.setAttribute('aria-label',(had?'Requested: ':'Request a song of ')+b.t+(b.kind?', '+b.a:''));
  x.addEventListener('click',()=>restyle(b,typed,li));li.append(t,x);return li};
const show=()=>{const v=q.value.trim();if(!v){hits.replaceChildren(...index.slice(0,6).map(songRow));return}
  const w=plain(v).split(/\s+/).filter(Boolean),direct=find(v),names=direct.filter(s=>w.every(x=>s.h.includes(x)));
  const near=M&&v.length>2?M.search(v):[],top=near[0]?.r||0,good=near.filter(x=>x.r>=.5&&x.r>=top*.75).map(x=>x.x);
  const list=[...new Set([...names,...good.filter(x=>x.song).map(x=>x.song).slice(0,4),...direct])].slice(0,names.length>6?12:6);
  const n=key(v),ws=w.map(x=>x.replace(/[^a-z0-9]/g,'')).filter(Boolean),named=b=>ws.length>0&&holds(b,ws),mix=[];for(let i=0;i<Math.max(net.length,wiki.length);i++)mix.push(...[net[i],wiki[i]].filter(b=>b&&!(b.kind&&screen.some(s=>s.kind===b.kind&&key(s.t)===key(b.t)&&(!b.year||Math.abs(s.year-b.year)<2)))));
  const byName=[...wanted.filter(named),...screen.filter(named),...mix.filter(b=>!b.loose&&(b.kind!=='Topic'||!DONE.has(key(b.t))))],exact=b=>key(b.t)===n?0:1;
  /* every version of a title stays together: the title typed first, then the book, then the others by year */
  /* a topic leads its title, unless a well-known book, film or show has the same name (Dune) */
  const famous=new Set([...wanted,...screen].map(b=>key(b.t))),rankOf=b=>b.kind==='Topic'?(famous.has(key(b.t))?3:0):b.kind?2:1;
  const at=new Map();byName.forEach(b=>{const k=key(b.t);if(!at.has(k))at.set(k,at.size)});byName.sort((a,b)=>exact(a)-exact(b)||at.get(key(a.t))-at.get(key(b.t))||rankOf(a)-rankOf(b)||(a.year||0)-(b.year||0));
  const got=new Set(),books=[...byName,...(byName.some(b=>!exact(b))||top<.6&&mix.some(b=>b.loose)?[]:good.filter(x=>!x.song)),...mix.filter(b=>b.loose)].filter(b=>{const n=vote(b);return !(DONE.has(key(b.t))&&(!b.kind||!byName.includes(b)))&&!got.has(n)&&got.add(n)}).slice(0,12);
  const out=list.map(songRow);if(books.length)out.push(el('li','cap',books.every(b=>DONE.has(key(b.t)))?'Want another version as a song?':'Not a song yet. Which should we do next?'),...books.map(b=>askRow(b)));
  const known=!n||DONE.has(n)||books.some(b=>key(b.t)===n);
  if(!known&&v.length>2&&!names.length&&!byName.length&&!(list.length&&top>=.6)&&!(books.length&&top>=.6)){if(busy)out.push(el('li','cap','Looking for it'));else{if(!books.length)out.push(el('li','cap',list.length?'Looking for something else?':'No song of that yet.'));out.push(askRow({t:v.replace(/\s+/g,' ').slice(0,100)},true))}}
  hits.replaceChildren(...out)};
const open=()=>{if(dlg.open)return;land();step.hidden=true;show();dlg.showModal();stage();q.focus();q.select()};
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
/* preview player: Spotify's own embed, docked at the bottom. It goes on to the next song when one ends, until it is closed */
if(document.body.dataset.embed==='on'){
  const dock=$('.dock'),frame=$('.frame',dock),next=$('.nx',dock);let ctl,api,now;
  const ready=()=>api||(api=new Promise((ok,no)=>{window.onSpotifyIframeApiReady=ok;const s=document.createElement('script');s.src='https://open.spotify.com/embed/iframe-api/v1';s.onerror=no;document.head.append(s);setTimeout(no,8000)}));
  /* how long each song really played. Sent once per song: when it ends, is changed or closed, or the page is left */
  const meters=[];
  const meter=(place,ended)=>{let slug='',ms=0,at=0,on=false,over=false;
    const tick=()=>{const t=Date.now();if(on)ms+=Math.min(t-at,60000);at=t};
    const flush=full=>{tick();const s=Math.round(ms/1000);ms=0;if(slug&&s>2)send('song_listen',{place,song:slug,value:s,finished:full?'yes':'no'})};
    const m={start:s=>{flush();slug=s;on=false;over=false},flush:()=>flush(),stop:()=>{flush();on=false;slug=''},
      update:e=>{const{isPaused:p,isBuffering:b,position:x=0,duration:d=0}=e.data||{};tick();on=!p&&!b;if(on)over=false;
        /* the end: paused at the last second, or back at the start after a good listen */
        if(p&&!over&&d>0&&ms>3000&&(x>=d-1500||x<500&&ms>20000)){over=true;flush(true);ended?.(slug)}}};
    meters.push(m);return m};
  addEventListener('pagehide',()=>meters.forEach(m=>m.flush()));
  const plainFrame=(box,track,h,title)=>{const i=document.createElement('iframe');i.title=title;i.width='100%';i.height=h;i.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';i.src='https://open.spotify.com/embed/track/'+track;box.replaceChildren(i)};
  const song=slug=>songs.find(s=>s.s===slug);
  const playNext=how=>{const s=song(now?.n);if(!s?.p)return;send('song_next',{place:'player',song:s.s,how});start(s)};
  const dm=meter('player',()=>playNext('auto'));
  const start=async s=>{const uri='spotify:track:'+s.p;now=s;dm.start(s.s);dock.hidden=false;document.body.classList.add('docked');
    $('p',dock).textContent=s.t;$('.full',dock).href=base+s.u;
    const y=$('.ytl',dock);y.hidden=!s.y;y.href='https://www.youtube.com/watch?v='+s.y;
    const n=song(s.n);next.hidden=!n?.p;if(n){next.textContent='Next: '+n.t;next.setAttribute('aria-label','Play the next song, '+n.t)}
    if(ctl){ctl.loadUri(uri);ctl.play();return}
    try{const I=await ready();if(now!==s||dock.hidden)return;const el=document.createElement('div');frame.replaceChildren(el);
      I.createController(el,{uri,width:'100%',height:80},c=>{ctl=c;c.addListener('playback_update',dm.update);c.addListener('ready',()=>c.play())})}
    catch{if(now!==s||dock.hidden)return;plainFrame(frame,s.p,80,'Spotify preview');api=null}};
  document.addEventListener('click',e=>{const a=e.target.closest('a[data-track]');if(!a||e.metaKey||e.ctrlKey)return;const s=song(a.dataset.slug);if(!s?.p)return;e.preventDefault();
    heroes.forEach(c=>c.pause());start(s)});
  next.addEventListener('click',()=>playNext('tap'));
  $('.shut',dock).addEventListener('click',()=>{dm.stop();now=null;ctl?.destroy?.();ctl=null;frame.replaceChildren();dock.hidden=true;document.body.classList.remove('docked')});
  /* the players at the top of a song page */
  const heroes=[];
  $$('[data-sp]').forEach(box=>{const track=box.dataset.sp,slug=$('article[data-song]').dataset.song,title='Spotify preview of '+$('h1').textContent;
    ready().then(I=>{const el=document.createElement('div'),m=meter('page',()=>$('.upnext')?.classList.add('lit'));box.replaceChildren(el);m.start(slug);
      I.createController(el,{uri:'spotify:track:'+track,width:'100%',height:152},c=>{heroes.push(c);c.addListener('playback_update',e=>{m.update(e);if(!e.data?.isPaused&&!dock.hidden)$('.shut',dock).click()});const i=$('iframe',box);if(i)i.title=title})
    }).catch(()=>{api=null;plainFrame(box,track,152,title)})});}
window.MS={send,songs,base,plain};
}

/* the dots down the side of the home page, and the phone menu */
{const follow=()=>{const dots=document.querySelectorAll('.dots a');
if(dots.length&&window.IntersectionObserver){const io=new IntersectionObserver(es=>es.forEach(e=>{const a=document.querySelector(`.dots a[href="#${e.target.id}"]`);if(!a)return;if(e.isIntersecting)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')}),{rootMargin:'-50% 0px -50% 0px'});
  dots.forEach(a=>{const s=document.querySelector(a.hash);if(s)io.observe(s)})}};follow();addEventListener('pagechange',follow);
const menu=document.querySelector('.menu');menu?.addEventListener('click',e=>{if(e.target.closest('a'))menu.open=false});}
