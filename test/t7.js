require('./load.js');
// 多加「別的拆法」有沒有用：同樣的牌，兩邊都讀牌，CAND_ALT 0 vs 4。args: N who(L/F) worlds seed
const N=+process.argv[2]||150, who=process.argv[3]||'L', NW=+process.argv[4]||60, seed0=+process.argv[5]||41;
let rng=mulberry(seed0), res=[0,0,0], t0=Date.now(), tt=[0,0];
function deal(){ let d=[]; for(let i=0;i<13;i++) for(let j=0;j<4;j++) d.push(i); d.push(13,14); shuffleArr(d,rng);
  let hs=[cntOf(d.slice(0,17)),cntOf(d.slice(17,34)),cntOf(d.slice(34,51))], bot=cntOf(d.slice(51)); let L=0; for(let i=1;i<3;i++) if(bidEst(hs[i])>bidEst(hs[L])) L=i; return {hs,bot,L}; }
function play(D,mode,gseed){
  let hs=D.hs.map(h=>h.slice()), L=D.L; for(let i=0;i<15;i++) hs[L][i]+=D.bot[i];
  let S={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]}; S.n[L]=20;
  let botLeft=D.bot.slice(), k=0, hist=[];
  while(true){ const w=S.turn; let mv; const mc=mode>0&&((who==='L'&&w===L)||(who==='F'&&w!==L));
    if(mc){ const t=Date.now(); CAND_ALT=mode===2?4:0; mv=mcChoose(S,w,w===L?null:botLeft,NW,gseed*1000+(k++),hist,[2,2,2]); tt[mode-1]+=Date.now()-t; } else mv=policy(S,w,2);
    if(w===L&&mv.t) for(const r of mv.c) if(botLeft[r]>0) botLeft[r]--;
    hist.push({who:w,mv:mv}); applyMove(S,w,mv); if(S.n[w]===0) return w===L; }
}
for(let g=0;g<N;g++){ const D=deal(); for(let m=0;m<3;m++) if(play(D,m,g+1)) res[m]++; }
console.log(`N=${N} seats=${who} worlds=${NW}: landlord win — all policy ${(100*res[0]/N).toFixed(1)}%, no-alt ${(100*res[1]/N).toFixed(1)}%, alt4 ${(100*res[2]/N).toFixed(1)}%  time no-alt ${(tt[0]/N/1000).toFixed(2)}s alt4 ${(tt[1]/N/1000).toFixed(2)}s per game`);
