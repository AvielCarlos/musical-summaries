#version 300 es
precision highp float;precision highp sampler3D;
in vec2 uv;layout(location=0)out vec4 o;layout(location=1)out vec4 o1;uniform int pass;uniform sampler2D S0,S1;uniform vec2 res;uniform float T,E;uniform sampler3D nz;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec4 n3(vec3 p){return texture(nz,p);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*texture(nz,p).x;p=p*2.03+vec3(.37,.11,.71);a*=.5;}return s/.9375;}
float fbm6(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*texture(nz,p).x;p=p*2.03+vec3(.37,.11,.71);a*=.52;}return s;}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
/* stars: brightness follows a steep power law, so most are faint and few are bright */
vec3 stars(vec2 q,float amt,float sc){vec3 c=vec3(0.);for(int k=0;k<3;k++){float z=sc*(k==0?5.:k==1?17.:46.);vec2 g=q*z+float(k)*31.7,i=floor(g),e=fract(g)-.5;
vec2 s=(vec2(h1(i+1.3),h1(i+2.7))-.5)*.8;float u=h1(i+5.1),m=k==0?pow(u,7.)*1.6:k==1?pow(u,6.)*.75:pow(u,5.)*.32,d=length(e-s)/z*res.y*.5*844./res.y;float w=h1(i+8.4);vec3 t=w<.45?mix(vec3(1.,.70,.46),vec3(1.,.95,.88),w*2.2):mix(vec3(1.,.95,.88),vec3(.62,.77,1.),(w-.45)*1.8);
float sz=.42+.5*m;c+=t*m*amt*(exp(-d*d/(sz*sz))+.045*exp(-d*.55)*m);}return c;}
