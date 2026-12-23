require('./load.js');
// print one game log; arg seed ; RANDL=1 random landlord stats
const seed=+process.argv[2]||3, show=process.argv[3]!=='stat';
function play(rng,randL,log){
  let d=[]; for(let i=0;i<13;i++) for(let j=0;j<4;j++) d.push(i); d.push(13,14); shuffleArr(d,rng);
  let hs=[cntOf(d.slice(0,17)),cntOf(d.slice(17,34)),cntOf(d.slice(34,51))], bot=cntOf(d.slice(51));
  let L=0; if(randL) L=Math.floor(rng()*3); else for(let i=1;i<3;i++) if(bidEst(hs[i])>bidEst(hs[L])) L=i;
  for(let i=0;i<15;i++) hs[L][i]+=bot[i];
  let S={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]}; S.n[L]=20;
  if(log){ for(let i=0;i<3;i++) console.log((i===L?'地主':'農民')+i, codeOf(S.h[i]), split(S.h[i]).combos.map(mvName).join(' | ')); }
  while(true){ const who=S.turn; const mv=policy(S,who,2); if(log) console.log((who===L?'地':'農')+who, mvName(mv).padEnd(22), '剩', S.n[who]-mv.c.length, ' 手牌', codeOf(sub(S.h[who],mv))); applyMove(S,who,mv); if(S.n[who]===0) return who===L; }
}
if(show){ play(mulberry(seed),false,true); }
else { let rng=mulberry(seed), w=0, N=3000; for(let i=0;i<N;i++) if(play(rng,true,false)) w++; console.log('random landlord win',(100*w/N).toFixed(1)); }
