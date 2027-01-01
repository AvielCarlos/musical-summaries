/* a nebula at the edge of a star nursery */
const vec3 LP=vec3(.35,1.55,.9);
vec3 w3(vec3 p){return texture(nz,p*.5).xyz*.4;}
float dens(vec3 p,int q){vec3 w=vec3(fbm(p*.16+.1),fbm(p*.16+.43),fbm(p*.16+.77))-.5;vec3 s=p+w*1.5;
float edge=-.10-.34*sin(s.x*1.5+.5)+s.z*.10+.55*(texture(nz,vec3(s.x*.14,s.z*.12,.3)).x-.5);
/* pillars worn out of the cloud by the light above */
float pil=pow(texture(nz,vec3(s.x*.30+s.y*.02,.62,s.z*.20)).y,3.)*2.1;float g=edge+pil*.85-s.y;
float f=fbm(p*.42+w*.55);if(q>0){f=mix(f,1.-abs(texture(nz,p*.95+w).y*2.-1.),.20);f=mix(f,texture(nz,p*2.6+w).x,.15);}return smoothstep(.0,.34,g*.62+(f-.5)*1.75);}
void main(){vec2 p=(uv*2.-1.)*vec2(res.x/res.y,1.);float j=h1(gl_FragCoord.xy);float I=1.-E;vec3 ro=vec3(-.34*I,.12-.30*I,-2.6-1.25*I),d=normalize(vec3(p*.62,1.));
/* thin hot gas behind */
vec3 b=vec3(p*(.7+.12*I)+vec2(-.05,-.05)*I,.4+.03*I);vec3 w=vec3(fbm(b*.35),fbm(b*.35+.5),0.)-.5;float g1=fbm6(b*.5+w*.7),g2=fbm6(b*.9+w*1.1+.3);
float up=smoothstep(-.9,.9,p.y);vec3 c=mix(vec3(.035,.03,.06),vec3(.006,.018,.05),up);c+=vec3(.02,.12,.24)*pow(g1,3.)*3.2+vec3(.30,.10,.14)*pow(g2,4.)*2.6*(1.-up*.6);c*=1.-.6*smoothstep(.5,.8,fbm6(b*.7+w*1.5+.8));
vec2 lp=(LP-ro).xy/(LP-ro).z/.62;float ld=length(p-lp);c+=vec3(.16,.36,.72)*exp(-ld*2.3)*.34+vec3(.7,.8,1.)*exp(-ld*9.)*.35;
c+=stars(p*(.9+.10*I)+3.,1.5,1.);
vec3 L=vec3(0.),A=vec3(1.);float t=1.2+j*.024;
if(pass==1){L=texture(S0,uv).rgb;A=texture(S1,uv).rgb;}else for(int i=0;i<124;i++){vec3 q=ro+d*t;float e=dens(q,1);if(e>.004){vec3 l=LP-q;float ll=length(l);l/=ll;float s=0.;for(int k=1;k<5;k++)s+=dens(q+l*float(k)*.13,0)*.13;
float lit=exp(-s*8.5);float thin=1.-e;
vec3 hot=vec3(1.,.66,.36),warm=vec3(.86,.29,.10),deep=vec3(.42,.09,.09);
vec3 k=mix(deep*.5,warm,smoothstep(.02,.5,lit));k=mix(k,hot*1.5,smoothstep(.55,1.05,lit));k=mix(k,vec3(.22,.55,.85),pow(thin,1.5)*.85*smoothstep(.25,.8,lit));
float a=1.-exp(-e*e*.37);vec3 em=k*(.13+1.55*lit)/(1.+ll*ll*.34)+vec3(.085,.022,.045)*pow(fbm(q*.8+w3(q)),2.)*2.2;L+=A*em*a;A*=1.-a*vec3(.86,.95,1.);}
t+=.0235+t*.0036;if(A.g<.02)break;}
if(pass==0){o=vec4(L,1.);o1=vec4(A,1.);return;}c=L+c*A;
/* the young stars that light it, with a telescope's spikes */
for(int i=0;i<7;i++){float f=float(i);vec2 s=i==0?lp*vec2(1.,.93):vec2(h1(vec2(f,2.3))*1.0-.5,.12+h1(vec2(f,7.7))*.85);float m=i==0?.35+.65*E:.10+.22*h1(vec2(f,4.));if(i>0)s*=1.-.10*I;vec2 v=p-s;float r=length(v)+1e-4;vec3 t=i==0||i%2==1?vec3(.8,.9,1.):vec3(1.,.8,.6);
float sp=0.;for(int k=0;k<3;k++){float a=float(k)*1.0472+.5236;vec2 n=vec2(cos(a),sin(a));sp+=exp(-abs(dot(v,vec2(-n.y,n.x)))*res.y*.5)*exp(-abs(dot(v,n))*(9./m));}
c+=t*m*(exp(-r*r*res.y*res.y/(18.*m+3.))*3.+sp*.7+.012/(r*r*60.+.02)*m);}
c*=1.-.22*pow(length((uv*2.-1.)*vec2(.42,.74)),3.);c=aces(c*1.25);o=vec4(c+(h1(gl_FragCoord.xy+9.)-.5)/170.,1.);}
