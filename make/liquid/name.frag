#version 300 es
precision highp float; precision highp sampler2D;
out vec4 o;
uniform vec2 R; uniform vec2 J; uniform float T,LOOP,HALF,CAMY,SEED; // T in seconds, HALF = half the picture width in world units at z=0
uniform sampler2D A,B,FA,FB; // A,B: distance to the two names, sharp to soft; FA,FB: their feet, one per cell
uniform vec4 BOX; uniform vec3 TC; // BOX: half size of the distance picture, centre height of A and of B. TC: time wave 1, time wave 2, speed
uniform float TOP; // how high the wave has to reach
uniform float K[9]; // look: 0 far glow in the liquid, 1 haze behind the name, 2 lamps, 3 big soft lamp, 4 haze height, 5 haze width
#define PI 3.14159265
#define TAU 6.2831853
float h1(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 #define H(a) fract(sin(dot(i+a,vec3(127.1,311.7,74.7)))*43758.5453)
 return mix(mix(mix(H(vec3(0)),H(vec3(1,0,0)),f.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),f.x),f.y),mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),f.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),f.x),f.y),f.z)*2.-1.;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k*(1./6.);}
float wrap(float t){return mod(t+LOOP*.5,LOOP)-LOOP*.5;}
float bump(float a,float up,float dn){return a<0.?smoothstep(-up,0.,a):1.-smoothstep(0.,dn,a);}
vec4 look(sampler2D s,vec2 p,float cy){return textureLod(s,vec2(p.x/BOX.x,-(p.y-cy)/BOX.y)*.5+.5,0.);}
vec3 cyc; // a slow circle through the noise: every motion comes back to where it was

