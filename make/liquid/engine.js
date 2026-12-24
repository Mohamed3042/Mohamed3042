// distance pictures of the two names, then one long look at them through a ray marcher
function edt1(f,n,d,v,z){let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=1;q<n;q++){let s;do{const r=v[k];s=(f[q]+q*q-f[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=1e20}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const r=v[k];d[q]=(q-r)*(q-r)+f[r]}}
function edt(g,w,h){const n=Math.max(w,h),f=new Float64Array(n),d=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1);for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=g[y*w+x];edt1(f,h,d,v,z);for(let y=0;y<h;y++)g[y*w+x]=d[y]}for(let y=0;y<h;y++){for(let x=0;x<w;x++)f[x]=g[y*w+x];edt1(f,w,d,v,z);for(let x=0;x<w;x++)g[y*w+x]=Math.sqrt(d[x])}return g}
function blur(a,w,h,s){const r=Math.ceil(s*2.6),k=[];let t=0;for(let i=-r;i<=r;i++){const v=Math.exp(-i*i/(2*s*s));k.push(v);t+=v}const b=new Float32Array(w*h),c=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let i=-r;i<=r;i++)v+=k[i+r]*a[y*w+Math.min(w-1,Math.max(0,x+i))];b[y*w+x]=v/t}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let i=-r;i<=r;i++)v+=k[i+r]*b[Math.min(h-1,Math.max(0,y+i))*w+x];c[y*w+x]=v/t}return c}
// lines: [{text,font,size,x,y,dir}] in world units, y up from the pool
function field(lines,bx,by,cy){const W=2048,H=Math.round(W*by/bx),S=2,px=W/(2*bx);const c=document.createElement('canvas');c.width=W*S;c.height=H*S;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.textAlign='center';g.textBaseline='alphabetic';
 for(const l of lines){g.font=`${l.size*px*S}px ${l.font}`;g.direction=l.dir||'ltr';g.fillText(l.text,(bx+l.x)*px*S,(by+cy-l.y)*px*S)}
 const D=g.getImageData(0,0,W*S,H*S).data,N=W*S*H*S,a=new Float64Array(N),b=new Float64Array(N);for(let i=0;i<N;i++){const v=D[i*4+3]>127;a[i]=v?0:1e12;b[i]=v?1e12:0}
 edt(a,W*S,H*S);edt(b,W*S,H*S);const d=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const q=(y*S+j)*W*S+x*S+i;s+=a[q]-b[q]}d[y*W+x]=s/(S*S)/(px*S)}
 // for the soft ones: small pictures are enough
 const L=[blur(d,W,H,.0065*px),blur(d,W,H,.022*px),blur(d,W,H,.05*px),blur(d,W,H,.095*px)],o=new Float32Array(W*H*4);for(let i=0;i<W*H;i++)for(let k=0;k<4;k++)o[i*4+k]=L[k][i];
 // feet: the low points of the letters, one per cell
 const F=new Float32Array(64*4),low=new Float32Array(W).fill(9);for(let x=0;x<W;x++)for(let y=H-1;y>=0;y--)if(d[y*W+x]<-.004){low[x]=cy+by-(y+.5)/px;break}
 const cw=W/64;for(let k=0;k<64;k++){let m=9,mx=0;for(let x=k*cw;x<(k+1)*cw;x++)if(low[x]<m){m=low[x];mx=x}if(m<9&&m<(LOWMAX))F.set([mx/px-bx,m,1,0],k*4)}
 // two feet closer than a letter stroke become one
 for(let k=1;k<64;k++)if(F[k*4+2]&&F[(k-1)*4+2]&&F[k*4]-F[(k-1)*4]<.035)F[k*4+2]=0;
 return{W,H,o,F}}
