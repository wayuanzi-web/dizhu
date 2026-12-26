/* 三家明牌求解：對照另外寫的笨方法（列舉所有子集、不記憶、不剪枝排序）；整局往回算要跟實際結果接得上 */
require('./load.js'); var rng=mulberry(12), bad=0, n=0, w=0;
function subsets(h){ var rs=listOf(h), o={}, s, i; for(s=1;s<1<<rs.length;s++){ var x=[]; for(i=0;i<rs.length;i++) if(s>>i&1) x.push(rs[i]); o[x.join()]=x; } return Object.values(o); }
function naive(h,who,last,lw,land){
  if(lw===who) last=null; var good=who===land, r=[];
  subsets(h[who]).forEach(function(x){ classify(x).forEach(function(m){ if(last&&!canBeat(m,last)) return; var g=h.slice(); g[who]=sub(h[who],m); r.push(cntN(g[who])?naive(g,nextP(who),m,who,land):who===land); }); });
  if(last) r.push(naive(h,nextP(who),last,lw,land));
  return r.indexOf(good)>=0?good:!good;
}
for(var i=0;i<1500;i++){
  var lo=Math.floor(rng()*9), d=randDeck(rng).filter(function(r){ return i%2||(r>=lo&&r<lo+4)||r>12; }), sz=[1+Math.floor(rng()*4),1+Math.floor(rng()*4),1+Math.floor(rng()*3)], p=0, h=sz.map(function(k){ p+=k; return cntOf(d.slice(p-k,p)); }), L=i%3, wh=Math.floor(rng()*3);
  var a=new Exact(L).landWins(h,wh,null,wh), b=naive(h,wh,null,wh,L); n++; if(a) w++; if(a!==b){ bad++; if(bad<5) console.log('不同',h.map(function(x){return listOf(x).join();}),wh,L,a,b); }
}
console.log('對照',n,'地主必勝',w,'錯',bad);
var fr=[], tn=0, sm=0, t0=Date.now(), N=400;
for(i=0;i<N;i++){
  var g=newGame({seed:i*101+9,mode:'score',lv:[2,2,2],first:i%3}); while(g.phase==='bid') gBid(g,bidEst(cntOf(ranksOf(g.cards[g.turn])))>0.45?3:0);
  while(g.phase==='play'){ var q=g.turn, mv=policy(simS(g),q,2); gPlay(g,q,idsForMove(g,q,mv)); }
  var E=new ExactReview(g).result(), k; fr.push(g.hist.length-E.from); tn+=E.turns.length;
  if(E.val[E.val.length-1]!==g.result.landWin) bad++;
  for(k=0;k<E.val.length-1;k++) if(E.val[k]!==E.val[k+1]){ sm++; if((g.hist[E.from+k].who===g.land)!==E.val[k]){ bad++; console.log('換邊的人不對',i,k); } }
  if(sm!==tn) bad++;
  E.turns.forEach(function(t){ if(!t.keep.length||t.keep.indexOf(t.mv)>=0){ bad++; console.log('守得住的出法不對',JSON.stringify(t)); } });
}
fr.sort(function(a,b){return a-b;}); console.log('整局',N,'可往回精算手數 中位',fr[N>>1],'最少',fr[0],'每局換邊',(tn/N).toFixed(1),'每局',Math.round((Date.now()-t0)/N)+'ms','錯',bad);
process.exit(bad?1:0);
