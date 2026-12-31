/* The living field behind every page: an open book, the song that winds up out of it, and the record it becomes.
   Drawn in WebGL2 with no libraries. The engine (glowing lines, glass, dust, scroll camera) is atdao.org's assets/field.js.
   Each <section data-cam="…"> names the view the camera holds while it is on screen. data-hue="#rrggbb" on a section, or on
   <body>, colours the book. The staff trembles more while a preview is playing. */
(() => {
const canvas = document.getElementById('field');
if (!canvas) return;
const root = document.documentElement;
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { root.classList.add('no-gl'); return; }

const TAU = Math.PI * 2, TOP = 13.4;
const HUE = [[1,.25,.27],[1,.5,.2],[1,.8,.25],[.2,.88,.58],[.22,.68,1],[.44,.45,1],[.8,.52,1]];   // the seven colours of the spine on atdao.org

/* ---------- geometry ---------- */
const L = [], T = [], N_GROUPS = 16;           // line instances, triangle vertices
const G = { book: 0, turn: 1, words: 2, note: i => 3 + i % 7, record: 10, label: 11, floor: 12, halo: 13, cover: 14, staff: 15 };
const line = (pts, g, w = 1) => {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) L.push(...pts[i], ...pts[i + 1], i / n, (i + 1) / n, g, w);
};
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const tri = (a, b, c, g, ua, ub, uc) => {
  const n = norm(cross(sub(b, a), sub(c, a)));
  T.push(...a, ...n, g, ua, ...b, ...n, g, ub, ...c, ...n, g, uc);
};
const circle = (r, y, g, w, n = 96, cx = 0, cz = 0) =>
  line(Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(i / n * TAU), y, cz + r * Math.sin(i / n * TAU)]), g, w);


/* a page: it leaves the spine steeply and settles outward, as real pages do. th is its angle at the edge, in radians from flat right */
const PW = 2.05, PH = 1.42;
const curve = (th, n = 12) => { const p = [[0, 0]]; let x = 0, y = 0;
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, a = th + (Math.PI / 2 - th) * .72 * (1 - u) ** 2; x += Math.cos(a) * PW / n; y += Math.sin(a) * PW / n; p.push([x, y]); }
  return p; };
function leaf(th, g, w, ug = 1) {
  const c = curve(th), at = (i, z) => [c[i][0], c[i][1], z], n = c.length - 1;
  line(c.map((_, i) => at(i, -PH)), g, w); line(c.map((_, i) => at(i, PH)), g, w); line([at(n, -PH), at(n, 0), at(n, PH)], g, w);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const z = -PH + k * PH / 2, y = z + PH / 2, u = i / n * ug, v = (i + 1) / n * ug;
    tri(at(i, z), at(i, y), at(i + 1, y), g, u, u, v); tri(at(i, z), at(i + 1, y), at(i + 1, z), g, u, v, v); }
  return { c, at, n };
}
const LEAVES = 16;                              // one for each petal of the throat lotus, this project's place on atdao.org
for (let i = 0; i < LEAVES; i++) { const f = i / (LEAVES - 1), s = f < .5 ? -1 : 1, e = Math.abs(f - .5) * 2;   // most pages lie open, a few still stand
  leaf(Math.PI / 2 + s * Math.PI / 2 * (.93 * e ** .62), G.book, e > .9 ? 1.5 : .8, .8); }
leaf(.01, G.turn, 1.1, .8);
for (const s of [-1, 1]) {                      // lines of print on the two open pages
  const c = curve(Math.PI / 2 + s * Math.PI / 2 * .93);
  for (let r = 0; r < 11; r++) { const z = -1.14 + r * .228, end = r === 10 ? 6 : 11 - (r * 7 % 3 === 0 ? 1 : 0);
    line(c.slice(3, end + 1).map(p => [p[0], p[1] + .03, z]), G.words, .55); }
}
{ const b = 1.12, x = PW * 1.04, z = PH * 1.07;    // the cover
  line([[-x, -.02, -z], [0, -.1, -z], [x, -.02, -z], [x, -.02, z], [0, -.1, z], [-x, -.02, z], [-x, -.02, -z]], G.cover, 1.7); line([[0, -.1, -z], [0, -.1, z]], G.cover, b); }

