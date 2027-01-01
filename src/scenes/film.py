"""Draws one scene frame by frame. Needs playwright; on a machine without a graphics card each frame takes 5 to 15 seconds.
python3 film.py galaxy 720 1560 /tmp/galaxy 0 72 72       every frame of the tall film (wide: 1280 720). Add a step as an 8th value to share the work, e.g. 0 72 72 3, 1 72 72 3, 2 72 72 3
python3 film.py galaxy 720 1560 /tmp/galaxy 0.5,1.0       only these moments"""
import sys,os
HERE=os.path.dirname(os.path.abspath(__file__))
from playwright.sync_api import sync_playwright as P
W,H=int(sys.argv[2]),int(sys.argv[3]);n=sys.argv[1];src=open(HERE+'/common.glsl').read()+open(f'{HERE}/{n}.glsl').read()
JS="""async([src,W,H])=>{const c=document.createElement('canvas');c.width=W;c.height=H;document.body.style.margin=0;document.body.append(c);const gl=c.getContext('webgl2',{preserveDrawingBuffer:true});
const Z=64;let sd=7;const R=()=>(sd=sd*16807%2147483647)/2147483647;const d=new Uint8Array(Z*Z*Z*4);
for(let k=0;k<4;k++){const f=new Float32Array(Z*Z*Z);for(let o=0,n=4,a=1;o<4;o++,n*=2,a*=.5){const g=Float32Array.from({length:n*n*n},R),s=n/Z;for(let z=0;z<Z;z++)for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const X=x*s,Y=y*s,V=z*s,x0=X|0,y0=Y|0,z0=V|0,x1=(x0+1)%n,y1=(y0+1)%n,z1=(z0+1)%n,q=t=>t*t*(3-2*t),u=q(X-x0),v=q(Y-y0),w=q(V-z0),G=(a,b,c)=>g[(c*n+b)*n+a],L=(a,b,t)=>a+(b-a)*t;
f[(z*Z+y)*Z+x]+=a*L(L(L(G(x0,y0,z0),G(x1,y0,z0),u),L(G(x0,y1,z0),G(x1,y1,z0),u),v),L(L(G(x0,y0,z1),G(x1,y0,z1),u),L(G(x0,y1,z1),G(x1,y1,z1),u),v),w)}}
let lo=9,hi=-9;for(const v of f){lo=Math.min(lo,v);hi=Math.max(hi,v)}f.forEach((v,i)=>d[i*4+k]=255*(v-lo)/(hi-lo))}
const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,Z,Z,Z,0,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
const p=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,'#version 300 es\\nout vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}'],[gl.FRAGMENT_SHADER,src]]){const h=gl.createShader(k);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))return gl.getShaderInfoLog(h);gl.attachShader(p,h)}gl.linkProgram(p);gl.useProgram(p);
gl.uniform2f(gl.getUniformLocation(p,'res'),W,H);gl.uniform1f(gl.getUniformLocation(p,'T'),1);const u=gl.getUniformLocation(p,'gm');if(u)gl.uniform1f(u,1);
gl.viewport(0,0,W,H);gl.enable(gl.SCISSOR_TEST);const U=n=>gl.getUniformLocation(p,n);gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');const w=Math.round(W*.6),h=Math.round(H*.6),fb=gl.createFramebuffer(),tx=[0,1].map(i=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t});
gl.bindFramebuffer(gl.FRAMEBUFFER,fb);tx.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.uniform1i(U('S0'),1);gl.uniform1i(U('S1'),2);const two=!!U('S0');window.draw=async s=>{const e=1-Math.pow(1-s,2.6);gl.uniform1f(gl.getUniformLocation(p,'E'),e);gl.uniform1f(gl.getUniformLocation(p,'T'),1-(1-e)*9);if(two){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.uniform1i(U('pass'),0);for(let y=0;y<h;y+=96){gl.scissor(0,y,w,96);gl.drawArrays(gl.TRIANGLES,0,3);gl.finish();await new Promise(r=>setTimeout(r))}tx.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,t)})}gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.uniform1i(U('pass'),1);for(let y=0;y<H;y+=96){gl.scissor(0,y,W,96);gl.drawArrays(gl.TRIANGLES,0,3);gl.finish();await new Promise(r=>setTimeout(r))}};return 'ok '+gl.getError()}"""
import time
out=sys.argv[4];ks=[float(x) for x in sys.argv[5].split(',')] if ',' in sys.argv[5] or '.' in sys.argv[5] else None
if ks is None: a,b,c=map(int,(sys.argv[5],sys.argv[6],sys.argv[7]));fr=range(a,b,int(sys.argv[8]) if len(sys.argv)>8 else 1);os.makedirs(out,exist_ok=True)
with P() as p:
    b=p.chromium.launch();g=b.new_page(viewport=dict(width=W,height=H));print(n,g.evaluate(JS,[src,W,H]),flush=True);t=time.time()
    for k in (ks if ks else fr):
        f=f'{out}-{k}.png' if ks else f'{out}/{k:04d}.png'
        if not ks and os.path.exists(f): continue
        g.evaluate('draw(%f)'%(k if ks else k/(c-1)));g.screenshot(path=f+'.tmp.png');os.replace(f+'.tmp.png',f)
        if ks or k%10==0: print(k,round(time.time()-t,1),flush=True)
    b.close()
