require('./load.js');
// MC bots vs policy bots. args: N, mcSeats mask (e.g. "L" landlord uses MC, "F" farmers use MC, "A" all), worlds
const N=+process.argv[2]||100, who=process.argv[3]||'F', NW=+process.argv[4]||40, seed0=+process.argv[5]||21;
let rng=mulberry(seed0), lwMC=0, lwBase=0, t0=Date.now();
function deal(){
  let d=[]; for(let i=0;i<13;i++) for(let j=0;j<4;j++) d.push(i); d.push(13,14); shuffleArr(d,rng);
  let hs=[cntOf(d.slice(0,17)),cntOf(d.slice(17,34)),cntOf(d.slice(34,51))], bot=cntOf(d.slice(51));
  let L=0; for(let i=1;i<3;i++) if(bidEst(hs[i])>bidEst(hs[L])) L=i;
  return {hs,bot,L};
}
function play(D,useMC,gseed){
  let hs=D.hs.map(h=>h.slice()), L=D.L; for(let i=0;i<15;i++) hs[L][i]+=D.bot[i];
  let S={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]}; S.n[L]=20;
  let botLeft=D.bot.slice(), k=0;
  while(true){ const w=S.turn; let mv;
    const mc=useMC&&((who==='A')||(who==='L'&&w===L)||(who==='F'&&w!==L));
    mv=mc?mcChoose(S,w,w===L?null:botLeft,NW,gseed*1000+(k++)):policy(S,w,2);
    if(w===L&&mv.t) for(const r of mv.c) if(botLeft[r]>0) botLeft[r]--;
    applyMove(S,w,mv); if(S.n[w]===0) return w===L; }
}
for(let g=0;g<N;g++){ const D=deal(); if(play(D,true,g+1)) lwMC++; if(play(D,false,g+1)) lwBase++; }
console.log(`N=${N} MC seats=${who} worlds=${NW}: landlord win with MC ${(100*lwMC/N).toFixed(1)}%  baseline(all policy) ${(100*lwBase/N).toFixed(1)}%  ${((Date.now()-t0)/N/1000).toFixed(2)} s/game`);
