const T=(W,H,win,words,o)=>({W,H,win,words,loop:6,fps:12,fall:[3.4,5.8,o.seed||1],...o});
const title='#e8f1f8',dim='#8fa3b3';
const tile=(a,b,o)=>T(820,660,[0,.16,.92,.58],[{text:a,font:'50px nr',fill:title,x:36,y:594},{text:b,font:'500 35px ss',fill:dim,x:36,y:639}],{tw:1000,th:630,...o});
// half a column wide on a PC
const half=(a,b,o)=>T(846,690,[0,.17,.92,.58],[{text:a,font:'54px nr',fill:title,x:38,y:616},{text:b,font:'500 40px ss',fill:dim,x:38,y:666}],{tw:1000,th:630,...o});
// half a column wide on a phone
const slim=(a,b,o)=>T(462,652,[0,.366,.90,.99],[{text:a,font:'56px nr',fill:title,x:28,y:556},{text:b,font:'500 44px ss',fill:dim,x:28,y:614}],{tw:640,th:704,...o});
const FARM='brightness(.7) contrast(1.25)';
module.exports={
 portfolio:T(1692,800,[0,.075,.93,.37],[{text:'The portfolio',font:'64px nr',fill:title,x:62,y:762},{text:'Hold still, and the watch runs.',font:'500 44px ss',fill:dim,x:1630,y:760,align:'right'}],{clip:'cap_port',from:2.6,crop:[0,0,1120,445],tw:1573,th:626,seed:5}),
 'portfolio-phone':tile('The portfolio','Hold still, and the watch runs.',{clip:'cap_port',from:2.6,crop:[420,180,700,441],seed:3}),
 cinema:half('A dark cinema','The only light in it is the film.',{clip:'cap_cinema',from:2.6,crop:[60,12,985,621],seed:7}),
 'cinema-phone':slim('A dark cinema','The film is the only light.',{clip:'cap_cinema',from:2.6,crop:[470,18,557,613],seed:7}),
 farm:half('A farm in Arabic','Run it. The sheep are invented.',{clip:'cap_farms',from:2.6,crop:[0,105,1000,630],seed:12,filter:FARM}),
 'farm-phone':slim('An Arabic farm','The sheep are invented.',{clip:'cap_farms',from:2.6,crop:[0,105,1000,1100],seed:12,filter:FARM}),
};
