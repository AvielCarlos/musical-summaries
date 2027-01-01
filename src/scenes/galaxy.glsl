/* one great galaxy whose arms are the grooves of a record */
uniform float gm;
void main(){vec2 p=(uv*2.-1.)*vec2(res.x/res.y,1.)*(res.x>res.y?.74:1.);float j=h1(gl_FragCoord.xy);
float I=1.-E,rt=1.5*I,tilt=.50+.62*I,dist=1.72+1.25*I;vec3 eye=vec3(0.,sin(tilt),-cos(tilt))*dist;vec3 ez=normalize(-eye),ex=normalize(cross(vec3(0,1,0),ez)),ey=cross(ez,ex);float ro=-.42+.35*I;vec2 q=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*(p-vec2(-.03,.05));
vec3 d=normalize(ez+(ex*q.x+ey*q.y)*.60);
vec3 bg=vec3(.004,.006,.014)+vec3(.02,.022,.05)*pow(fbm(vec3(p*.5,.2)),2.);bg+=stars(p*(1.05+.12*I)+2.,1.2,1.);
for(int i=0;i<7;i++){float f=float(i);vec2 s=vec2(h1(vec2(f,3.1))-.5,h1(vec2(f,9.2))*2.-1.)*vec2(.95,.95);vec2 v=p-s;float a=h1(vec2(f,5.))*3.14;v=mat2(cos(a),-sin(a),sin(a),cos(a))*v;v.y*=2.8;bg+=mix(vec3(1.,.8,.6),vec3(.7,.8,1.),h1(vec2(f,8.)))*exp(-length(v)*150.)*.5;}
const float H=.12;float ta=(H-eye.y)/d.y,tb=(-H-eye.y)/d.y;if(ta>tb){float k=ta;ta=tb;tb=k;}ta=max(ta,0.);vec3 L=vec3(0.),A=vec3(1.);
if(pass==1){L=texture(S0,uv).rgb;A=texture(S1,uv).rgb;}else if(tb>0.){float ds=(tb-ta)/48.;ds=min(ds,.05);for(int i=0;i<48;i++){vec3 x=eye+d*(ta+(float(i)+j)*ds);float cr=cos(rt),sr=sin(rt);x.xz=mat2(cr,-sr,sr,cr)*x.xz;float r=length(x.xz);if(r>1.25)continue;float th=atan(x.z,x.x),y=x.y;
vec3 g=vec3(x.xz,.0);vec3 n=vec3(g.xy*.55,.2);vec2 w=vec2(texture(nz,n).x,texture(nz,n+.4).y)-.5;float cl=fbm6(vec3(g.xy*.9+w*.35,.5+y*.6)),fi=fbm6(vec3(g.xy*2.1+w*.7,.1+y));
float ph=th-log(max(r,.03)/.07)/.27+w.x*1.7+(cl-.5)*1.1;float arm=pow(.5+.5*cos(2.*ph),2.2),a4=pow(.5+.5*cos(4.*ph+1.),3.);
float edge=smoothstep(1.2,.6,r),disc=exp(-r/.40)*edge;float hh=.010+.020*r,z=exp(-abs(y)/hh),thick=exp(-abs(y)/.055);
float gas=disc*z*(arm*1.2+a4*.25+.10)*pow(cl,2.)*4.4;
vec3 blue=mix(vec3(.58,.66,1.),vec3(.22,.42,1.),smoothstep(.12,.6,r)),old=vec3(1.,.66,.34);
vec3 em=blue*gas*13.*smoothstep(.06,.36,r)+old*disc*thick*.95*(.6+.8*fi);
float hii=smoothstep(.60,.74,fbm(vec3(g.xy*2.6+w,.8)))*arm*disc*z*smoothstep(.12,.28,r);em+=vec3(1.,.17,.32)*hii*44.;

float bu=length(x*vec3(1.,1.55,1.));em+=vec3(1.,.74,.44)*(11.*exp(-bu/.045)+1.6*exp(-bu/.14));
/* grooves: fine rings of light, lit in the fan a record shows under a lamp */

float fil=pow(1.-abs(fi*2.-1.02),7.);float lane=pow(.5+.5*cos(2.*ph-1.0),3.)*smoothstep(.06,.16,r)*edge;float du=exp(-abs(y)/(hh*.8))*(lane*(.45+2.4*cl*cl)+fil*.9*edge*smoothstep(.05,.14,r));
L+=A*em*ds;A*=exp(-du*ds*vec3(26.,40.,62.));}}
if(pass==0){o=vec4(L,1.);o1=vec4(A,1.);return;}
/* its brightest stars, and the grooves they fall into, on the plane of the disc */
{float tp=-eye.y/d.y;vec2 g=(eye+d*tp).xz;g=mat2(cos(rt),-sin(rt),sin(rt),cos(rt))*g;float r=length(g),th=atan(g.y,g.x);vec2 gx=dFdx(g),gy=dFdy(g);float det=gx.x*gy.y-gx.y*gy.x;if(tp>0.&&r<1.22){float ph=th-log(max(r,.03)/.07)/.27,arm=pow(.5+.5*cos(2.*ph),1.6),edge=smoothstep(1.22,.6,r);vec3 S=vec3(0.);
for(int k=0;k<4;k++){float z=k==0?26.:k==1?58.:k==2?120.:230.;vec2 e=g*z,i=floor(e);vec2 s=(i+.5+(vec2(h1(i+1.3),h1(i+2.7))-.5)*.8)/z-g;vec2 px=vec2(s.x*gy.y-s.y*gy.x,-s.x*gx.y+s.y*gx.x)/det*844./res.y;float u=h1(i+5.1),m=pow(u,k==0?9.:5.),dd=length(px);float w=h1(i+8.4);
vec3 t=mix(mix(vec3(1.,.74,.46),vec3(1.,.93,.84),w),mix(vec3(.62,.76,1.),vec3(.93,.95,1.),w),smoothstep(.1,.4,r)*arm);if(w>.94)t=vec3(1.,.35,.5);float sz=.36+.55*m*(k==0?1.4:.7);S+=t*m*(.10+arm*1.2)*(k==0?1.5:.62)*(exp(-dd*dd/(sz*sz))+.06*m*exp(-dd*.5));}
L+=S*edge*smoothstep(.04,.2,r)*(.35+.65*A);
float wd=fwidth(r)*1.2,gv=r*34.,ln=1.-smoothstep(0.,1.,abs(fract(gv)-.5)/(wd*34.+.03));ln*=clamp(.6/(wd*34.+.3),0.,1.);float fan=pow(abs(cos(th-1.15-rt)),14.)+.55*pow(abs(cos(th-2.6-rt)),30.);L+=gm*vec3(1.,.86,.66)*ln*edge*smoothstep(.2,.4,r)*(.035+1.25*fan)*(.35+1.1*h1(vec2(floor(gv),3.)))*(.6+.8*texture(nz,vec3(th*.6,r,.4)).x)*(.35+.65*A);}}
vec3 c=L*1.25+bg*A*(1.-.85*clamp(dot(L,vec3(.5)),0.,1.));
c+=vec3(1.,.72,.42)*.16*exp(-dot(q*vec2(1.,1.5),q*vec2(1.,1.5))*5.);
/* near stars, out of focus */
for(int i=0;i<9;i++){float f=float(i);vec2 s=vec2(h1(vec2(f,13.1))-.5,h1(vec2(f,19.2))*2.-1.)*vec2(1.05,1.);float R=.008+.022*pow(h1(vec2(f,2.)),2.),r=length(p-s);c+=mix(vec3(1.,.7,.42),vec3(.5,.7,1.),h1(vec2(f,6.)))*smoothstep(R,R*.82,r)*(.6+.6*smoothstep(R*.6,R,r))*.0;}
c*=1.-.25*pow(length((uv*2.-1.)*vec2(.42,.74)),3.);c=aces(c*1.05);o=vec4(c+(h1(gl_FragCoord.xy+9.)-.5)/170.,1.);}
