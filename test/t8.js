// 農民規則新舊配對，對「會模擬的地主」。args: seed 秒數
require('./load.js');
const NEW={leadHi:10,block1:1,fThrMate:1.8,fThrLast:1.5}, OLD={leadHi:0,block1:0,fThrMate:1.3,fThrLast:0.9};
const rng=mulberry(+process.argv[2]||1), T=(+process.argv[3]||100)*1000, t0=Date.now(); let n=0,s=[0,0],p=[0,0],dq=0,dp=0;
function deal(){ const d=randDeck(rng), hs=[0,17,34].map(o=>cntOf(d.slice(o,o+17))), bot=cntOf(d.slice(51)); let L=0; for(let i=1;i<3;i++) if(bidEst(hs[i])>bidEst(hs[L])) L=i; for(let i=0;i<15;i++) hs[L][i]+=bot[i]; const S={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]}; S.n[L]=20; return S; }
function play(S0,mc){ const S=cloneS(S0), sv=[NEW,OLD]; let k=0; const F=Object.assign({},PP); while(true){ const me=S.turn, mv=(mc&&me===S.land)?(Object.assign(PP,OLD),mcChoose(S,me,null,20,n*1000+k++,null,null)):(Object.assign(PP,F),policy(S,me,2)); applyMove(S,me,mv); if(!S.n[me]){ Object.assign(PP,F); return me===S.land?1:0; } } }
while(Date.now()-t0<T){ const S0=deal(), r=[], q=[]; [OLD,NEW].forEach((F,i)=>{ Object.assign(PP,F); r[i]=play(S0,true); q[i]=play(S0,false); }); n++; for(let i=0;i<2;i++){ s[i]+=r[i]; p[i]+=q[i]; } if(r[0]!==r[1]) dq++; if(q[0]!==q[1]) dp++; }
console.log(JSON.stringify({n,mc:s,rule:p,dq,dp}));
