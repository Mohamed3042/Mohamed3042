#version 300 es
precision highp float; precision highp sampler2D;
out vec4 o;
uniform vec2 R,J; uniform float T,LOOP; uniform sampler2D OLD,NEW; // the clip below the sheet, the clip above it
uniform vec4 WIN; // the opening: centre x, y, half width, half height (picture is 2 units wide)
uniform vec3 FALL; // start and end of the pour, seed
#define TAU 6.2831853
float h1(float n){return fract(sin(n*127.1+FALL.z)*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 #define H(a) fract(sin(dot(i+a,vec3(127.1,311.7,74.7)))*43758.5453)
 return mix(mix(mix(H(vec3(0)),H(vec3(1,0,0)),f.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),f.x),f.y),mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),f.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),f.x),f.y),f.z)*2.-1.;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k*(1./6.);}
float cap(vec2 p,float x,float y0,float y1,float ra,float rb){float u=clamp((y0-p.y)/max(y0-y1,1e-3),0.,1.);return length(vec2(p.x-x,p.y-clamp(p.y,y1,y0)))-mix(ra,rb,u);}
vec3 cyc; float YC; // middle of the falling sheet
float flat2(vec2 p){ // distance to the liquid, seen from the front; negative inside
  vec2 q=abs(p-WIN.xy)-WIN.zw+.05; float d=-(length(max(q,0.))+min(max(q.x,q.y),0.)-.05);
  d+=.010*n3(vec3(p*3.2,2.)+cyc)+.004*n3(vec3(p*9.,4.)+cyc*1.5);
  float top=WIN.y+WIN.w;
  for(float i=0.;i<7.;i++){ // what always hangs from the upper edge
    float a=h1(i+3.),b=h1(i*2.3+8.),x=WIN.x+WIN.z*(-.92+1.84*(i+.15+.7*a)/7.); float L=.03+.13*b*b*(1.+.22*sin(TAU*T/LOOP+a*TAU));
    d=smin(d,cap(p,x,top+.02,top-L,.020,.007+.010*b),.05);
  }
  if(YC<9.){ // the pour
    float x=p.x-WIN.x, w=.05*n3(vec3(x*2.6,1.,FALL.z))+.02*sin(x*7.+T*2.);
    float hi=YC+.16+w, lo=YC-.16+w*.7+.03*n3(vec3(x*6.,7.,T*.8));
    float s=max(p.y-hi,lo-p.y)*.85;
    for(float i=0.;i<11.;i++){ float a=h1(i+31.),b=h1(i*1.7+40.),x0=WIN.x+WIN.z*(-1.+2.*(i+.1+.8*a)/11.);
      s=smin(s,cap(p,x0,YC,YC-.16-.10-.40*b*b,.030+.02*a,.010+.012*a),.07);          // fingers run ahead
      float up=YC+.18+.75*a*a*b, th=.013*(1.-smoothstep(.25,.9,up-YC-.18+ (WIN.y+WIN.w-YC)*.35));
      s=smin(s,cap(p,x0+.05,up,YC+.05,.001,.012+th),.06);                               // threads stay behind
    }
    d=smin(d,s,.06);
  }
  return d;
}
float map(vec3 p){ float f=flat2(p.xy); const float r=.055; float k=length(vec2(max(f+r,0.),p.z))-r;
  float in0=0.; if(YC<9.){ float y=p.y-YC; in0=smoothstep(-.62,-.15,y)*smoothstep(.30,.05,y)*smoothstep(.0,-.05,f); }
  // the pour is thick: it has folds that run down with it
  float fold=n3(vec3(p.x*5.5+.5*n3(vec3(p.xy*2.,3.)),(p.y-YC)*1.3,FALL.z+T*.35))+.4*n3(vec3(p.x*13.,(p.y-YC)*2.2,FALL.z+4.));
  return k*.62-in0*(.030+.034*fold)-.0010*n3(vec3(p.xy*vec2(9.,5.),p.z*9.)+cyc*2.)*smoothstep(-.3,.0,f); }
