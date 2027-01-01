/* The words on the request panel come apart into stars, drift through the scene behind them, and settle as the next panel.
   WebGL2, no libraries. app.js loads this when the search opens. window.stars: sample(elements) reads where the ink is, run(host, from, to, ms, scene) plays it.
   The scenes themselves are short films (src/scenes/README.md). "galaxy" follows the camera of its film, so its stars ride the same spiral. */
(() => {
const TAU = Math.PI * 2, small = innerWidth < 700, N = small ? 26000 : 46000, FILM = 3;
const canvas = document.createElement('canvas'); canvas.className = 'dust'; canvas.setAttribute('aria-hidden', 'true');
const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, depth: false, powerPreference: 'high-performance' });
if (!gl) return;
const H = '#version 300 es\nprecision highp float;\n', p = gl.createProgram();
for (const [t, s] of [[gl.VERTEX_SHADER, `layout(location=0)in vec4 g;layout(location=1)in vec4 k;layout(location=2)in vec4 ab;layout(location=3)in vec4 ca;layout(location=4)in vec4 cb;
uniform vec3 eye,ex,ey,ez;uniform vec4 fit;uniform vec2 res,roll;uniform float t,T,rot,px,la,lb;uniform int mode;out vec3 col;out float big;
vec2 curl(vec2 p,float s){return vec2(sin(p.y*3.1+s*2.)+.5*sin(p.y*7.3-p.x*2.1+s*3.),cos(p.x*2.7-s*1.7)+.5*cos(p.x*6.1+p.y*3.3+s*2.3));}
void main(){float u=clamp((t-g.w*.15)/.85,0.,1.),up=smoothstep(.0,.46,u),dn=smoothstep(.56,.985,u);up=up*up*(3.-2.*up);
vec2 q;vec3 star;float w=1.;
if(mode==0){float c=cos(rot),s=sin(rot);vec3 v=vec3(c*g.x-s*g.z,g.y,s*g.x+c*g.z)-eye;w=max(dot(v,ez),.1);vec2 a=vec2(dot(v,ex),dot(v,ey))/w/.6;q=vec2(roll.x*a.x-roll.y*a.y,roll.y*a.x+roll.x*a.y)+vec2(-.03,.05);
star=mix(vec3(1.,.76,.46),mix(vec3(1.,.94,.86),vec3(.62,.76,1.),k.x),smoothstep(.1,.45,length(g.xz)));}
else if(mode==1){float r=.12+1.4*pow(k.y,1.15)*(1.-.25*t),a=k.x*6.2832+T*.35/(r+.35)+r*1.6;q=vec2(.161,.659)+vec2(cos(a),sin(a)*.86)*r;star=mix(vec3(.72,.85,1.),vec3(1.,.70,.40),smoothstep(.15,.9,r+.35*(k.w-.5)));}
else{float y=fract(k.y+T*.045*(.4+k.w)),x=mix(.16,-.72,pow(y,.8))+(k.x-.5)*(.34+.5*y)+.05*sin(y*7.+T*1.3);q=vec2(x,mix(-.16,1.05,y));star=mix(vec3(.45,1.,.72),vec3(.68,.5,1.),smoothstep(.45,1.,k.x+.25*y));star=mix(star,vec3(1.),.25);}
vec2 G=q*fit.xy,A=ab.xy,B=ab.zw,asp=vec2(res.y/res.x,1.);
vec2 z=mix(mix(A,G,up),B,dn);float f=sin(3.14159*up)*(1.-dn)+sin(3.14159*dn);z+=curl(z/asp+g.w*.5,T)*asp*f*(.05+.11*k.w);
float free=up*(1.-dn);gl_Position=vec4(z,0.,1.);big=k.z>.86?free:0.;
gl_PointSize=px*mix(1.25,(.65+k.z*k.z*3.4)*(mode==0?clamp(1.8/w,.6,2.):1.),free)*mix(1.,4.2,big)+.6;
float lit=mix(mix(la,.05+k.w*k.w*.22+k.z*.95,up),lb,dn)*smoothstep(0.,.05,t)*(1.-smoothstep(.9,1.,t))*mix(1.,(1.+.35*sin(T*(3.+5.*k.w)+k.w*90.))*(mode==0?mix(.3,1.,smoothstep(.05,.42,length(g.xz))):mode==1?smoothstep(.05,.5,k.y):1.),free);
col=mix(mix(ca.rgb,star,smoothstep(.05,.7,up)),cb.rgb,smoothstep(.3,1.,dn))*lit;}`],
[gl.FRAGMENT_SHADER, `in vec3 col;in float big;out vec4 o;void main(){vec2 c=gl_PointCoord*2.-1.;float d=dot(c,c);if(d>1.)discard;float s=exp(-d*3.2);
if(big>0.){float core=exp(-d*64.)*2.2+exp(-d*7.)*.13,sp=(exp(-abs(c.x)*40.)*exp(-abs(c.y)*4.6)+exp(-abs(c.y)*40.)*exp(-abs(c.x)*4.6))*.36;s=mix(s,(core+sp)*(1.-d),big);}
vec3 l=min(col*s,vec3(1.));o=vec4(l,max(l.r,max(l.g,l.b))*.5);}`]]) { const h = gl.createShader(t); gl.shaderSource(h, H + s); gl.compileShader(h); gl.attachShader(p, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) return console.warn('stars:', gl.getShaderInfoLog(h)); }
gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return console.warn('stars:', gl.getProgramInfoLog(p));
const U = new Proxy({}, { get: (c, n) => c[n] ??= gl.getUniformLocation(p, n) });

