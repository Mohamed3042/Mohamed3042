// node make/liquid/farm.cjs: records the clip for the farm window (cap_farms)
const {chromium}=require('playwright-core');const fs=require('fs');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});const c=await b.newContext({viewport:{width:400,height:640},deviceScaleFactor:2.5,isMobile:true,hasTouch:true});const p=await c.newPage();
await p.goto('https://mohamed3042.github.io/mk-farm-prototype/',{waitUntil:'load'});await p.waitForTimeout(3500);await p.mouse.move(200,420);
const out=__dirname+'/cap_farms';fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);const s=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};let y=0;
for(let i=0;i<142;i++){const n=Math.round(330*s((i-62)/62));if(n!==y){await p.mouse.wheel(0,n-y);y=n;await p.waitForTimeout(40)}await p.screenshot({path:`${out}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92,clip:{x:0,y:58,width:400,height:500}})}
console.log('farm captured, scrolled',y);await b.close()})().catch(e=>{console.log('ERR',String(e).slice(0,400));process.exit(1)})