vec3 nor(vec3 p){vec3 n=vec3(0);for(int i=min(0,int(R.x)-9999);i<4;i++){vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.);n+=k*map(p+k*.0013);}return normalize(n);}
vec3 film(vec2 p,float cut){ vec2 u=(p-WIN.xy)/WIN.zw*.5+.5; if(any(lessThan(u,vec2(-.02)))||any(greaterThan(u,vec2(1.02)))) return vec3(0); u.y=1.-u.y; u=clamp(u,0.,1.);
  vec3 c=p.y>cut?textureLod(NEW,u,0.).rgb:textureLod(OLD,u,0.).rgb; return pow(c,vec3(2.2)); }
float strip(vec3 ro,vec3 rd,vec3 c,vec3 u,vec3 v,vec2 s,float soft){vec3 n=cross(u,v);float q=dot(rd,n);if(abs(q)<1e-4)return 0.;float t=dot(c-ro,n)/q;if(t<0.)return 0.;vec3 h=ro+rd*t-c;vec2 a=abs(vec2(dot(h,u),dot(h,v)))-s;return smoothstep(soft,-soft,max(a.y,0.)+max(a.x*.25,0.));}
const float ZP=-.16;
vec3 env(vec3 ro,vec3 rd,float cut){ vec3 c=vec3(0);
  if(rd.z<-.01){ vec3 h=ro+rd*((ZP-ro.z)/rd.z); c+=film(h.xy,cut)*2.2; }
  c+=vec3(.70,.88,1.)*6.*strip(ro,rd,vec3(0,2.4,1.4),vec3(1,0,0),normalize(vec3(0,.5,-.85)),vec2(1.5,.16),.10);
  c+=vec3(.70,.88,1.)*4.*strip(ro,rd,vec3(-2.6,.4,1.2),vec3(0,1,0),normalize(vec3(.5,0,.8)),vec2(1.,.14),.10);
  c+=vec3(.60,.80,1.)*4.*strip(ro,rd,vec3(2.6,.4,1.2),vec3(0,1,0),normalize(vec3(-.5,0,.8)),vec2(1.,.14),.10);
  float e=(rd.y-.68)/.34; c+=vec3(.50,.74,1.)*.75*exp(-e*e); return c; }
void main(){
  cyc=.8*vec3(cos(TAU*T/LOOP),sin(TAU*T/LOOP),.5*sin(TAU*T/LOOP+1.));
  float g=(T-FALL.x)/(FALL.y-FALL.x); YC=g<=0.||g>=1.?99.:mix(WIN.y+WIN.w+.36,WIN.y-WIN.w-.75,g*g*(1.8-.8*g));
  float cut=YC; if(g<=0.) cut=99.; if(g>=1.) cut=-99.;
  vec2 u=(gl_FragCoord.xy+J-.5*R)/R.x*2.; vec3 ro=vec3(u*.90,6.),rd=normalize(vec3(u,0.)-ro); ro=vec3(0)+ro;
  float t=(ro.z-.20)/-rd.z; vec3 c=vec3(0); bool hit=false;
  for(int i=0;i<130;i++){vec3 p=ro+rd*t;float d=map(p);if(d<.0006){hit=true;break;}t+=d*.8;if(p.z<-.10)break;}
  vec3 p=ro+rd*t;
  if(!hit){ vec3 h=ro+rd*((ZP-ro.z)/rd.z); c=film(h.xy,cut); float f=flat2(h.xy); c*=mix(.25,1.,smoothstep(.0,.07,f)); }
  else { vec3 n=nor(p); float f=.055+.945*pow(1.-clamp(dot(n,-rd),0.,1.),5.); vec3 r=reflect(rd,n); c=f*env(p+n*.004,r,cut); if(r.z<0.) c+=f*.0; 
    vec2 q=min(gl_FragCoord.xy,R-gl_FragCoord.xy)/R.x; c*=smoothstep(0.,.03,min(q.x,q.y)); }
  o=vec4(min(c,vec3(20.)),1);
}
