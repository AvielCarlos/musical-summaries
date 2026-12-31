/* Finds books by what they are about. Loaded the first time someone types in the search box; how it works: src/README.md */
{
const STOP=new Set('a an the of to in on at and or is are was were it its he she his her him they them their who that this with for from as by be s i my me you your about book books story novel song where when what which one movie film films movies tv show'.split(' '));
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u2019']/g,'');
const words=s=>plain(s).split(/[^a-z0-9]+/).filter(w=>w&&!STOP.has(w));
const N=48;let vec,ids,docs,idf;
const id=w=>ids.get(w)??ids.get(w.replace(/(es|s)$/,''))??-1;
const unit=v=>{let n=0;for(const x of v)n+=x*x;n=Math.sqrt(n)||1;return v.map(x=>x/n)};
const mean=ws=>{const v=new Array(N).fill(0);for(const w of ws){const i=id(w);if(i<0)continue;const k=idf(w);for(let d=0;d<N;d++)v[d]+=vec[i*N+d]*k}return unit(v)};
const dot=(i,j)=>{let s=0;for(let d=0;d<N;d++)s+=vec[i*N+d]*vec[j*N+d];return s};
const load=(bin,meta,items)=>{const W=meta.words.split(' ');ids=new Map(W.map((w,i)=>[w,i]));vec=new Float32Array(W.length*N);
  for(let i=0;i<W.length;i++){let n=0;for(let d=0;d<N;d++){const b=bin[i*N/2+(d>>1)],x=((d&1?b&15:b>>4)-8)/7*meta.scale[d];vec[i*N+d]=x;n+=x*x}n=Math.sqrt(n)||1;for(let d=0;d<N;d++)vec[i*N+d]/=n}
  const df=new Map();docs=items.map(x=>{const parts=[x.t,x.k,...(x.p||[])].map(words).filter(p=>p.length),bag=[...new Set(parts.flat().concat(words(x.a+' '+(x.n||''))))];bag.forEach(w=>df.set(w,(df.get(w)||0)+1));return{x,parts,bag}});
  idf=w=>Math.log((docs.length+1)/((df.get(w)||0)+1))+.3;
  for(const d of docs){d.ids=[...new Set(d.bag.map(id).filter(i=>i>=0))];d.set=new Set(d.bag);d.vs=d.parts.map(mean)}};
const search=q=>{const ws=[...new Set(words(q))];if(!ws.length)return[];const v=mean(ws),k=ws.map(idf),sum=k.reduce((a,b)=>a+b,0),qi=ws.map(id);
  return docs.map(d=>{let s=0;ws.forEach((w,n)=>{let m=0;if(d.set.has(w))m=1;else if(qi[n]>=0)for(const j of d.ids){const c=dot(qi[n],j);if(c>m)m=c}s+=k[n]*m*m});
    let p=0;for(const u of d.vs){let c=0;for(let j=0;j<N;j++)c+=u[j]*v[j];if(c>p)p=c}return{x:d.x,r:.5*s/sum+.5*p}}).sort((a,b)=>b.r-a.r)};
const api={load,search,plain};
if(typeof module!=='undefined')module.exports=api;else window.MEANING=api;
}