/* the staff: five lines leaving the gutter and winding up to the record */
const TURNS = 2.6, rad = s => .12 + 1.95 * Math.min(1, s * 2.6) ** .8 * (1 - .25 * s), GAP = .2;
const staffAt = (s, o) => { const a = s * TURNS * TAU - 1.2, r = rad(s), g = GAP * Math.min(1, .15 + s * 5) * (s > .9 ? 1 - (s - .9) * 6 : 1); return [r * Math.cos(a), .5 + s * (TOP - .9) + o * g, r * Math.sin(a)]; };
for (let o = -2; o <= 2; o++) line(Array.from({ length: 261 }, (_, i) => staffAt(i / 260, o)), G.staff, .95);
for (let b = 0; b < 9; b++) { const s = .13 + b * .095; line([staffAt(s, -2), staffAt(s, 2)], G.staff, .9); }

/* notes sitting on it, in the seven colours */
const note = (s, o, g, kind) => {
  const p = staffAt(s, o), q = staffAt(s + .002, o), t = norm(sub(q, p)), n = [0, 1, 0], up = o > 0 ? -1 : 1;
  const P = (x, y) => p.map((v, i) => v + t[i] * x + n[i] * y), rim = Array.from({ length: 19 }, (_, i) => { const a = i / 18 * TAU, x = .165 * Math.cos(a), y = .112 * Math.sin(a); return P(x * .92 - y * .4, x * .4 + y * .92); });
  line(rim, g, 1.3); if (kind !== 1) for (let i = 0; i < 18; i++) tri(p, rim[i], rim[i + 1], g, 1, 1.4, 1.4);
  const sx = .15 * up, top = P(sx, .74 * up); line([P(sx, .05 * up), top], g, 1.3);
  if (kind === 2) line(Array.from({ length: 8 }, (_, i) => { const u = i / 7; return P(sx + .24 * Math.sin(u * 2.2), up * (.74 - .42 * u)); }), g, 1.3);
  return top; };
const TUNE = [-2, 0, 1, 2, 1, 0, -1, -1, 0, 1, 1, .5, 0, 2, 1, -1, -2, -1, 0, 1, 2, .5, -.5, -1, 0, 1, 0, -2];
TUNE.forEach((o, i) => { const s = .105 + i * .0285, k = i % 7, beam = k === 1 || k === 4;
  const a = note(s, o, G.note(i), k === 6 ? 1 : k === 3 ? 2 : 0);
  if (beam) { const p = TUNE[i + 1]; if ((o > 0) === (p > 0)) line([a, note(s + .0285, p, G.note(i + 1), 0)], G.note(i), 2.4); } });

/* the record */
for (let k = 0; k < 26; k++) { const r = .98 + k * .072; if (k % 9 !== 8) circle(r, 0, G.record, k % 9 === 0 || k === 25 ? 1.1 : .5, 120); }
circle(.86, .01, G.label, 1.4); circle(.62, .01, G.label, .5); circle(.09, .01, G.label, 1.2, 24);
for (let k = 0; k < 48; k++) { const p = a => [.86 * Math.cos(a), 0, .86 * Math.sin(a)]; tri([0, 0, 0], p(k / 48 * TAU), p((k + 1) / 48 * TAU), G.label, .3, .9, .9); }
for (const a of [.5, .5 + Math.PI]) line(Array.from({ length: 13 }, (_, i) => { const b = a + (i / 12 - .5) * .5; return [.74 * Math.cos(b), .01, .74 * Math.sin(b)]; }), G.label, .7);

/* sound spreading beneath the book */
for (let k = 0; k < 7; k++) circle(2.7 + k * .5 + k * k * .035, 0, G.floor, 1 - k * .1, 128);
for (let k = 0; k < 3; k++) circle(6.9 + k * .16, 0, G.halo, .5, 160);

/* ---------- gl ---------- */
const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
const prog = (v, f) => { const p = gl.createProgram(), h = '#version 300 es\nprecision highp float;\n';
  gl.attachShader(p, sh(gl.VERTEX_SHADER, h + v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, h + f)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u }; };
const HEAD = `uniform mat4 VP; uniform mat4 M[${N_GROUPS}]; uniform vec4 C[${N_GROUPS}]; uniform vec2 off;`;

