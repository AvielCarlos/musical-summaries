/* Reasons to stay and come back: the daily game, a count of real people, and the switch that stops counting. How we judge them: ENGAGEMENT.md */
{
const {send,songs,base,plain}=window.MS||{},$=(s,r=document)=>r.querySelector(s);
const el=(n,c,x)=>{const e=document.createElement(n);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const button=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.addEventListener('click',f);return b};
/* link checkers open pages but never move: the first touch, key or scroll says a person is here */
{const on=['pointerdown','pointermove','touchstart','wheel','keydown'],hi=e=>{if(!e.isTrusted)return;on.forEach(n=>removeEventListener(n,hi));send?.('real_visit')};on.forEach(n=>addEventListener(n,hi,{passive:true}))}
/* About page: stop counting visits from this browser */
{const b=$('[data-nocount]');if(b){const off=()=>{try{return localStorage.getItem('ms-nocount')==='1'}catch{return false}},say=()=>{b.textContent=off()?'Count my visits again':'Stop counting my visits'};
  b.hidden=false;say();b.addEventListener('click',()=>{try{if(off())localStorage.removeItem('ms-nocount');else localStorage.setItem('ms-nocount','1')}catch{}say();location.reload()})}}

/* guess the story: one a day, the same for everyone. Results stay in this browser */
const box=$('[data-game]'),TRIES=4,KEY='ms-game';
/* a story that got away comes back on its own after 1 day. Each time someone gets it, it waits for the next Fibonacci gap, and after the last one it is theirs. Missing it again starts over */
const BACK='ms-back',GAPS=[1,2,3,5,8];
if(box&&songs)fetch(base+'game.json?v='+box.dataset.game).then(r=>{if(!r.ok)throw r.status;return r.json()}).then(G=>{
  const DAY=864e5,[y,m,d]=G.start.split('-').map(Number),t=new Date();
  const today=Math.max(1,Math.round((Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())-Date.UTC(y,m-1,d))/DAY)+1);
  let mem={};try{mem=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
  const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem))}catch{}};
  let back={};try{back=JSON.parse(localStorage.getItem(BACK))||{}}catch{}
  const find=s=>songs.find(x=>x.s===s);
  const wait=(slug,n,won)=>{const o=back[slug];if(!won)back[slug]={n,r:0,due:today+GAPS[0]};else if(o){if(++o.r<GAPS.length)o.due=today+GAPS[o.r];else delete back[slug]}
    try{localStorage.setItem(BACK,JSON.stringify(back))}catch{}return back[slug]};
  const due=()=>Object.keys(back).filter(s=>back[s].due<=today&&find(s)).sort((a,b)=>back[a].due-back[b].due);
  const inDays=n=>n===1?'tomorrow':'in '+n+' days';
  const earlier=()=>{for(let n=today-1;n>Math.max(0,today-G.games.length);n--)if(!mem[n]?.d)return n;return 0};
  const play=(n,focus,again)=>{const [slug,...clues]=G.games[(n-1)%G.games.length],ans=find(slug),st=again?{g:[],w:0,d:0}:mem[n]||(mem[n]={g:[],w:0,d:0});
    const head=el('p','seat',again?'Back again, number '+n:n===today?'Today, number '+n:'Number '+n),pic=el('div','gpic'),list=el('ol','clues'),msg=el('p','gsay'),foot=el('div','gfoot'),side=el('div','gside');msg.setAttribute('role','status');
    pic.style.setProperty('--c',ans.c);if(ans.i){const i=new Image(320,320);i.src=base+'img/'+slug+'-320.webp';i.alt='Blurred cover';pic.append(i)}
    side.append(head,list,msg,foot);box.replaceChildren(pic,side);
    const draw=()=>{pic.dataset.left=st.d?0:TRIES-st.g.length;list.replaceChildren(...clues.slice(0,st.d?4:st.g.length+1).map(c=>el('li','',c)));
      if(st.d){const i=$('img',pic);if(i)i.alt='Cover of '+ans.t;finish();side.append(list)}};
    const turn=g=>{if(st.d)return;if(!st.g.length&&!again)send('game_start',{place:'game',song:slug});st.g.push(g?g.s:'');
      if(g===ans){st.w=1;st.d=1}else if(st.g.length>=TRIES)st.d=1;
      else msg.textContent=!g?'Here is another clue.':'Not '+g.t+(g.f.some(x=>ans.f.includes(x))?', but they share a shelf.':'.')+' Here is another clue.';
      if(st.d){const step=(back[slug]?.r||0)+1;if(again)send('game_back',{place:'game',song:slug,value:step,won:st.w?'yes':'no'});else send('game_done',{place:'game',song:slug,value:st.g.length,won:st.w?'yes':'no'});if(again||!st.w)wait(slug,n,st.w)}keep();draw();if(!st.d)ask(true)};
    const ask=f=>{const form=el('form','gform'),inp=el('input'),opts=el('ul','gopts'),l=el('label','sr','Title or author');inp.id='guess';l.htmlFor='guess';inp.type='text';inp.autocomplete='off';inp.placeholder='Type a title or author';inp.enterKeyHint='go';
      const fit=()=>{const w=plain(inp.value).split(/\s+/).filter(Boolean);return w.length?songs.filter(s=>!st.g.includes(s.s)&&w.every(x=>(' '+plain(s.t+' '+s.a)).includes(' '+x))).slice(0,5):[]};
      const show=()=>{const a=fit();opts.replaceChildren(...a.map(s=>{const li=el('li');li.append(button('',s.t,()=>turn(s)));return li}));if(inp.value.trim().length>2&&!a.length)opts.append(el('li','gnone','Not one of our stories yet. Try another.'))};
      inp.addEventListener('input',show);form.addEventListener('submit',e=>{e.preventDefault();const a=fit();if(a.length)turn(a[0])});
      form.append(l,inp,button('btn line',st.g.length<TRIES-1?'Show another clue':'Show the answer',()=>turn(null)));foot.replaceChildren(form,opts);if(f)inp.focus({preventScroll:true})};
    const finish=()=>{const k=st.g.length;msg.textContent=st.w?(k===1?'You got it on the first clue.':'You got it on clue '+k+'.'):again?'It got away again.':'This one got away.';
      const o=back[slug];if(again||!st.w)msg.textContent+=o?(o.due>today?' It comes back '+inDays(o.due-today)+'.':''):again?' It has come back '+GAPS.length+' times and you know it now.':'';
      const h=el('h3','',ans.t),by=el('p','gby',ans.a),row=el('p','cta');
      if(ans.p){const a=el('a','btn','Hear the song');a.href='https://open.spotify.com/track/'+ans.p;a.dataset.track=ans.p;a.dataset.slug=slug;a.target='_blank';a.rel='noopener';row.append(a)}
      const b=due().filter(s=>s!==slug);if(b.length)row.append(button('btn line',b.length>1?'Try one that got away ('+b.length+')':'Try the one that got away',()=>{play(back[b[0]].n,true,true);box.scrollIntoView({block:'nearest'})}));
      const r=el('a','btn line','Read the story');r.href=base+ans.u;row.append(r);
      const text='Guess the story, number '+n+': '+(st.w?'I got it on clue '+k+' of '+TRIES+'.':'it got away from me.'),link='https://musicalsummaries.com/guess/?utm_source=share&utm_medium=game';
      row.append(button('btn line','Share my result',async e=>{const b=e.currentTarget;send('game_share',{place:'game'});try{if(navigator.share)await navigator.share({text,url:link});else{await navigator.clipboard.writeText(text+' '+link);b.textContent='Copied'}}catch{}}));
      const e=earlier();if(e)row.append(button('btn line','Play an earlier one',()=>{send('game_more',{place:'game'});play(e,true);box.scrollIntoView({block:'nearest'})}));
      const all=Object.values(mem).filter(x=>x.d),won=all.filter(x=>x.w).length;
      foot.replaceChildren(h,by,row,el('p','gnote',(all.length>1?'You have solved '+won+' of '+all.length+'. ':'')+(n===today?'A new story arrives tomorrow.':'')))};
    draw();if(!st.d){ask(focus);if(st.g.length)msg.textContent='Welcome back. You were on clue '+(st.g.length+1)+'.';else if(n===today&&!again&&due().length)msg.textContent='A story that got away is back. You can try it after this one.'}};
  play(today)}).catch(()=>{box.closest('.guess').hidden=true});
}