// one name, soft and fat while the wave is over it
float soft(bool sec,vec2 q,float l){vec4 d=sec?look(B,q,BOX.w):look(A,q,BOX.z);return l<1.?mix(d.x,d.y,l):l<2.?mix(d.y,d.z,l-1.):mix(d.z,d.w,l-2.);}
float name(bool sec,vec3 p,float cy,float age){
  float over=bump(age,.42,.95);
  vec2 q=p.xy; float w=over*over;
  q+=w*.05*vec2(n3(vec3(p.xy*5.,3.)+cyc),n3(vec3(p.xy*5.,9.)+cyc));
  q.y+=w*.05;
  float l=clamp(over*2.6,0.,3.), f=soft(sec,q,l);
  if(abs(age)<.16) f=mix(f,soft(!sec,q,l),.5-.5*smoothstep(0.,.16,abs(age)));
  f-=K[8]; f-=.034*w+.007*exp(-max(age,0.)*1.1)*step(0.,age);
  f+=.0022*n3(vec3(p.xy*13.,p.z*13.)+cyc*1.6);
  float r=.05+.03*w;
  vec2 e=max(abs(q-vec2(0,cy))-BOX.xy*.98,0.);
  return length(vec2(max(f+r,0.),p.z))-r+length(e);
}
float feet(bool sec,vec3 p,float t0,float t1,float dir,float w){ // threads that hold the name to the pool, thin out, break, drop
  float D=2.*BOX.x/w, c=floor((p.x+BOX.x)/D), m=9.;
  float reach=ceil(.075/D); for(float i=-reach;i<=reach;i++){ float k=c+i; if(k<0.||k>=w) continue;
    ivec2 K=ivec2(int(k),0); vec4 f=sec?texelFetch(FB,K,0):texelFetch(FA,K,0); if(f.z<.5) continue;
    float a=mod(T-(t0+dir*f.x/TC.z)+1.,LOOP)-1.; float g=wrap(T-(t1-dir*f.x/TC.z)); float in0=smoothstep(.16,.5,a)*(g<0.?smoothstep(-.12,-.40,g):1.); if(a<.1||in0<.02) continue;
    float rn=h1(k*3.1+dir*31.), life=mix(.55,1.9,rn*rn*rn), y=clamp(p.y/f.y,0.,1.05), v=2.*y-1.;
    float r=(mix(.020,.034,rn)*(1.-a/life)*(.40+.60*v*v)+.010*(v*v-.6)*(1.-smoothstep(life*.6,life*1.25,a)))*in0*(1.-smoothstep(.93,1.03,p.y/f.y));
    float x=f.x+.012*sin(y*5.+rn*TAU)*(1.-y);
    float d=(length(p.xz-vec2(x,0.))-r)*.75; d=max(d,p.y-f.y-.02); if(r<.0012||a>life*1.3) d=9.;
    float q2=h1(k*5.3+dir*7.); if(q2>.74){ float L=(.03+.55*(q2-.74))*smoothstep(.2,1.4,a)*(1.+.25*sin(TAU*T/LOOP*2.+rn*TAU)); float yb=f.y-L, tt=clamp((p.y-yb)/(L+.02),0.,1.);
      float rr=mix(.0125,.0045,smoothstep(0.,.35,tt))+.016*smoothstep(.55,1.,tt); rr*=in0; vec3 c0=vec3(p.x-f.x,p.y-clamp(p.y,yb,f.y+.02),p.z); d=min(d,(length(c0)-rr)*.85); }
    float b=a-life*.62; if(b>0.&&rn>.45){ float yy=f.y*.5-.9*b*b; float R0=.017; vec3 z=p-vec3(x,yy,0.); z.y*=.8; d=min(d,yy>-.05?length(z)-R0:9.);}
    m=smin(m,d+(1.-in0)*.14,.02);
  }
  return m;
}
float spikes(vec3 p,float t0,float dir,float seed){ // the thing that travels: the pool stands up in thorns, closes over the name, sinks
  const float D=.105; float c=round(p.x/D), m=9.;
  for(float i=-4.;i<=4.;i++){ float k=c+i, r1=h1(k+seed), r2=h1(k*1.7+seed+9.), x0=k*D+(r1-.5)*.06;
    float a=wrap(T-(t0+dir*x0/TC.z)); a+=(r2-.5)*.22; if(a<-.75||a>1.25) continue;
    float e=bump(a,.62,1.05); e=e*e*(3.-2.*e);
    float h=(TOP*mix(.62,1.12,r1))*e-.06; float z0=(r2-.5)*.20*(1.-.3*e);
    float u=clamp((p.y+.1)/(h+.1),0.,1.), rb=min(mix(.085,.13,r2)*smoothstep(0.,.45,e),(h+.1)*.55); if(h<.0) continue;
    float ra=rb*pow(1.-u,.85)*(1.+.25*sin(u*9.-a*5.+r1*TAU)*(1.-u))+.002;
    float ln=clamp(h/.6,.0,1.2); vec2 ax=vec2(x0+ln*dir*(.16*u*u*(1.-smoothstep(-.1,.8,a))-.10*u*u*smoothstep(0.,.8,a))+ln*.02*sin(u*6.+r2*TAU),z0*(1.-u*.6));
    float d=(length(p.xz-ax)-ra)*.58/sqrt(1.+2.2*rb*rb/((h+.1)*(h+.1))); if(p.y>h) d=max(d,(p.y-h)*.7);
    m=smin(m,d,.075);
  }
  return m;
}
float pool(vec2 q){
  float a=wrap(T-(TC.x-q.x/TC.z)), b=wrap(T-(TC.y+q.x/TC.z));
  float g=exp(-q.y*q.y/.22);
  float h=.10*g*(bump(a,.8,1.1)+bump(b,.8,1.1));
  float r=length(q*vec2(.55,1.)); // the wake runs outward and dies
  h+=.010*exp(-q.y*q.y*.35)*(sin((a*2.2-abs(q.y)*2.6)*TAU*.5)*exp(-max(a,0.)*1.5)*smoothstep(0.,.35,a)+sin((b*2.2-abs(q.y)*2.6)*TAU*.5)*exp(-max(b,0.)*1.5)*smoothstep(0.,.35,b));
  float far=1./(1.+max(-q.y,0.)*.9);
  h+=(.020*n3(vec3(q*vec2(1.1,1.5),1.)+cyc)+.0030*n3(vec3(q*vec2(3.2,4.),5.)+cyc*2.))*far;
  return h;
}
float map(vec3 p){
  float d=(p.y-pool(p.xz))*.85;
  if(abs(p.z)<.5&&p.y<TOP*1.35+.1){
    float a=wrap(T-(TC.x-p.x/TC.z)), b=wrap(T-(TC.y+p.x/TC.z));
    // between the two passes the second name stands, otherwise the first
    bool sec=T>TC.x-p.x/TC.z&&T<TC.y+p.x/TC.z;
    float age=abs(a)<abs(b)?a:b; 
    float n=name(sec,p,sec?BOX.w:BOX.z,age);
    bool one=abs(a)<abs(b); // only the nearer of the two passes can be felt here
    float s=spikes(p,one?TC.x:TC.y,one?-1.:1.,one?11.:57.);
    float th=feet(sec,p,sec?TC.x:TC.y,sec?TC.y:TC.x,sec?-1.:1.,64.);
    float e=bump(age,.5,.8);
    n=smin(n,th,.03);
    n=smin(n,s,.03+.09*e);
    d=smin(d,n,.055+.05*e);
  } else d=min(d,max(abs(p.z)-.45,p.y-TOP*1.35)+.05>0.?max(.05,max(abs(p.z)-.42,p.y-TOP*1.35-.02)):d);
  return d;
}
uniform int ZERO;
vec3 nor(vec3 p,float e){vec3 n=vec3(0);for(int i=ZERO;i<4;i++){vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.);n+=k*map(p+k*e);}return normalize(n);}
float march(vec3 ro,vec3 rd,float t,float far,int n){
  float d=1.;
  for(int i=0;i<n;i++){vec3 p=ro+rd*t;d=map(p);if(d<.0004*(1.+t*.3))return t;t+=d*.78;if(t>far||(rd.y>0.&&p.y>TOP*1.4))return -1.;}
  return d>.004?-1.:t;
}
float strip(vec3 ro,vec3 rd,vec3 c,vec3 u,vec3 v,vec2 s,float soft){ // a lamp: a long thin rectangle
  vec3 n=cross(u,v);float q=dot(rd,n);if(abs(q)<1e-4)return 0.;float t=dot(c-ro,n)/q;if(t<0.)return 0.;vec3 h=ro+rd*t-c;vec2 a=abs(vec2(dot(h,u),dot(h,v)))-s;
  return smoothstep(soft,-soft,max(a.y,0.)+max(a.x*.25,0.));}