let bgP, lineP, meshP, dustP, vinylP;
try {
bgP = prog(`void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`,
`uniform vec2 res,at,look;uniform vec3 hue;uniform float dim,real,time;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float cloud(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
/* a night sky far from any city: faint clouds of gas, dark dust, and stars of every size and warmth */
vec3 sky(vec2 q){vec3 c=vec3(.006,.008,.016);vec2 w=q*.8+look*.5;float a=cloud(w+cloud(w*1.7)*.9),b=cloud(w*1.3+9.),band=exp(-pow(q.x*.55+q.y*.8+look.y*.3-.1,2.)*2.2);
c+=band*(vec3(.09,.08,.17)*pow(a,2.)*2.6+vec3(.2,.06,.13)*pow(b,4.)*2.6+vec3(.03,.09,.17)*pow(a*b*2.,3.))*(1.-.75*smoothstep(.45,.75,cloud(w*2.1+4.)));
for(int k=0;k<3;k++){float z=18.+float(k)*21.;vec2 g=(q+look*(.35+.25*float(k)))*z,i=floor(g),e=fract(g)-.5;float r=h(i+float(k)*17.),m=pow(h(i+5.),14.);if(r<.66)continue;vec2 s=(vec2(h(i+1.3),h(i+2.7))-.5)*.7;
float d=length(e-s)*res.y/z*.5,t=.8+.2*sin(time*(1.+3.*r)+r*60.);vec3 k2=mix(vec3(1.,.8,.6),vec3(.7,.82,1.),h(i+8.));c+=k2*t*(exp(-d*d/(res.y*.0007+m*1.5))*(.05+.2*h(i+6.)*h(i+6.)+1.6*m)+m*.12*exp(-d/(res.y*.004)));}
return c;}
void main(){vec2 p=(gl_FragCoord.xy/res*2.-1.);vec2 q=(p-at)*vec2(res.x/res.y,1.);float d=length(q);
vec3 deep=hue*.045+vec3(.012,.011,.02);vec3 c=deep+hue*(.2*exp(-d*d*1.1)+.06*exp(-d*.9))*dim;
c*=1.-.35*smoothstep(.6,1.9,length(p));if(real>.004)c=mix(c,sky(p*vec2(res.x/res.y,1.))*(1.-.3*smoothstep(.9,2.,length(p))),real);o=vec4(c+(h(gl_FragCoord.xy)-.5)/160.,1.);}`);

lineP = prog(`layout(location=0)in vec2 q;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in vec2 t;layout(location=4)in vec2 g;
${HEAD}uniform vec2 res;uniform float px,time,play;out float d;out float w;out float gw;out float vt;out vec4 col;flat out float gi;
vec3 sing(vec3 p){float s=sin(p.y*3.1+time*2.3)*sin(p.y*17.-time*(9.+4.*play));p.xz*=1.+s*(.012+.06*play);return p;}
void main(){int i=int(g.x);vec3 a1=i==15?sing(a):a,b1=i==15?sing(b):b;vec4 A=VP*M[i]*vec4(a1,1.),B=VP*M[i]*vec4(b1,1.);float n=.15;
if(A.w<n&&B.w<n){gl_Position=vec4(2.,2.,2.,1.);return;}
if(A.w<n)A=mix(A,B,(n-A.w)/(B.w-A.w));if(B.w<n)B=mix(B,A,(n-B.w)/(A.w-B.w));
vec2 sa=A.xy/A.w*res,sb=B.xy/B.w*res,dir=sb-sa;float l=length(dir);dir=l>1e-4?dir/l:vec2(1.,0.);
vec4 P=mix(A,B,q.x);float k=clamp(9./P.w,.35,2.2);w=g.y*px*k*.62;gw=px*(3.+5.*k)*(.55+.45*g.y);float r=w+gw*1.6;d=q.y*r;
P.xy+=vec2(-dir.y,dir.x)*q.y*r/res*2.*P.w*.5;P.xy+=off*P.w;gl_Position=P;vt=mix(t.x,t.y,q.x);gi=g.x;
col=C[i];col.a*=smoothstep(.2,1.6,P.w)*mix(1.,.2,smoothstep(16.,60.,P.w));}`,
`in float d,w,gw,vt;in vec4 col;flat in float gi;uniform float time;out vec4 o;
void main(){float x=abs(d),core=1.-smoothstep(max(w-.7,0.),w+.7,x),glow=exp(-x*x/(gw*gw))*.16;
float k=gi>14.5?5.:1.;float pulse=pow(.5+.5*cos(6.2832*(vt*k-time*(k>2.?.32:.09))),k>2.?18.:8.);
float e=.5+pulse*(k>2.?2.6:.75);o=vec4((mix(col.rgb,vec3(1.),core*(.16+.4*pulse))*core*.72+col.rgb*glow)*e*col.a,1.);}`);

meshP = prog(`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 g;${HEAD}uniform vec3 eye;out vec3 vn;out vec3 ve;out float u;out vec4 col;flat out float sp;
void main(){int i=int(g.x);sp=i>2&&i<10?.3:.05;vec4 W=M[i]*vec4(p,1.);vn=mat3(M[i])*n;ve=eye-W.xyz;u=g.y;vec4 P=VP*W;P.xy+=off*P.w;gl_Position=P;col=C[i];
col.a*=smoothstep(.3,2.,P.w)*mix(1.,.2,smoothstep(16.,60.,P.w));}`,
`in vec3 vn,ve;in float u;in vec4 col;flat in float sp;out vec4 o;void main(){vec3 v=normalize(ve),n=normalize(vn);float f=abs(dot(n,v)),rim=pow(1.-f,2.4);
vec3 l=normalize(vec3(.4,.85,.3));float s=pow(abs(dot(n,normalize(l+v))),40.);
o=vec4((col.rgb*(.035+.2*rim+.13*u*u*u)+vec3(1.,.96,.9)*s*sp)*col.a,1.);}`);

/* the record as pressed vinyl: black, with fine grooves that catch each light as a narrow fan, darker gaps between tracks, and a paper label */
vinylP = prog(`uniform mat4 VP,M;uniform vec2 off;out vec2 q;out vec3 wp;void main(){q=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*2.95;vec4 W=M*vec4(q.x,0.,q.y,1.);wp=W.xyz;vec4 P=VP*W;P.xy+=off*P.w;gl_Position=P;}`,
`in vec2 q;in vec3 wp;uniform vec3 eye,hue;uniform mat4 M;uniform float a,time;out vec4 o;
float h(float x){return fract(sin(x*127.1)*43758.5453);}
void main(){float r=length(q),px=fwidth(r)+1e-5;if(r>2.9+px)discard;vec3 V=normalize(eye-wp),T=normalize(mat3(M)*vec3(-q.y,0.,q.x)),R=normalize(mat3(M)*vec3(q.x,0.,q.y)),N=vec3(0.,V.y<0.?-1.:1.,0.);
float gap=0.;for(int i=1;i<6;i++){float g=1.06+float(i)*.31+h(float(i))*.09;gap=max(gap,1.-smoothstep(.008,.02+px,abs(r-g)));}
float rim=smoothstep(2.8,2.86,r),dead=1.-smoothstep(1.04,1.1,r),flat_=max(max(gap,rim),dead);
float band=floor(r*46.),loud=.55+.45*h(band),fine=mix(sin(r*620.),0.,smoothstep(.002,.009,px));
vec3 c=vec3(.008,.008,.011);
for(int i=0;i<4;i++){vec3 L=normalize(i==0?vec3(.5,.62,.6):i==1?vec3(-.75,.5,-.3):i==2?vec3(.1,.45,-.9):vec3(-.35,.8,.75)),I=i==0?vec3(1.,.93,.82)*1.15:i==1?mix(hue,vec3(.6,.75,1.),.5)*.8:i==2?vec3(.75,.45,1.)*.55:vec3(1.,.55,.4)*.35;L.y*=N.y;
vec3 H=normalize(L+V);float th=dot(H,T),rh=dot(H,R),fan=exp(-th*th*230.)*(.35+.65*exp(-rh*rh*2.2)),wide=exp(-th*th*26.)*.09;
vec3 split=.86+.14*cos(6.2832*(rh*3.2+r*.35+vec3(0.,.33,.67)));
c+=I*(fan*loud*(1.+.35*fine)*split*1.05+wide*loud*1.5)*(1.-flat_)+I*pow(max(dot(H,N),0.),420.)*flat_*1.1;}
float fr=pow(1.-abs(dot(N,V)),4.);c+=mix(vec3(.12,.15,.26),hue*.3,.4)*fr*.8;c+=vec3(.9,.95,1.)*(1.-smoothstep(0.,.012+px,abs(r-2.875)))*.16;
if(r<.9){float e=1.-smoothstep(.88-px,.88+px,r);float an=atan(q.y,q.x),paper=.94+.06*h(floor(q.x*90.)+floor(q.y*90.)*91.);vec3 l=mix(hue*.55+.1,vec3(.93,.87,.76),step(.52,r)*step(r,.8))*paper;
l=mix(l,vec3(.12,.08,.1),(1.-smoothstep(.004,.008+px,abs(r-.52)))+(1.-smoothstep(.004,.008+px,abs(r-.8))));
float txt=step(.35,h(floor(an*26.)))*step(abs(r-.66),.035)*step(cos(an*2.),.35);l=mix(l,vec3(.2,.13,.16),txt*.75);
vec3 H=normalize(normalize(vec3(.5,.62*N.y,.6))+V);l*=.42+.75*max(dot(N,normalize(vec3(.5,.62*N.y,.6))),0.)*.7;l+=pow(max(dot(H,N),0.),40.)*.1;c=mix(c,l,e);}
float al=1.-smoothstep(2.9-px,2.9+px,r);al*=smoothstep(.055-px,.055+px,r);o=vec4(c/(1.+c*.35)*al,al)*a;}`);

dustP = prog(`layout(location=0)in vec4 p;uniform mat4 VP;uniform vec2 off;uniform float time,px,sp;out float a;out float m;
void main(){vec3 q=p.xyz;float lo=-5.,h=31.;q.y=lo+mod(q.y-lo+time*(.05+.14*p.w),h);float r=time*.03*(.4+p.w);q.xz=mat2(cos(r),-sin(r),sin(r),cos(r))*q.xz;
vec4 P=VP*vec4(q,1.);float w=P.w;P.xy+=off*w;gl_Position=P;gl_PointSize=clamp(px*(1.+p.w*2.)*13./w,1.,11.*px);m=(q.y+1.)/20.;
a=smoothstep(.6,3.,w)*(1.-smoothstep(16.,44.,w))*(.35+.65*sin(time*(.3+p.w)+p.x*9.)*.5+.3);}`,
`in float a,m;uniform vec3 H[7];uniform float dim;out vec4 o;void main(){vec2 c=gl_PointCoord*2.-1.;float d=dot(c,c);if(d>1.)discard;
float x=clamp(m,0.,.999)*6.;int i=int(x);vec3 h=mix(H[i],H[min(i+1,6)],fract(x));o=vec4(mix(h,vec3(1.),.35)*exp(-d*3.5)*a*.55*dim,1.);}`);
} catch (err) { console.warn('field:', err.message); root.classList.add('no-gl'); return; }

