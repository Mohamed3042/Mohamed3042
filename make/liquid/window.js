// a real clip behind a wall of black liquid; once per loop the liquid pours over it and the clip starts again
const WLAST=LAST.replace('uniform sampler2D S;','uniform sampler2D S,W;').replace('o=vec4(c,1);}','vec4 t=texelFetch(W,ivec2(p.x,R.y-1.-p.y),0); c=mix(c,t.rgb/max(t.a,1e-3),t.a); o=vec4(c,1);}');
let wt=[];
function picTex(i,src,w,h){gl.activeTexture(gl.TEXTURE0+i);if(!wt[i]){wt[i]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,wt[i]);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)}else gl.bindTexture(gl.TEXTURE_2D,wt[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src)}
async function setupWin(o){st=o;await document.fonts.ready;const c=document.getElementById('c');c.width=o.W;c.height=o.H;gl=c.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false,powerPreference:'high-performance'});gl.getExtension('EXT_color_buffer_float');
 P=prog(gl,await (await fetch('window.frag')).text());Q=prog(gl,WLAST);wt=[];
 o.acc=tex(gl,4,o.W,o.H,null,0);o.fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,o.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,o.acc,0);
 const w=document.createElement('canvas');w.width=o.W;w.height=o.H;const g=w.getContext('2d');g.textBaseline='alphabetic';for(const t of o.words){g.font=t.font;g.fillStyle=t.fill;g.textAlign=t.align||'left';g.fillText(t.text,t.x,t.y)}
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);picTex(5,w);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 o.cv=[0,1].map(()=>{const k=document.createElement('canvas');k.width=o.tw;k.height=o.th;return k})}
const cache=new Map;async function pic(u){if(!cache.has(u)){if(cache.size>6)cache.delete(cache.keys().next().value);const i=new Image;i.src=u;await i.decode();cache.set(u,i)}return cache.get(u)}
async function frameWin(t,spp,a,b){const o=st;for(const[i,u]of[[0,a],[1,b]]){const m=await pic(u),k=o.cv[i].getContext('2d'),r=o.crop;k.imageSmoothingQuality='high';k.filter=o.filter||'none';k.drawImage(m,r[0],r[1],r[2],r[3],0,0,o.tw,o.th);picTex(i,o.cv[i])}
 gl.bindFramebuffer(gl.FRAMEBUFFER,o.fb);gl.viewport(0,0,o.W,o.H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(P);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 gl.uniform1i(U('OLD'),0);gl.uniform1i(U('NEW'),1);gl.uniform2f(U('R'),o.W,o.H);gl.uniform1f(U('LOOP'),o.loop);gl.uniform4fv(U('WIN'),o.win);gl.uniform3fv(U('FALL'),o.fall);
 for(let s=0;s<spp;s++){gl.uniform2f(U('J'),(s*.7548776662+.5)%1-.5,(s*.5698402910+.5)%1-.5);gl.uniform1f(U('T'),t+((s+.5)/spp-.5)*.022);gl.drawArrays(gl.TRIANGLES,0,3);gl.flush();gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,new Float32Array(4))}
 gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(Q);const u=n=>gl.getUniformLocation(Q,n);gl.uniform1i(u('S'),4);gl.uniform1i(u('W'),5);gl.uniform2f(u('R'),o.W,o.H);gl.uniform1f(u('N'),spp);gl.uniform1f(u('E'),1.3);gl.uniform1f(u('G'),1.6);gl.drawArrays(gl.TRIANGLES,0,3);
 const B=await new Promise(r=>gl.canvas.toBlob(r,'image/png'));const z=new Uint8Array(await B.arrayBuffer());let x='';for(let i=0;i<z.length;i+=32768)x+=String.fromCharCode.apply(null,z.subarray(i,i+32768));return btoa(x)}