const vec3 COLD=vec3(.70,.88,1.);
float CALM=1.;
vec3 env(vec3 ro,vec3 rd){
  vec3 c=vec3(0);
  float s=sin(TAU*T/LOOP), k=cos(TAU*T/LOOP);
  c+=COLD*7.*strip(ro,rd,vec3(.2*s,2.2,-1.7),vec3(1,0,0),normalize(vec3(0,.6,.8)),vec2(2.8,.26),.12);
  c+=COLD*2.6*strip(ro,rd,vec3(0,3.0,2.2),vec3(1,0,0),normalize(vec3(0,.6,-.8)),vec2(1.9,.26),.16);
  c+=COLD*5.5*strip(ro,rd,vec3(-3.6,.9,.0),vec3(0,1,0),normalize(vec3(.45,0,.9)),vec2(1.3,.34),.14);
  c+=vec3(.58,.78,1.)*5.5*strip(ro,rd,vec3(3.6,.9,.0),vec3(0,1,0),normalize(vec3(-.45,0,.9)),vec2(1.3,.34),.14);
  c+=COLD*3.2*strip(ro,rd,vec3(-3.4*k,1.3,3.4),vec3(.25,.97,0),vec3(.97,-.25,0),vec2(1.5,.16),.12);
  c*=K[2];
  // a wide dim sky, brightest a little above the horizon: it gives the black its body
  float e=(rd.y-.62)/.40; c+=vec3(.50,.74,1.)*K[7]*CALM*exp(-e*e)*(.75+.25*rd.x*rd.x)*mix(K[3],1.,smoothstep(-.35,.45,rd.z));
  // a breath of blue far behind: it only shows where the liquid turns away from us
  if(rd.z<0.){vec3 h=ro+rd*((-5.-ro.z)/rd.z);float g=exp(-dot(h.xy-vec2(0,.9),(h.xy-vec2(0,.9))*vec2(.10,.42)));c+=vec3(.36,.62,.90)*.30*K[0]*g;}
  return c;
}
vec3 haze(vec3 ro,vec3 rd){vec3 h=ro+rd*((-5.-ro.z)/rd.z);float g=exp(-dot(h.xy-vec2(0,K[4]),(h.xy-vec2(0,K[4]))*vec2(K[5],K[6])));return vec3(.34,.62,.92)*.05*K[1]*g;}
float oval(){vec2 q=abs(gl_FragCoord.xy/R*2.-1.);q.y=max(q.y,.0);float l=pow(q.x,2.6)+pow(q.y,2.6);return smoothstep(1.,-.5,l)*1.25;}
vec3 shade(vec3 ro,vec3 rd){
  vec3 col=vec3(0),w=vec3(1);
  float t=ro.z-3.2; if(rd.y<0.) t=clamp((ro.y-.24)/-rd.y,2.,t); t=march(ro,rd,t,18.,460);
  float V=oval(); vec3 hz=haze(ro,rd)*V; if(t<0.) return hz; float fog=1.-exp(-max(t-ro.z-.6,0.)*.55);
  vec3 p0=ro+rd*t; { float a=wrap(T-(TC.x-p0.x/TC.z)), c=wrap(T-(TC.y+p0.x/TC.z)); CALM=mix(1.,.34,bump(abs(a)<abs(c)?a:c,.55,.75)); }
  w*=mix(V,1.,smoothstep(.0,.10,p0.y)*smoothstep(.5,.3,abs(p0.z)));
  for(int b=0;b<3;b++){
    vec3 p=ro+rd*t,n=nor(p,.0011+.0005*float(b));
    float f=.055+.945*pow(1.-clamp(dot(n,-rd),0.,1.),5.);
    w*=f; rd=reflect(rd,n); if(dot(rd,n)<.02) rd=normalize(rd+n*.03);
    ro=p+n*.006;
    if(max(w.x,w.z)<.0015) break;
    t=b<2?march(ro,rd,.01,9.,130):-1.;
    if(t<0.){col+=w*env(ro,rd);break;}
  }
  return mix(col,hz,fog);
}
void main(){
  cyc=1.15*vec3(cos(TAU*T/LOOP),sin(TAU*T/LOOP),.5*sin(TAU*T/LOOP+1.));
  vec2 u=(gl_FragCoord.xy+J-.5*R)/R.x*2.*HALF;
  float s=TAU*T/LOOP;
  vec3 ro=vec3(.10*sin(s),CAMY+.42+.02*cos(s),8.),ta=vec3(0,CAMY,0);
  vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),up=cross(r,f);
  vec3 rd=normalize(f*8.+r*u.x+up*u.y);
  vec2 q=min(gl_FragCoord.xy,R-gl_FragCoord.xy)/R.x; // the last few points on every side are black
  float v=smoothstep(.0,.022,min(q.x,q.y))*smoothstep(.0,.13,gl_FragCoord.y/R.y);
  o=vec4(min(shade(ro,rd),vec3(24.))*v,1);
}
