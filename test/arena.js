// 複式比賽：同一副牌，換人坐。args: 地主 農民 seed 秒數。選手：novice policy high(90 個世界) champ(320 個世界) net farm(小農民腦，只能當農民)
require('./load.js'); require('./net.js');
const [,,A,B,seed,sec]=process.argv, rng=mulberry(+seed||1), T=(+sec||60)*1000, t0=Date.now(); let n=0,w=0,sw=0;
function pick(k,S,me,hist,bl,sd){ if(k==='net'){ const o=netPlay(S.land,me,S.h[me],hist,S.last&&S.lw!==me?S.last:null); return o.moves[o.best]; }
  if(k==='open') return mcChoose(S,me,null,90,sd,null,null,1);      // 農民看得到地主的牌
  if(k==='farm') return farmPick(S,me,farmBy(hist));
  if(k==='novice') return policy(S,me,1); if(k==='policy') return policy(S,me,2); return mcChoose(S,me,me===S.land?null:bl,k==='champ'?320:90,sd,hist,[2,2,2]); }
while(Date.now()-t0<T){ const d=randDeck(rng), hs=[0,17,34].map(o=>cntOf(d.slice(o,o+17))), bot=cntOf(d.slice(51)); let L=0; for(let i=1;i<3;i++) if(bidEst(hs[i])>bidEst(hs[L])) L=i; for(let i=0;i<15;i++) hs[L][i]+=bot[i];
  const S={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]}, hist=[], bl=bot.slice(); S.n[L]=20;
  while(true){ const me=S.turn, mv=pick(me===L?A:B,S,me,hist,bl,n*1000+hist.length); if(me===L) mv.c.forEach(r=>{ if(bl[r]>0) bl[r]--; }); hist.push({who:me,mv}); applyMove(S,me,mv); if(!S.n[me]){ if(me===L) w++; break; } } n++; }
console.log(JSON.stringify({land:A,farm:B,n,landWin:+(100*w/n).toFixed(1),se:+(100*Math.sqrt(w/n*(1-w/n)/n)).toFixed(1)}));
