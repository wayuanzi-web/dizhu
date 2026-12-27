// 冠軍教練的勝率準不準：教練坐「你」的位置，照遊戲的叫分流程與電腦打完整局，記下每個決定的原始勝率與最後輸贏。
// args: 座位(L 地主|F 農民) 對手等級(2 普通|3 高手|4 大師) 種子 秒數 輸出檔 [教練用叫牌線索 0/1] [高手電腦地主也用 0/1]
require('./load.js'); require('./net.js'); const fs=require('fs');
const [,,side,lvs,seed,sec,out,b1,b2]=process.argv, lv=+lvs, BC=+b1||0, BB=+b2||0, rng=mulberry(+seed), t0=Date.now(), fo=fs.openSync(out,'w'); let n=0,w=0,nd=0,td=0;
while(Date.now()-t0<+sec*1000){
  let hs,bc,log,L,first,c0; while(true){ const d=randDeck(rng); hs=[0,17,34].map(o=>cntOf(d.slice(o,o+17))); bc=cntOf(d.slice(51)); first=Math.floor(rng()*3); log=[]; L=-1; let hi=0; for(let i=0;i<3&&hi<3;i++){ const p=(first+i)%3, v=botBidScore(hs[p],hi,2,rng()); log.push({who:p,v,stage:'call'}); if(v){ hi=v; L=p; } } if(L>=0) break; }
  const me=side==='L'?L:(L+1+Math.floor(rng()*2))%3, P=[], clue=p=>({lim:bidLimits(log,'score',p,[2,2,2]),bot:bc}), pre=log.slice(0,Math.max(0,log.findIndex(e=>e.who===me)));
  if(side==='L'||pre.some(e=>e.who===L)){ const be=new BidEvaluator(hs[me],me,160,n+1,bidLimits(pre,'score',me,[2,2,2]),side==='F'?L:undefined); be.step(1e9); P.push(['B',(side==='L'?be.wL:be.wF)/be.k,54]); }
  const S={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]}, hist=[], bl=bc.slice(); for(let i=0;i<15;i++) hs[L][i]+=bc[i]; S.n[L]=20;
  while(true){ const p=S.turn, sd=n*1000+hist.length; let mv;
    if(p===me){ const c=candMoves(S,p); if(c.length===1) mv=c[0]; else { const t=Date.now(), ev=new Evaluator(knownOf(S,p,p===L?null:bl,hist,[lv,lv,lv],0,BC?clue(p):null),baseOf(S),c,160,sd); ev.step(1e9);
        const b=pickFromEval(ev,0.015); mv=c[b]; td+=Date.now()-t; nd++; P.push(['P',ev.w[b]/ev.k,S.n[0]+S.n[1]+S.n[2]]); } }
    else if(lv===2) mv=policy(S,p,2); else if(lv===4){ const o=netPlay(L,p,S.h[p],hist,S.last&&S.lw!==p?S.last:null); mv=o.moves[o.best]; }
    else mv=p===L?mcChoose(S,p,null,90,sd,hist,[3,3,3],0,BB?clue(p):null):farmPick(S,p,farmBy(hist));
    if(p===L) mv.c.forEach(r=>{ if(bl[r]>0) bl[r]--; }); hist.push({who:p,mv}); applyMove(S,p,mv); if(!S.n[p]){ const win=(p===L)===(me===L)?1:0; w+=win; P.forEach(x=>fs.writeSync(fo,[n,x[0],x[1].toFixed(4),x[2],win].join(' ')+'\n')); break; } }
  n++; }
console.log(JSON.stringify({side,lv,BC,BB,n,win:+(100*w/n).toFixed(1),se:+(100*Math.sqrt(w/n*(1-w/n)/n)).toFixed(1),ms:Math.round(td/nd)}));
