// node make/liquid/window.cjs cinema out 12     (tile, folder, looks per frame): puts a recorded clip behind the liquid.
// A clip is a folder of numbered JPG pictures beside this file, 15 for every second.
const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path'),http=require('http');
const [,,names,outs,spp,list]=process.argv;const all=require('./tiles.cjs');
(async()=>{const srv=http.createServer((q,r)=>{fs.readFile(path.join(__dirname,'..',decodeURIComponent(q.url.split('?')[0])),(e,d)=>{if(e){r.writeHead(404);return r.end()}const f=q.url;r.writeHead(200,{'content-type':/html/.test(f)?'text/html':/js$/.test(f)?'text/javascript':/jpg/.test(f)?'image/jpeg':'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');await new Promise(r=>srv.once('listening',r));
const b=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--use-angle=d3d11']});
for(const sc of names.split(',')){const S=all[sc],out=outs+'_'+sc;fs.mkdirSync(out,{recursive:true});const p=await b.newPage();p.on('console',m=>console.log('page:',m.text().slice(0,300)));p.on('pageerror',e=>console.log('ERR',String(e).slice(0,1500)));
await p.goto(`http://127.0.0.1:${srv.address().port}/liquid/window.html`);await p.evaluate(s=>setupWin(s),S);
const clip=fs.readdirSync(path.join(__dirname,S.clip)).filter(f=>f.endsWith('.jpg')).sort();const at=t=>'/liquid/'+S.clip+'/'+clip[Math.max(0,Math.min(clip.length-1,Math.round((S.from+t)*15)))];
const n=Math.round(S.loop*S.fps),I=list?list.split(',').map(Number):[...Array(n).keys()];const t0=Date.now();
for(const i of I){const t=i/S.fps,F=`${out}/f${String(i).padStart(4,'0')}.png`;if(!list&&fs.existsSync(F))continue;const d=await p.evaluate(a=>frameWin(...a),[t,+spp,at(t),at(t>=S.fall[0]?t-S.loop:t)]);fs.writeFileSync(F,Buffer.from(d,'base64'));await p.waitForTimeout(30)}
console.log(sc,I.length,'frames',Date.now()-t0,'ms');await p.close()}
await b.close();srv.close()})().catch(e=>{console.error(String(e).slice(0,2000));process.exit(1)})
