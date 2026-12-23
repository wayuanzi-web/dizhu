// 說明文字不能跟局面矛盾；叫牌線索；底牌炸彈機率；求解器帶牌
require('./load.js'); let bad=0; const F=(m,...x)=>{ if(bad++<8) console.log('FAIL',m,...x); }, rng=mulberry(77); let n=0;
for(let g=0;g<600;g++){ const d=randDeck(rng), hs=[0,17,34].map(o=>cntOf(d.slice(o,o+17))), bot=cntOf(d.slice(51)), L=g%3; for(let i=0;i<15;i++) hs[L][i]+=bot[i]; const S={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]}; S.n[L]=20; const bl=bot.slice();
 while(true){ const me=S.turn, mv=policy(S,me,2); if(me===0){ n++; const isL=L===0, t=reasonFor(S,0,mv).join(''), sit=situation(S,0,isL?null:bl).join('');
   if(isL&&/放地主|你在地主上家/.test(t)) F('地主卻說農民的話',t); if(/你在地主上家|下一個就是/.test(t)&&nextP(0)!==L) F('不是上家',t);
   if(/2 和王留著/.test(t)&&!(S.h[0][12]||S.h[0][13]||S.h[0][14])) F('沒有2和王',t); if(/隊友出得小/.test(t)&&S.last.m>=11) F('隊友出大',t); if(/NaN|undefined|1[0-9][1-9]%/.test(t+sit)) F('壞字',sit); }
  if(me===L&&mv.t) mv.c.forEach(r=>{ if(bl[r]>0) bl[r]--; }); applyMove(S,me,mv); if(!S.n[me]) break; } }
let t0=Date.now(), a=0,b=0,c=0; for(let g=0;g<40&&c<14;g++){ let h; do h=cntOf(randDeck(rng).slice(0,17)); while(!(bidEst(h)>0.42&&bidEst(h)<0.5)); c++; const e=new BidEvaluator(h,0,260,g+1), log=[{who:1,v:0,stage:'call'},{who:2,v:0,stage:'call'}], f=new BidEvaluator(h,0,260,g+1,bidLimits(log,'score',0,[0,2,2]),-1); e.step(1e9); f.step(1e9); a+=e.wL/260; b+=f.wL/260; }
console.log('句子',n,'；邊緣牌當地主勝率 不看叫牌',(100*a/c).toFixed(1),'前兩家都不叫',(100*b/c).toFixed(1),'每次',Math.round((Date.now()-t0)/c/2)+'ms'); if(b<=a) F('叫牌線索沒作用');
const h=parseCode('TTTTJJJQ'); if(!genAll(h,null).some(m=>m.c.length===8&&m.t===T_PL1)) F('求解器漏飛機');
const S=(land)=>{ const x={h:[parseCode('34677889'),parseCode('TTTTJJJQ'),parseCode('T')],n:[8,1,3],land,turn:0,last:mk(T_S,5,1,[5]),lw:2,pl:zero15(),bombs:0,np:[1,1,1]}; x.h[0][12]=1; x.n[0]=9; return x; };
if(policy(S(1),0,2).m!==12) F('地主剩一張沒有蓋住隊友',policy(S(1),0,2));
console.log(bad?'失敗 '+bad:'t9 全部通過'); process.exit(bad?1:0);
