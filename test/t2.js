require('./load.js');
// self-play: random deal, landlord = seat with best bidEst; verify legality; stats
const N=+process.argv[2]||2000, lv=[+process.argv[3]||2,+process.argv[4]||2,+process.argv[5]||2];
let rng=mulberry(11), lw=0, moves=0, t0=Date.now(), bombs=0, spring=0, bad=0, splitCalls=0;
for(let g=0;g<N;g++){
  let d=[]; for(let i=0;i<13;i++) for(let j=0;j<4;j++) d.push(i); d.push(13,14); shuffleArr(d,rng);
  let hs=[cntOf(d.slice(0,17)),cntOf(d.slice(17,34)),cntOf(d.slice(34,51))], bot=cntOf(d.slice(51));
  let L=0; for(let i=1;i<3;i++) if(bidEst(hs[i])>bidEst(hs[L])) L=i;
  for(let i=0;i<15;i++) hs[L][i]+=bot[i];
  let S={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]}; S.n[L]=20;
  let w=-1, guard=0;
  while(guard++<500){
    const who=S.turn, free=!S.last||S.lw===who;
    const mv=policy(S,who,lv[who]); moves++;
    if(mv.t){
      const ints=classify(mv.c);
      if(!ints.some(x=>x.t===mv.t&&x.m===mv.m&&x.l===mv.l)) { bad++; console.log('illegal type',mvName(mv)); }
      if(!free&&!canBeat(mv,S.last)){ bad++; console.log('cannot beat',mvName(mv),mvName(S.last)); }
      const s=sub(S.h[who],mv); if(s.some(x=>x<0)){ bad++; console.log('not owned',mvName(mv),codeOf(S.h[who])); }
    } else if(free){ bad++; console.log('pass on free'); break; }
    applyMove(S,who,mv);
    if(S.n[who]===0){ w=who; break; }
  }
  if(w<0){ bad++; console.log('no winner'); continue; }
  if(w===L) lw++; bombs+=S.bombs; if(outcomeMult(S,w)>Math.pow(2,S.bombs)) spring++;
}
const dt=Date.now()-t0;
console.log(`games ${N} lv ${lv} landlord win ${(100*lw/N).toFixed(1)}%  moves/game ${(moves/N).toFixed(1)}  ms/game ${(dt/N).toFixed(2)}  bombs/game ${(bombs/N).toFixed(2)} spring ${(100*spring/N).toFixed(1)}%  bad ${bad}`);

process.exit(bad?1:0);
