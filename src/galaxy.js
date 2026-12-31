/* The shift between the two steps of a request: the words on the panel come apart into stars, gather into a spiral galaxy, and settle as the next panel.
   The galaxy is modelled on real ones: an old, warm bulge, young blue stars along two arms, pink hydrogen clouds, and brown dust lanes that dim what is behind them.
   WebGL2, no libraries. app.js loads this when the search opens. window.galaxy: sample(elements) reads where the ink is, run(host, from, to, ms) plays it. */
(() => {
const TAU = Math.PI * 2, PITCH = .3, R0 = .075, small = innerWidth < 700, N = small ? 34000 : 64000;
const canvas = document.createElement('canvas'); canvas.className = 'dust'; canvas.setAttribute('aria-hidden', 'true');
const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
if (!gl) return;
const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
const H = '#version 300 es\nprecision highp float;precision highp sampler2D;\n';
const prog = (v, f) => { const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, H + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
const FULL = 'out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}';
let gasP, starP, blurP, outP;
try {
/* light through the disc, front to back: gas shines, dust takes light away */
gasP = prog(FULL, `in vec2 uv;out vec4 o;uniform sampler2D nz;uniform vec3 eye,ex,ey,ez;uniform vec2 at;uniform float asp,rot,amt;
const float P=${PITCH},R0=${R0};
void main(){vec2 q=(uv*2.-1.-at)*vec2(asp,1.)*.32;vec3 d=normalize(ez+ex*q.x+ey*q.y);
const float h=.15;float ta=(-h-eye.y)/d.y,tb=(h-eye.y)/d.y;if(ta>tb){float k=ta;ta=tb;tb=k;}ta=max(ta,0.);
vec3 L=vec3(0.),T=vec3(1.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
if(tb>0.){float ds=min(tb-ta,1.2)/18.;for(int i=0;i<18;i++){vec3 p=eye+d*(ta+(float(i)+j)*ds);float r=length(p.xz);if(r>1.35)continue;
float th=atan(p.z,p.x),ph=th-log(max(r,.02)/R0)/P-rot;float c=cos(-rot),s=sin(-rot);vec2 g=mat2(c,s,-s,c)*p.xz;
vec4 n1=texture(nz,g*.42),n2=texture(nz,g*1.35+n1.xy*.16),n3=texture(nz,g*3.7+n2.zw*.12);
float cl=n1.x*.45+n2.y*.35+n3.z*.2;ph+=(n1.y-.5)*1.1+(n2.x-.5)*.5;
float a2=pow(.5+.5*cos(2.*ph),2.6),a4=pow(.5+.5*cos(4.*ph+1.4),4.);
float edge=smoothstep(1.28,.55,r),disc=exp(-r/.36)*edge,y=abs(p.y),thin=exp(-y/(.012+.02*r)),mid=exp(-y/.05);
float arm=(a2*1.15+a4*.22)*smoothstep(.05,.2,r);
float gas=disc*thin*(arm*(.25+2.6*pow(cl,2.2)*2.)+.16);
vec3 blue=mix(vec3(.55,.68,1.),vec3(.34,.5,1.),smoothstep(.15,.8,r)),old=vec3(1.,.74,.45);
vec3 em=blue*gas*7.5*smoothstep(.04,.34,r)+old*disc*mid*1.05;
float hii=smoothstep(.6,.76,n3.x*.55+n2.w*.5)*a2*disc*thin*smoothstep(.12,.26,r);em+=vec3(1.,.2,.36)*hii*11.;
float bu=length(p*vec3(1.,1.45,1.));em+=vec3(1.,.8,.55)*(3.2*exp(-bu/.04)+1.15*exp(-bu/.13));
float lane=pow(.5+.5*cos(2.*ph-.95),5.)*smoothstep(.07,.16,r)*edge,du=thin*(lane*(.6+3.*n2.z*n2.z*2.)+.55*pow(n3.y,3.)*arm)*(.5+.9*exp(-r/.5));
L+=T*em*ds;T*=exp(-du*ds*vec3(15.,22.,33.));}}
o=vec4(L*amt*1.75,(1.-dot(T,vec3(.333)))*amt);}`);

starP = prog(`layout(location=0)in vec4 g;layout(location=1)in vec4 k;layout(location=2)in vec4 ab;layout(location=3)in vec4 ca;layout(location=4)in vec4 cb;
uniform mat3 cam;uniform vec3 eye;uniform vec2 at,res;uniform float t,rot,px,la,lb,T,few;out vec3 col;out float big;
vec2 curl(vec2 p,float s){return vec2(sin(p.y*3.1+s*2.)+.5*sin(p.y*7.3-p.x*2.1+s*3.),cos(p.x*2.7-s*1.7)+.5*cos(p.x*6.1+p.y*3.3+s*2.3));}
void main(){float u=clamp((t-g.w*.13)/.87,0.,1.);float up=smoothstep(.02,.44,u),dn=smoothstep(.58,.985,u);up=up*up*(3.-2.*up);
float c=cos(rot),s=sin(rot);vec3 p=vec3(g.x*c-g.z*s,g.y,g.x*s+g.z*c);vec3 v=cam*(p-eye);float w=max(v.z,.08);vec2 G=v.xy/w/.32/vec2(res.x/res.y,1.)+at;
vec2 A=ab.xy,B=ab.zw,asp=vec2(res.y/res.x,1.);
vec2 q=mix(mix(A,G,up),B,dn);float f=sin(3.14159*up)*(1.-dn)+sin(3.14159*dn);q+=curl(q/asp+g.w*.5,T)*asp*f*(.07+.13*k.w);
float free=up*(1.-dn);gl_Position=vec4(q,0.,1.);
float tw=1.+.25*sin(T*7.*(.4+k.w)+k.w*90.);
float sz=mix(1.25,(.75+k.z*k.z*5.2)*clamp(2.5/w,.6,2.2),free);big=k.z>.8?free:0.;gl_PointSize=px*sz*(big>0.?mix(1.,4.6,big):1.)+.6;
vec3 star=mix(vec3(1.,.72,.44),mix(vec3(1.,.95,.88),vec3(.58,.72,1.),clamp(k.x*2.-1.,0.,1.)),clamp(k.x*2.,0.,1.));star=mix(star,vec3(1.,.3,.46),k.y);
float lit=mix(mix(la,(.2+k.w*k.w*.3+k.z*1.9)*mix(.3,1.,smoothstep(.0,.42,length(g.xz)))*few,up),lb,dn);
float seen=smoothstep(0.,.05,t)*(1.-smoothstep(.9,1.,t));
col=mix(mix(ca.rgb,star,smoothstep(.05,.7,up)),cb.rgb,smoothstep(.3,1.,dn))*lit*seen*mix(1.,tw,free);}`,
`in vec3 col;in float big;out vec4 o;void main(){vec2 c=gl_PointCoord*2.-1.;float d=dot(c,c);if(d>1.)discard;
float s=exp(-d*3.2);if(big>0.){float core=exp(-d*70.)*2.4+exp(-d*9.)*.1;float sp=(exp(-abs(c.x)*42.)*exp(-abs(c.y)*4.5)+exp(-abs(c.y)*42.)*exp(-abs(c.x)*4.5))*.42;s=mix(s,(core+sp)*(1.-d),big);}
o=vec4(col*s,0.);}`);
blurP = prog(FULL, `in vec2 uv;out vec4 o;uniform sampler2D s;uniform vec2 d;uniform float cut;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);c+=max(texture(s,uv+d*float(i)).rgb-cut,0.)*g;w+=g;}o=vec4(c/w,1.);}`);
outP = prog(FULL, `in vec2 uv;out vec4 o;uniform sampler2D s,b1,b2;
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 a=texture(s,uv);vec3 c=a.rgb+texture(b1,uv).rgb*.38+texture(b2,uv).rgb*.42;c=aces(c*.82);float l=max(c.r,max(c.g,c.b));o=vec4(c,clamp(a.a*.85+l*.55,0.,1.));}`);
} catch (e) { console.warn('galaxy:', e.message); return; }

/* ---------- the stars, laid out once ---------- */
let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, gs = () => Math.sqrt(-2 * Math.log(rnd() || 1e-6)) * Math.cos(TAU * rnd());
const S = new Float32Array(N * 8);
for (let i = 0; i < N; i++) { const kind = rnd(); let r, th, y, temp, pink = 0;
  if (kind < .13) { r = Math.abs(gs()) * .085; th = rnd() * TAU; y = gs() * .045 * Math.exp(-r * 5); temp = .08 + .25 * rnd(); }
  else { do r = -Math.log(1 - rnd() * .97) * .34; while (r > 1.25 || r < .04); y = gs() * (.008 + .012 * r);
    const inArm = rnd() < .74; th = inArm ? Math.log(r / R0) / PITCH + (rnd() < .5 ? 0 : Math.PI) + gs() * (.2 + .16 * rnd()) : rnd() * TAU;
    temp = inArm ? .5 + .5 * Math.min(1, r * 1.3) * rnd() ** .5 : .2 + .45 * rnd(); if (inArm && r > .15 && rnd() < .025) pink = .8; }
  S.set([r * Math.cos(th), y, r * Math.sin(th), rnd(), temp, pink, rnd() ** 9, rnd()], i * 8); }
const buf = (d, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use); return b; };
const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(S, gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
const spots = buf(N * 24, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 24, 20);
const none = gl.createVertexArray();
/* cloud noise that tiles, four different layers */
const noise = (() => { const Z = 256, d = new Uint8Array(Z * Z * 4);
  for (let c = 0; c < 4; c++) { const f = new Float32Array(Z * Z); let lo = 9, hi = -9;
    for (let o = 0, n = 4, a = 1; o < 6; o++, n *= 2, a *= .55) { const g = Float32Array.from({ length: n * n }, rnd), k = n / Z;
      for (let y = 0; y < Z; y++) { const Y = y * k, y0 = Y | 0, y1 = (y0 + 1) % n; let v = Y - y0; v = v * v * (3 - 2 * v);
        for (let x = 0; x < Z; x++) { const X = x * k, x0 = X | 0, x1 = (x0 + 1) % n; let u = X - x0; u = u * u * (3 - 2 * u);
          f[y * Z + x] += a * ((g[y0 * n + x0] * (1 - u) + g[y0 * n + x1] * u) * (1 - v) + (g[y1 * n + x0] * (1 - u) + g[y1 * n + x1] * u) * v); } } }
    for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v); } f.forEach((v, i) => d[i * 4 + c] = 255 * (v - lo) / (hi - lo)); }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, Z, Z, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; })();

const target = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
const drop = x => { if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } };
let W = 0, HH = 0, main, gas, b1, b1b, b2, b2b, fine = 1;
const size = q => { const r = Math.min(devicePixelRatio || 1, small ? 2 : 1.5) * q, w = Math.round(innerWidth * r), h = Math.round(innerHeight * r); if (w === W && h === HH) return; W = canvas.width = w; HH = canvas.height = h; [main, gas, b1, b1b, b2, b2b].forEach(drop);
  main = target(w, h); const g = Math.min(.5, 620 / Math.max(w, h)); gas = target(Math.ceil(w * g), Math.ceil(h * g)); b1 = target(w >> 2, h >> 2); b1b = target(w >> 2, h >> 2); b2 = target(w >> 4, h >> 4); b2b = target(w >> 4, h >> 4); };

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

const lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
let live = 0;
const frame = (t, T, la, lb) => {
  const asp = W / HH, e = sm(0, 1, t), tilt = lerp(1.12, .42, e), yaw = lerp(-.5, .35, e), roll = -.34, dist = lerp(3.2, 1.95, e) * Math.max(1, .8 / asp), at = [0, asp < .95 ? .06 : .02], rot = -T * .5;
  const ct = Math.cos(tilt), eye = [dist * ct * Math.sin(yaw), dist * Math.sin(tilt), dist * ct * Math.cos(yaw)], ez = eye.map(v => -v / dist);
  let ex = [-ez[2], 0, ez[0]]; const l = Math.hypot(...ex); ex = ex.map(v => v / l); let ey = [ex[1] * ez[2] - ex[2] * ez[1], ex[2] * ez[0] - ex[0] * ez[2], ex[0] * ez[1] - ex[1] * ez[0]];
  const c = Math.cos(roll), s = Math.sin(roll); [ex, ey] = [ex.map((v, i) => v * c + ey[i] * s), ey.map((v, i) => v * c - ex[i] * s)];
  gl.disable(gl.BLEND); gl.bindVertexArray(none); const amt = sm(.16, .46, t) * (1 - sm(.6, .86, t));
  gl.bindFramebuffer(gl.FRAMEBUFFER, gas.f); gl.viewport(0, 0, gas.w, gas.h); gl.activeTexture(gl.TEXTURE0);
  if (amt > 0) { gl.useProgram(gasP.p); gl.bindTexture(gl.TEXTURE_2D, noise); gl.uniform3fv(gasP.u.eye, eye); gl.uniform3fv(gasP.u.ex, ex); gl.uniform3fv(gasP.u.ey, ey); gl.uniform3fv(gasP.u.ez, ez); gl.uniform2fv(gasP.u.at, at); gl.uniform1f(gasP.u.asp, asp); gl.uniform1f(gasP.u.rot, rot); gl.uniform1f(gasP.u.amt, amt); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  else { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, gas.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, main.f); gl.blitFramebuffer(0, 0, gas.w, gas.h, 0, 0, W, HH, gl.COLOR_BUFFER_BIT, gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, main.f); gl.viewport(0, 0, W, HH); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
  gl.useProgram(starP.p); gl.bindVertexArray(vao); const u = starP.u; gl.uniformMatrix3fv(u.cam, false, [ex[0], ey[0], ez[0], ex[1], ey[1], ez[1], ex[2], ey[2], ez[2]]); gl.uniform3fv(u.eye, eye); gl.uniform2fv(u.at, at); gl.uniform2f(u.res, W, HH);
  gl.uniform1f(u.t, t); gl.uniform1f(u.rot, rot); gl.uniform1f(u.px, W / innerWidth); gl.uniform1f(u.la, la); gl.uniform1f(u.lb, lb); gl.uniform1f(u.T, T); gl.uniform1f(u.few, (34000 / N) ** .7); gl.drawArrays(gl.POINTS, 0, N);
  gl.disable(gl.BLEND); gl.bindVertexArray(none); gl.useProgram(blurP.p);
  const blur = (from, to, dx, dy, cut) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform2f(blurP.u.d, dx / to.w, dy / to.h); gl.uniform1f(blurP.u.cut, cut); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  blur(main, b1b, 1, 0, .25); blur(b1b, b1, 0, 1, 0); blur(b1, b2b, 1, 0, 0); blur(b2b, b2, 0, 1, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, HH); gl.useProgram(outP.p);
  [main, b1, b2].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); }); gl.uniform1i(outP.u.s, 0); gl.uniform1i(outP.u.b1, 1); gl.uniform1i(outP.u.b2, 2); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
};
const run = (host, from, to, ms) => { if (!from?.t || !to?.t || gl.isContextLost()) return false; const me = ++live; size(fine);
  const d = new ArrayBuffer(N * 24), f = new Float32Array(d), b = new Uint8Array(d);
  for (let i = 0; i < N; i++) { const p = pick(from), q = pick(to), j = Math.random; f[i * 6] = (p % from.w + j()) / from.w * 2 - 1; f[i * 6 + 1] = 1 - ((p / from.w | 0) + j()) / from.h * 2; f[i * 6 + 2] = (q % to.w + j()) / to.w * 2 - 1; f[i * 6 + 3] = 1 - ((q / to.w | 0) + j()) / to.h * 2;
    for (let k = 0; k < 4; k++) { b[i * 24 + 16 + k] = from.d[p * 4 + k]; b[i * 24 + 20 + k] = to.d[q * 4 + k]; } }
  gl.bindBuffer(gl.ARRAY_BUFFER, spots); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
  const la = Math.min(.8, 1.5 * from.t / N), lb = Math.min(.55, 1.2 * to.t / N), t0 = performance.now(); let last = t0, slow = 0;
  frame(0, 0, la, lb); host.append(canvas);
  const go = () => { if (me !== live || !canvas.isConnected) return; const now = performance.now(), t = (now - t0) / ms; if (t >= 1) { canvas.remove(); return; }
    if (now - last > 34 && ++slow === 8 && fine > .5) { fine *= .7; size(fine); } last = now; frame(t, (now - t0) / 1000, la, lb); requestAnimationFrame(go); };
  requestAnimationFrame(go); return true; };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); delete window.galaxy; });
size(fine); window.galaxy = { sample, run };
document.fonts?.ready.then(() => { gl.bindBuffer(gl.ARRAY_BUFFER, spots); frame(.5, 1, .5, .5); });   // compiles everything before the first tap
})();