/* ---------- the stars, laid out once: x, y, z on the galaxy's disc, then four random numbers ---------- */
const S = new Float32Array(N * 8), R = Math.random, gs = () => Math.sqrt(-2 * Math.log(R() || 1e-6)) * Math.cos(TAU * R());
for (let i = 0; i < N; i++) { let r; do r = -Math.log(1 - R() * .97) * .36; while (r > 1.2 || r < .05);
  const th = R() < .72 ? Math.log(r / .07) / .27 + (R() < .5 ? 0 : Math.PI) + gs() * .3 : R() * TAU; S.set([r * Math.cos(th), gs() * .012, r * Math.sin(th), R(), R(), R(), R() ** 9, R()], i * 8); }
const buf = (d, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use); return b; };
const at = (i, type, stride, off) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, type, type !== gl.FLOAT, stride, off); };
buf(S, gl.STATIC_DRAW); at(0, gl.FLOAT, 32, 0); at(1, gl.FLOAT, 32, 16); buf(N * 24, gl.DYNAMIC_DRAW); at(2, gl.FLOAT, 24, 0); at(3, gl.UNSIGNED_BYTE, 24, 16); at(4, gl.UNSIGNED_BYTE, 24, 20);

/* ---------- where the ink is: words, buttons and pictures, read off the panel ---------- */
const sample = els => { const w = innerWidth, h = innerHeight, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
  const words = (s, r, cs) => { x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; x.fillStyle = cs.color; const m = x.measureText(s), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent; x.fillText(s, r.left, r.top + (r.height - a - d) / 2 + a); };
  for (const root of els) for (const e of [root, ...root.querySelectorAll('*')]) { const r = e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > h) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue;
    if (e.matches('button,input')) { x.beginPath(); x.roundRect(r.left, r.top, r.width, r.height, Math.min(r.height / 2, parseFloat(cs.borderRadius) || 0)); x.fillStyle = cs.backgroundColor; x.globalAlpha = .3; x.fill(); x.globalAlpha = 1; if (parseFloat(cs.borderTopWidth)) { x.strokeStyle = cs.borderTopColor; x.lineWidth = 1.5; x.stroke(); } }
    if (e.matches('img')) try { x.drawImage(e, r.left, r.top, r.width, r.height); } catch {}
    if (e.matches('input')) { const s = e.value || e.placeholder, p = parseFloat(cs.paddingLeft) || 0; words(s, { left: r.left + p, top: r.top, height: r.height }, cs); }
    for (const n of e.childNodes) if (n.nodeType === 3) for (const m of n.data.matchAll(/\S+/g)) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); words(m[0], g.getBoundingClientRect(), cs); } }
  let d; try { d = x.getImageData(0, 0, w, h).data; } catch { return null; }
  const at = [], sum = []; let t = 0; for (let i = 0; i < w * h; i++) { const a = d[i * 4 + 3]; if (a < 30) continue; const l = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) * a / 195075; if (l < .12) continue; t += l; at.push(i); sum.push(t); }
  return { w, h, d, at, sum, t }; };