const buf = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
const vao = (setup) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); setup(); gl.bindVertexArray(null); return v; };
const attr = (loc, size, stride, at, div) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, at * 4); if (div) gl.vertexAttribDivisor(loc, 1); };
const lineV = vao(() => { buf([0,-1, 1,-1, 0,1, 1,1]); attr(0, 2, 2, 0); buf(L); attr(1, 3, 10, 0, 1); attr(2, 3, 10, 3, 1); attr(3, 2, 10, 6, 1); attr(4, 2, 10, 8, 1); });
const meshV = vao(() => { buf(T); attr(0, 3, 8, 0); attr(1, 3, 8, 3); attr(2, 2, 8, 6); });
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const DUST = 900, dustV = vao(() => { buf(Array.from({ length: DUST }, () => { const a = rnd() * TAU, r = 1 + 11 * Math.sqrt(rnd()); return [r * Math.cos(a), rnd() * 31 - 5, r * Math.sin(a), rnd()]; }).flat()); attr(0, 4, 4, 0); });
const nLines = L.length / 10, nTris = T.length / 8;

/* ---------- camera views ---------- */
/* y, d: where it looks and from how far; up: how far it sits above the middle on tall screens. x: which side the figure stands on. b, s, r, f: how bright book, staff, record and floor are */
const VIEWS = {
  hero:   { y: 3.35, d: 17.5, pitch: .3, yaw: -.42, roll: -.13, x: .43, b: 1.05, s: 1, r: .8, f: .55, up: 1.02, ty: 1.75, td: 13.2 },
  page:   { y: 3.35, d: 17.5, pitch: .3, yaw: -.42, roll: -.13, x: .47, b: .95, s: .85, r: .8, f: .5, up: 1.1, ty: 1.2, td: 15, q: .42 },
  song:   { y: 2.5, d: 14.2, pitch: .3, yaw: .42, roll: .06, x: .46, b: 1.1, s: .95, r: .7, f: .55, up: .7, ty: 2.2, td: 13, q: .7 },
  book:   { y: 1.1, d: 11, pitch: .5, yaw: .62, roll: 0, x: .5, b: 1, s: .75, r: .4, f: .5, up: .25, q: .5 },
  staff:  { y: 6.6, d: 12.4, pitch: .1, yaw: 2.2, roll: .1, x: .5, b: .5, s: .85, r: .5, f: .25, up: 0, q: .5 },
  climb:  { y: 10, d: 12.6, pitch: -.12, yaw: 3.6, roll: -.08, x: -.5, b: .3, s: .8, r: .9, f: .2, up: 0 },
  above:  { y: TOP, d: 12, pitch: 1.5, yaw: 4.6, roll: 0, x: 0, b: .1, s: .1, r: 1.35, f: .1, up: 0 },
  side:   { y: TOP, d: 11, pitch: .62, yaw: 5.2, roll: 0, x: .5, b: .1, s: .35, r: 1.2, f: .1, up: 0, q: .6 },
  all:    { y: 6, d: 27, pitch: .14, yaw: 5.9, roll: 0, x: .5, b: .9, s: .85, r: .9, f: .5, up: 0 },
  rest:   { y: .3, d: 14.5, pitch: .72, yaw: 6.7, roll: 0, x: 0, b: .55, s: .35, r: .2, f: .7, up: 0 },
  style:  { y: 12.1, d: 9.5, pitch: .5, yaw: 8.2, roll: .1, x: .3, b: .1, s: 1, r: 1.5, f: .1, up: .25, ty: 11.6, td: 9, z: 1 } };   // choosing a music style: up at the record, where the notes arrive
