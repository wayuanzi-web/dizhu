// 大師勝率校正檢查：顯示的勝率 → 實際贏的比例（大師互打）。args: 秒數 種子
require('./load.js'); require('./net.js');
const rng=mulberry(+process.argv[3]||1234),t0=Date.now(),B=[0,1].map(()=>Array.from({length:10},()=>[0,0,0])); let mt=0;
while(Date.now()-t0<(+process.argv[2]||60)*1000){ const d=randDeck(rng), hs=[0,17,34].map(o=>cntOf(d.slice(o,o+17))),bot=cntOf(d.slice(51)); let L=0; for(let i=1;i<3;i++) if(bidEst(hs[i])>bidEst(hs[L])) L=i; for(let i=0;i<15;i++) hs[L][i]+=bot[i]; const S={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]},hist=[],P=[]; S.n[L]=20;
 while(true){ const me=S.turn,t=Date.now(),o=netPlay(L,me,S.h[me],hist,S.last&&S.lw!==me?S.last:null); mt=Math.max(mt,Date.now()-t); if(o.moves.length>1) P.push([me===L?0:1,netRate(o.q[o.best],me===L)]); const mv=o.moves[o.best]; hist.push({who:me,mv}); applyMove(S,me,mv); if(!S.n[me]){ P.forEach(([s,p])=>{ const k=Math.max(0,Math.min(9,Math.floor(p*10))),w=(me===L)===(s===0)?1:0; B[s][k][0]++; B[s][k][1]+=p; B[s][k][2]+=w; }); break; } } }
B.forEach((b,s)=>console.log(s?'農民':'地主',b.filter(x=>x[0]>60).map(x=>(100*x[1]/x[0]).toFixed(0)+'→'+(100*x[2]/x[0]).toFixed(0)+'('+x[0]+')').join(' '))); console.log('最慢一步',mt,'ms');
