/* aurora over a still lake */
float ridge(float x,float s){float y=0.,a=.5;x*=1.;for(int i=0;i<6;i++){y+=a*pow(1.-abs(texture(nz,vec3(x*.17*pow(2.,float(i))+float(i)*.17,s,.3)).y*2.-1.),1.5);a*=.5;}return y;}
vec3 aur(vec3 d,float j){vec3 c=vec3(0.);if(d.y<.015)return c;float avg=0.;
for(int i=0;i<56;i++){float f=(float(i)+j)/56.,ht=1.+f*f*1.9+f*.35;vec2 p=d.xz*(ht*2.6/(d.y+.16));
/* the curtain: a folded sheet, thin across, long along */
vec2 w=vec2(texture(nz,vec3(p*.045,.1+T*.012)).x,texture(nz,vec3(p*.045+.5,.6)).y)-.5;vec2 q=p+w*5.2;
float s1=q.x*.75+sin(q.y*.42+1.2)*1.5+w.y*1.4-.55,l=0.;for(int k=0;k<3;k++){float o=float(k)*2.7-2.9;float x=s1-o;l+=(k==1?1.25:.7)*exp(-abs(x)*(x>0.?9.:2.6));}
float ray=.28+1.7*pow(texture(nz,vec3(q.y*.55+w.x*.6,q.x*.04,.37+T*.03)).z,2.)*(.35+1.3*texture(nz,vec3(q.y*2.1,.2,.8)).w);
float pat=(.3+.9*smoothstep(.25,.6,texture(nz,vec3(p*.028+.2,.9)).w));
vec3 col=mix(vec3(.10,1.,.42),vec3(.08,.75,.62),smoothstep(.05,.3,f));col=mix(col,vec3(.38,.3,.95),smoothstep(.25,.58,f));col=mix(col,vec3(.95,.22,.55),smoothstep(.55,1.,f));
float fall=smoothstep(0.,.05,f)*exp(-f*3.1);c+=col*l*ray*pat*fall;}
return c*.088*smoothstep(.0,.16,d.y);}
vec3 milky(vec3 d){vec3 n=normalize(vec3(.78,.35,.35));float b=dot(d,n);vec3 p=d*1.3;float a=fbm(p*.5+.2),e=fbm(p*1.1+vec3(a)*.5);
float band=exp(-b*b*17.),core=exp(-b*b*70.);float dust=smoothstep(.44,.64,fbm(p*.9+vec3(e*.4,.3,.8)))*exp(-b*b*55.);
vec3 c=band*(vec3(.13,.15,.23)*(.3+1.5*e*e*2.)+vec3(.26,.18,.13)*core*pow(a,1.5)*2.);return c*(1.-.82*dust);}
vec3 sky(vec3 d,float j,bool st){float y=max(d.y,0.);vec3 c=mix(vec3(.018,.05,.075),vec3(.006,.011,.03),smoothstep(0.,.5,y));c+=vec3(.05,.13,.12)*exp(-y*9.);c+=milky(d)*smoothstep(.02,.25,y);
if(st){vec2 q=d.xy/d.z*1.5;c+=stars(q*1.1,1.25,1.)*smoothstep(.0,.2,y);float b=dot(d,normalize(vec3(.78,.35,.35)));c+=stars(q*1.3+7.,1.1,1.8)*exp(-b*b*22.);}
c+=aur(d,j);return c;}
float hgt(vec2 p,int oc){float mask=smoothstep(3.1,5.4,p.y)*(.55+.9*exp(-pow((p.x+.5-.12*p.y)*.42,2.)))*(1.+.35*smoothstep(6.,12.,p.y));if(mask<=0.)return -.1;vec2 q=p*.062+vec2(.19,.07);float y=0.,a=.5,pr=1.;for(int i=0;i<oc;i++){float n=1.-abs(texture(nz,vec3(q,.23+float(i)*.17)).y*2.-1.);n*=n;y+=a*n*pr;pr=clamp(n*1.5,0.,1.);q=mat2(1.62,1.18,-1.18,1.62)*q+.13;a*=.5;}return y*1.32*mask-.08;}
void main(){vec2 p=(uv*2.-1.)*vec2(res.x/res.y,1.);float j=h1(gl_FragCoord.xy);float hz=-.50-1.15*(1.-E);vec2 q=p;bool lake=p.y<hz;float rip=0.;
if(lake){float dy=hz-p.y,per=.05/(dy+.012);vec3 u=vec3(p.x*per*5.5,per*22.+T*.1,.4);rip=(texture(nz,u*.35).x-.5)*.6+(texture(nz,u*1.1).y-.5)*.35;q.y=hz+dy*.97+rip*dy*.16;q.x+=(texture(nz,u*.5+.3).z-.5)*dy*.05;}
vec3 d=normalize(vec3(q.x*.78,(q.y-hz)*.78,1.05));vec3 c=sky(d,j,true);
/* mountains: a real height field, walked along the ray, with snow lit by the sky above it */
{float t=2.2,pt=2.2;bool hit=false;vec3 ro=vec3(0.,.02,0.);for(int i=0;i<110;i++){vec3 x=ro+d*t;float h=hgt(x.xz,5);if(x.y<h){hit=true;break;}pt=t;t+=max((x.y-h)*.32,.012)+t*.0022;if(t>15.||x.y>2.6)break;}
if(hit){for(int k=0;k<5;k++){float m=(pt+t)*.5;vec3 x=ro+d*m;if(x.y<hgt(x.xz,5))t=m;else pt=m;}vec3 x=ro+d*t;float e=.004+t*.0016;float h=hgt(x.xz,7);vec3 n=normalize(vec3(h-hgt(x.xz+vec2(e,0.),7),e,h-hgt(x.xz+vec2(0.,e),7)));
float sn=smoothstep(.42,.70,n.y+.16*texture(nz,vec3(x.xz*1.7,.4)).x)*smoothstep(.02,.30,x.y+.12*texture(nz,vec3(x.xz*.8,.1)).y);
vec3 al=mix(vec3(.05,.052,.06),vec3(.50,.53,.60),sn);float g=max(dot(n,normalize(vec3(-.55,.62,-.45))),0.),v=max(dot(n,normalize(vec3(.7,.5,-.3))),0.);
vec3 m=al*(vec3(.07,.30,.24)*g*.62+vec3(.13,.12,.27)*v*.34+vec3(.045,.065,.105)*(.45+.55*n.y));float fog=1.-exp(-max(t-3.,0.)*.05-exp(-x.y*13.)*.30);c=mix(m,vec3(.022,.075,.085),fog);}}
if(lake){float dy=hz-p.y;float fr=mix(.92,.46,smoothstep(0.,.5,dy));c=c*fr*vec3(.82,.95,1.)+vec3(.002,.008,.012);c+=vec3(.05,.12,.11)*exp(-dy*60.)*.6;
/* dark stones at the shore */
float sh=hz-.43+.05*fbm(vec3(p.x*.9,.3,.6))+.05*p.x*p.x;float st=smoothstep(.0,.012,sh-p.y+.05*(fbm6(vec3(p.x*2.2,p.y*4.5,.2))-.5));vec3 s=vec3(.008,.012,.014)+vec3(.02,.06,.05)*pow(fbm6(vec3(p*vec2(3.,7.),.7)),3.)*2.5;c=mix(c,s,st);}
c*=1.-.28*pow(length((uv*2.-1.)*vec2(.42,.74)),3.);c=aces(c*1.6);c=pow(c,vec3(.94));c+=(h1(gl_FragCoord.xy+9.)-.5)/170.;o=vec4(c,1.);}