const pick = s => { const v = Math.random() * s.t; let a = 0, b = s.sum.length - 1; while (a < b) { const m = a + b >> 1; if (s.sum[m] < v) a = m + 1; else b = m; } return s.at[a]; };

let live = 0, fine = 1;
const size = () => { const r = Math.min(devicePixelRatio || 1, small ? 2 : 1.5) * fine; canvas.width = Math.round(innerWidth * r); canvas.height = Math.round(innerHeight * r); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(U.px, r); gl.uniform2f(U.res, canvas.width, canvas.height); };
const frame = (t, T, mode) => {
  const wide = innerWidth > innerHeight, film = wide ? 16 / 9 : 6 / 13, asp = innerWidth / innerHeight, zoom = mode === 0 && wide ? .74 : 1;   // the film fills the screen like object-fit: cover
  gl.uniform4f(U.fit, Math.max(1, film / asp) / film / zoom, Math.max(1, asp / film) / zoom, 0, 0);
  const I = (1 - Math.min(1, T / FILM)) ** 2.6, tilt = .5 + .62 * I, dist = 1.72 + 1.25 * I, ro = -.42 + .35 * I, c = Math.cos(tilt), s = Math.sin(tilt);   // the same camera as src/scenes/galaxy.glsl
  gl.uniform3f(U.eye, 0, s * dist, -c * dist); gl.uniform3f(U.ez, 0, -s, c); gl.uniform3f(U.ex, 1, 0, 0); gl.uniform3f(U.ey, 0, c, s); gl.uniform2f(U.roll, Math.cos(ro), Math.sin(ro)); gl.uniform1f(U.rot, 1.5 * I);
  gl.uniform1i(U.mode, mode); gl.uniform1f(U.t, t); gl.uniform1f(U.T, T); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N); };
const run = (host, from, to, ms, scene) => { if (!from?.t || !to?.t || gl.isContextLost()) return false; const me = ++live, mode = { galaxy: 0, nursery: 1, lights: 2 }[scene] ?? 0; size();
  const d = new ArrayBuffer(N * 24), f = new Float32Array(d), b = new Uint8Array(d);
  for (let i = 0; i < N; i++) { const p = pick(from), q = pick(to); f[i * 6] = (p % from.w + R()) / from.w * 2 - 1; f[i * 6 + 1] = 1 - ((p / from.w | 0) + R()) / from.h * 2; f[i * 6 + 2] = (q % to.w + R()) / to.w * 2 - 1; f[i * 6 + 3] = 1 - ((q / to.w | 0) + R()) / to.h * 2;
    for (let k = 0; k < 4; k++) { b[i * 24 + 16 + k] = from.d[p * 4 + k]; b[i * 24 + 20 + k] = to.d[q * 4 + k]; } }
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); gl.uniform1f(U.la, Math.min(.8, 1.6 * from.t / N)); gl.uniform1f(U.lb, Math.min(.6, 1.3 * to.t / N));
  const t0 = performance.now(); let last = t0, slow = 0; frame(0, 0, mode); host.append(canvas);
  const go = () => { if (me !== live || !canvas.isConnected) return; const now = performance.now(), t = (now - t0) / ms; if (t >= 1) { canvas.remove(); return; }
    if (now - last > 34 && ++slow === 8 && fine > .5) { fine *= .7; size(); } last = now; frame(t, (now - t0) / 1000, mode); requestAnimationFrame(go); };
  requestAnimationFrame(go); return true; };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); delete window.stars; });
gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); size(); frame(.5, 1, 0);   // ready before the first tap
window.stars = { sample, run };
})();