for (const v of Object.values(VIEWS)) { v.ty ??= v.y; v.td ??= v.d; v.q ??= 1; v.z ??= 0; }   // ty, td: the same for tall screens, q: how much of the light stays there, behind the words
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), paint = () => rgb(document.body.dataset.hue || '#57b9ff');
let page, sections, dimAll;
const scan = () => { page = paint(); dimAll = +(document.body.dataset.dim || 1); sections = [...document.querySelectorAll('[data-cam]')].map(el => ({ el, v: { ...VIEWS[el.dataset.cam], h: el.dataset.hue ? rgb(el.dataset.hue) : page } })); };
scan(); addEventListener('pagechange', () => { scan(); measure(); kick(); });   // the packed preview swaps pages in place
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
let marks = [];
/* tall sections hold their view until near their end */
const measure = () => { marks = sections.map(s => { const r = s.el.getBoundingClientRect(), t = r.top + scrollY, h = innerHeight / 2; return r.height > innerHeight ? [t + h, t + r.height - h] : [t + r.height / 2, t + r.height / 2]; }); };
/* the search asks for a view of its own while a style is chosen. The flight there hurries everything along: the staff winds, the record spins, the stars stream */
let held = null, rush = 0;
addEventListener('fieldview', e => { const v = VIEWS[e.detail] || null; if (!v === !held) return; held = v; if (!calm.matches && !paused) rush = 1; kick(); });
function target() {
  if (held) return { ...held, h: page };
  const y = scrollY + innerHeight / 2; let i = 0;
  if (!marks.length) return { ...VIEWS.rest, h: page };
  while (i < marks.length - 1 && y > marks[i + 1][0]) i++;
  const j = Math.min(i + 1, marks.length - 1), raw = j === i ? 0 : Math.min(1, Math.max(0, (y - marks[i][1]) / Math.max(1, marks[j][0] - marks[i][1])));
  const t = ease(Math.min(1, Math.max(0, (raw - .1) / .8))), a = sections[i].v, b = sections[j].v, o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, n) => lerp(v, b[k][n], t)) : lerp(a[k], b[k], t);
  return o;
}