let LOWMAX=9,gl,P,Q,st;
function tex(g,i,w,h,d,lin){const t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,w,h,0,g.RGBA,g.FLOAT,d);for(const k of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,lin?g.LINEAR:g.NEAREST);for(const k of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);return t}
function prog(g,fs){const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'],[g.FRAGMENT_SHADER,fs]]){const s1=g.createShader(t);g.shaderSource(s1,s);g.compileShader(s1);if(!g.getShaderParameter(s1,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s1));g.attachShader(p,s1)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p}
const LAST=`#version 300 es
precision highp float;out vec4 o;uniform sampler2D S;uniform vec2 R;uniform float N,E,G;
vec3 at(vec2 p){return texelFetch(S,ivec2(clamp(p,vec2(0),R-1.)),0).rgb/N;}
void main(){vec2 p=floor(gl_FragCoord.xy);vec3 c=at(p);
 vec3 g=vec3(0);float w=0.;for(int i=0;i<48;i++){float a=float(i)*2.39996,r=sqrt(float(i)+.5)*G;float k=exp(-float(i)*.055);g+=k*min(at(p+vec2(cos(a),sin(a))*r),vec3(6.));w+=k;}
 c+=.05*g/w; c*=E; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=max(c-.030,0.)/.970; o=vec4(c,1);}`;
async function setup(o){st=o;LOWMAX=o.lowmax||9;await document.fonts.ready;const c=document.getElementById('c');c.width=o.W;c.height=o.H;gl=c.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false,powerPreference:'high-performance'});gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');
 const a=field(o.a,o.bx,o.by,o.ca),b=field(o.b,o.bx,o.by,o.cb);tex(gl,0,a.W,a.H,a.o,1);tex(gl,1,b.W,b.H,b.o,1);tex(gl,2,64,1,a.F,0);tex(gl,3,64,1,b.F,0);
 P=prog(gl,await (await fetch(o.frag||'name.frag')).text());Q=prog(gl,LAST);
 st.acc=tex(gl,4,o.W,o.H,null,0);st.fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,st.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,st.acc,0);
 return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
const U=n=>gl.getUniformLocation(P,n);
async function frame(t,spp,shutter,type,q){const o=st;gl.bindFramebuffer(gl.FRAMEBUFFER,o.fb);gl.viewport(0,0,o.W,o.H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(P);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.enable(gl.SCISSOR_TEST);
 gl.uniform1i(U('A'),0);gl.uniform1i(U('ZERO'),0);gl.uniform1i(U('B'),1);gl.uniform1i(U('FA'),2);gl.uniform1i(U('FB'),3);gl.uniform2f(U('R'),o.W,o.H);gl.uniform1f(U('LOOP'),o.loop);gl.uniform1f(U('HALF'),o.half);gl.uniform1f(U('CAMY'),o.camy);gl.uniform4f(U('BOX'),o.bx,o.by,o.ca,o.cb);gl.uniform3f(U('TC'),o.t1,o.t2,o.v);gl.uniform1f(U('TOP'),o.top);gl.uniform1fv(U('K'),o.k);
 const px=new Uint8Array(4);
 for(let s=0;s<spp;s++){const fx=(s*.7548776662+.5)%1-.5,fy=(s*.5698402910+.5)%1-.5;gl.uniform2f(U('J'),fx,fy);const tt=((t+((s+.5)/spp-.5)*shutter)%o.loop+o.loop)%o.loop;gl.uniform1f(U('T'),tt);
  const n=o.tiles||4;for(let i=0;i<n;i++){const y0=Math.floor(o.H*i/n),y1=Math.floor(o.H*(i+1)/n);gl.scissor(0,y0,o.W,y1-y0);gl.drawArrays(gl.TRIANGLES,0,3);gl.flush()}
  if(s%2)gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,new Float32Array(4))}
 gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(Q);gl.uniform1i(gl.getUniformLocation(Q,'S'),4);gl.uniform2f(gl.getUniformLocation(Q,'R'),o.W,o.H);gl.uniform1f(gl.getUniformLocation(Q,'N'),spp);gl.uniform1f(gl.getUniformLocation(Q,'E'),o.exp||1);gl.uniform1f(gl.getUniformLocation(Q,'G'),o.W/1692*2.2);gl.drawArrays(gl.TRIANGLES,0,3);
 const b=await new Promise(r=>gl.canvas.toBlob(r,type||'image/png',q));const u=new Uint8Array(await b.arrayBuffer());let x='';for(let i=0;i<u.length;i+=32768)x+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(x)}
