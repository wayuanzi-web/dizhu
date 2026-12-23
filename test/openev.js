// 明牌划不划算：照「攤牌前的模擬勝率」分組，比較同一副牌攤與不攤的地主勝率（地主：大師；農民：高手，攤牌後看得到牌）。args: 種子 秒數
require('./load.js'); require('./net.js'); const rng=mulberry(+process.argv[2]||1),T=(+process.argv[3]||60)*1000,t0=Date.now(),B={}; let k=0;
while(Date.now()-t0<T){ const d=randDeck(rng),hs=[0,17,34].map(o=>cntOf(d.slice(o,o+17))),bot=cntOf(d.slice(51)); let L=0; for(let i=1;i<3;i++) if(bidEst(hs[i])>bidEst(hs[L])) L=i; for(let i=0;i<15;i++) hs[L][i]+=bot[i];
  const S0={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]}; S0.n[L]=20; k++;
  const K=knownOf(S0,L,null),r2=mulberry(k); let w=0; for(let i=0;i<200;i++){ const S=cloneS(S0); S.h=sampleWorld(K,r2); if(rollout(S,null)===L) w++; } const p=w/200; if(p<0.7) continue;
  const res=[0,1].map(op=>{ const S=cloneS(S0),hist=[],bl=bot.slice(); while(true){ const me=S.turn; let mv; if(me===L){ const o=netPlay(L,me,S.h[me],hist,S.last&&S.lw!==me?S.last:null); mv=o.moves[o.best]; } else mv=mcChoose(S,me,op?null:bl,60,k*1000+hist.length,op?null:hist,[4,4,4],op); if(me===L) mv.c.forEach(r=>{ if(bl[r]>0) bl[r]--; }); hist.push({who:me,mv}); applyMove(S,me,mv); if(!S.n[me]) return me===L?1:0; } });
  const b=p>=0.9?'90+':p>=0.8?'80-90':'70-80'; B[b]=B[b]||[0,0,0]; B[b][0]++; B[b][1]+=res[0]; B[b][2]+=res[1]; }
console.log(JSON.stringify(B));