/* ---------- maths ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; };
const model = (y, ry, rx, s) => { const c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rx), f = Math.sin(rx);
  return [c*s, 0, -d*s, 0, d*f*s, e*s, c*f*s, 0, d*e*s, -f*s, c*e*s, 0, 0, y, 0, 1]; };
function viewProj(c, aspect) {
  const cp = Math.cos(c.pitch), eye = [c.d*cp*Math.sin(c.yaw), c.y + c.d*Math.sin(c.pitch), c.d*cp*Math.cos(c.yaw)];
  const f = norm(sub([0, c.y, 0], eye)); let r = norm([-f[2], 0, f[0]]); let u = cross(r, f);
  const k = Math.cos(c.roll), s = Math.sin(c.roll); [r, u] = [r.map((v, i) => v*k + u[i]*s), u.map((v, i) => v*k - r[i]*s)];
  const V = [r[0],u[0],-f[0],0, r[1],u[1],-f[1],0, r[2],u[2],-f[2],0, -dot(r,eye),-dot(u,eye),dot(f,eye),1];
  const t = 1 / Math.tan(.31), n = .1, z = 90;
  return { eye, vp: mul([t/aspect,0,0,0, 0,t,0,0, 0,0,(z+n)/(n-z),-1, 0,0,2*z*n/(n-z),0], V) };
}

/* ---------- loop ---------- */
let scale = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.6 : 1.75), W = 0, H = 0, cur = null, clock = 40, play = 0, last = 0, slow = 0, px = 0, py = 0, mx = 0, my = 0, raf = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let paused = calm.matches; try { const s = localStorage.getItem('motion'); if (s) paused = s === 'off'; } catch {}
const size = () => { W = canvas.width = Math.round(canvas.clientWidth * scale); H = canvas.height = Math.round(canvas.clientHeight * scale); measure(); };

