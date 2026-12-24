// node make/liquid/capture.cjs cap_port cap_cinema: records the clips for the portfolio and cinema windows, 15 pictures a second
const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path');
const B='https://mohamed3042.github.io/';
const jobs={
 cap_port:{url:B+'flagship-portfolio/',s:9.2},
 cap_cinema:{url:B+'mk-cinema/?demo',s:14.2,act:async p=>{await p.waitForTimeout(4000);await p.mouse.move(560,350);await p.mouse.wheel(0,300);await p.waitForTimeout(5000);await p.keyboard.press('ArrowDown')}},
};
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist']});
for(const n of process.argv.slice(2)){const j=jobs[n],out=path.join(__dirname,n),shots=[];const p=await b.newPage({viewport:{width:1120,height:700}});
 await p.goto(j.url,{waitUntil:'load',timeout:60000});await p.waitForTimeout(5000);
 const c=await p.context().newCDPSession(p);c.on('Page.screencastFrame',f=>{shots.push([f.metadata.timestamp,f.data]);c.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})});
 await c.send('Page.startScreencast',{format:'jpeg',quality:92,everyNthFrame:1});const t0=Date.now();if(j.act)await j.act(p);await p.waitForTimeout(Math.max(0,j.s*1000-(Date.now()-t0)));await c.send('Page.stopScreencast');
 fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);let k=0;const N=Math.floor((shots.at(-1)[0]-shots[0][0])*15);
 for(let i=0;i<N;i++){while(k+1<shots.length&&shots[k+1][0]-shots[0][0]<=i/15)k++;fs.writeFileSync(path.join(out,String(i).padStart(4,'0')+'.jpg'),Buffer.from(shots[k][1],'base64'))}
 console.log(n,shots.length,'recorded,',N,'kept');await p.close()}
await b.close()})().catch(e=>{console.error(String(e).slice(0,400));process.exit(1)})