function draw() {
  const aspect = W / H, tall = aspect < .95, c = { ...cur };
  if (tall) { c.y = c.ty; c.d = c.td * Math.max(1, (c.d > 13 ? .7 : .8) / aspect); c.x = 0; }
  c.yaw += px * .16; c.pitch += py * .08;
  const { eye, vp } = viewProj(c, aspect), offX = c.x, offY = tall ? .5 * cur.up : 0;
  const M = [], C = [], put = (g, m, rgb, a) => { M[g] = m; C[g] = [...rgb, a * dimAll * (tall ? cur.q : 1)]; };
  const h = cur.h, pale = h.map(v => v * .5 + .5), sway = .42 * Math.sin(clock * .13), rise = 1 + .012 * Math.sin(clock * .8), book = model(0, sway, 0, rise);
  put(G.book, book, h, cur.b * .62); put(G.cover, book, h, cur.b); put(G.words, book, pale, cur.b * .8);
  { const t = (clock % 11) / 4.2, on = t < 1 ? Math.sin(Math.PI * t) ** .5 : 0, a = ease(Math.min(1, t)) * Math.PI * .97, cs = Math.cos(a), sn = Math.sin(a), cy = Math.cos(sway), sy = Math.sin(sway);   // a page turns
    put(G.turn, [cs * cy, sn, -cs * sy, 0, -sn * cy, cs, sn * sy, 0, sy, 0, cy, 0, 0, .02, 0, 1], pale, cur.b * on); }
  const wind = clock * .1;
  put(G.staff, model(0, wind, 0, 1), [.95, .87, .74], cur.s * .62);
  for (let i = 0; i < 7; i++) put(G.note(i), model(.035 * Math.sin(clock * 1.7 + i * 1.9) * (1 + 2.2 * play), wind, 0, 1), HUE[i].map((v, k) => lerp(v * .8 + .2, [1, .74, .4][k], cur.z * .8)), cur.s * 1.25);
  put(G.record, model(TOP, -clock * .6, 0, 1), pale, cur.r * .5 * (1 - cur.z)); put(G.label, model(TOP, -clock * .6, 0, 1), h, cur.r * (1 - cur.z));
  put(G.floor, model(-.75, 0, 0, 1 + .02 * Math.sin(clock * .7)), h.map((v, i) => lerp(v, [1, .72, .5][i], .35)), cur.f); put(G.halo, model(-.75, 0, 0, 1 + .05 * Math.sin(clock * .5)), [1, .8, .6], cur.f * .6);
  const ms = new Float32Array(M.flatMap(m => [...m])), cs = new Float32Array(C.flat()), glow = h.map((v, i) => lerp(v, [.42, .3, .72][i], .4));

  gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
  gl.useProgram(bgP.p); gl.uniform2f(bgP.u.res, W, H); gl.uniform2f(bgP.u.at, offX, offY); gl.uniform3fv(bgP.u.hue, glow); gl.uniform1f(bgP.u.dim, dimAll); gl.uniform1f(bgP.u.real, cur.z); gl.uniform1f(bgP.u.time, clock); gl.uniform2f(bgP.u.look, c.yaw * .55, -c.pitch + c.y * .05); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  for (const [P, v] of [[meshP, meshV], [lineP, lineV]]) {
    gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.VP, false, vp); gl.uniformMatrix4fv(P.u.M, false, ms); gl.uniform4fv(P.u.C, cs); gl.uniform2f(P.u.off, offX, offY); gl.bindVertexArray(v);
    if (P === meshP) { gl.uniform3fv(P.u.eye, eye); gl.drawArrays(gl.TRIANGLES, 0, nTris); }
    else { gl.uniform2f(P.u.res, W, H); gl.uniform1f(P.u.px, scale); gl.uniform1f(P.u.time, clock); gl.uniform1f(P.u.play, play); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nLines); }
  }
  if (cur.z > .01) { const P = vinylP; gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P.p); gl.bindVertexArray(null); gl.uniformMatrix4fv(P.u.VP, false, vp); gl.uniformMatrix4fv(P.u.M, false, model(TOP, -clock * .6, .012, 1)); gl.uniform2f(P.u.off, offX, offY);
    gl.uniform3fv(P.u.eye, eye); gl.uniform3fv(P.u.hue, h); gl.uniform1f(P.u.a, Math.min(1, cur.z * 1.4)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE); }
  gl.useProgram(dustP.p); gl.uniformMatrix4fv(dustP.u.VP, false, vp); gl.uniform2f(dustP.u.off, offX, offY); gl.uniform1f(dustP.u.time, clock); gl.uniform1f(dustP.u.px, scale); gl.uniform1f(dustP.u.dim, dimAll * (1 - .7 * cur.z)); gl.uniform3fv(dustP.u.H, HUE.flat());
  gl.bindVertexArray(dustV); gl.drawArrays(gl.POINTS, 0, DUST);
}
function frame(now) {
  raf = 0;
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  const goal = target(); if (!goal) return;
  if (!cur) cur = goal;
  const k = calm.matches ? 1 : 1 - Math.exp(-dt * (rush > .02 ? 2.6 : 5.5)); let move = 0;
  for (const key in goal) if (Array.isArray(goal[key])) cur[key] = cur[key].map((v, i) => lerp(v, goal[key][i], k));
    else { move += Math.abs(goal[key] - cur[key]); cur[key] = lerp(cur[key], goal[key], k); }
  if (!paused) { px = lerp(px, mx, k * .4); py = lerp(py, my, k * .4); rush *= Math.exp(-dt * 1.5); clock += dt * (1 + 9 * rush); play = lerp(play, document.body.classList.contains('docked') ? 1 : 0, k * .3); }
  draw();
  if (!paused && dt > .034) { if (++slow > 40 && scale > .8) { scale *= .8; slow = 0; size(); } } else slow = Math.max(0, slow - .5);
  if (!paused || move > .002) kick();
}
const kick = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.add('no-gl'); });
addEventListener('resize', () => { size(); kick(); });
addEventListener('scroll', kick, { passive: true });
addEventListener('load', () => { measure(); kick(); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); });
new ResizeObserver(measure).observe(document.body);
document.querySelectorAll('[data-motion]').forEach(b => {
  const label = () => { b.textContent = paused ? 'Play motion' : 'Pause motion'; b.setAttribute('aria-pressed', paused); };
  b.addEventListener('click', () => { paused = !paused; try { localStorage.setItem('motion', paused ? 'off' : 'on'); } catch {} label(); last = performance.now(); kick(); });
  b.hidden = false; label();
});
size(); kick(); root.classList.add('gl');
})();
