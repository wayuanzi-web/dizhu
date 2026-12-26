'use strict';
/* ===== 46-exact：三家明牌精確求解（三家牌都攤開、兩個農民互相配合，地主贏不贏得了） =====
   只用在打完之後的檢討。算不完（超過 limit）時 over＝true，結果不能用。不支援癩子。 */
function Exact(land,limit){ this.land=land; this.memo=new Map(); this.nodes=0; this.limit=limit||150000; this.over=false; }
function packH(h){ var x=0; for(var i=0;i<15;i++) x=x*5+h[i]; return x; }
/* 輪到 who、桌上是 last（lw 出的；自己出的就是領出）：地主這一方贏不贏 */
Exact.prototype.landWins=function(h,who,last,lw){
  if(!last||lw===who){ last=null; lw=who; }
  var key=packH(h[0])+','+packH(h[1])+','+packH(h[2])+','+who+(last?','+last.t+'.'+last.m+'.'+last.l+'.'+lw:''), v=this.memo.get(key);
  if(v!==undefined) return v;
  if(this.over||++this.nodes>this.limit){ this.over=true; return false; }
  var isL=who===this.land, good=isL, na=cntN(h[who]), mvs=exactMoves(h[who],last), res=!good, i, nx=nextP(who), mateLed=last&&!isL&&lw!==this.land;
  for(i=0;i<mvs.length;i++) if(mvs[i].c.length===na){ this.memo.set(key,good); return good; }
  if(mateLed&&this.landWins(h,nx,last,lw)===good) res=good;
  for(i=0;i<mvs.length&&res!==good&&!this.over;i++) if(this.after(h,who,mvs[i])===good) res=good;
  if(res!==good&&last&&!mateLed&&this.landWins(h,nx,last,lw)===good) res=good;
  if(!this.over) this.memo.set(key,res);
  return res;
};
Exact.prototype.after=function(h,who,mv){
  var g=h.slice(); g[who]=sub(h[who],mv);
  if(!cntN(g[who])) return who===this.land;
  return this.landWins(g,nextP(who),mv,who);
};
/* 已證明守得住必勝的出法（含不出）。每種各有自己的計算上限，算不完的不列，所以可能不是全部 */
Exact.prototype.keep=function(h,who,last,lw,per){
  var free=!last||lw===who, good=who===this.land, me=this, out=[];
  function tryIt(m,f){ me.over=false; me.limit=me.nodes+per; var v=f(); if(!me.over&&v===good) out.push(m); }
  if(!free) tryIt(PASS,function(){ return me.landWins(h,nextP(who),last,lw); });
  exactMoves(h[who],free?null:last).forEach(function(m){ tryIt(m,function(){ return me.after(h,who,m); }); });
  this.over=false; return out;
};
function exactMoves(h,last){
  var seen={}, out=genAll(h,last).filter(function(m){ var k=mvKey(m)+'/'+m.m+'.'+m.l; if(seen[k]) return false; return seen[k]=1; });
  return out.sort(function(x,y){ return (x.t>=T_B)-(y.t>=T_B)||y.c.length-x.c.length||x.m-y.m; });
}
/* 整局打完後往回算：from＝從第幾手起有精確結果，val[i]＝第 i 手出牌前地主是不是必勝（最後一格是實際結果），turns＝失手的那幾手 */
function ExactReview(G,limit){
  var i, e, h=[], last=null, lw=-1, who=G.land; this.G=G; this.pos=[]; this.val=[]; this.turns=[]; this.done=false; this.lim=limit||60000;
  for(i=0;i<3;i++) h.push(cntOf(ranksOf(G.deal0[i].concat(i===G.land?G.bottom:[]))));
  for(i=0;i<G.hist.length;i++){
    e=G.hist[i]; this.pos.push({h:h,who:e.who,last:lw===e.who?null:last,lw:lw});
    if(e.mv.t){ h=h.slice(); h[e.who]=sub(h[e.who],e.mv); last=e.mv; lw=e.who; }
  }
  this.X=new Exact(G.land); this.i=this.from=G.hist.length; this.val[this.i]=!!G.result.landWin; if(G.wild>=0||!this.i) this.done=true;
}
ExactReview.prototype.step=function(){
  if(this.done) return true;
  var P=this.pos[this.i-1], X=this.X, v, k; X.limit=X.nodes+this.lim; X.over=false;
  v=X.landWins(P.h,P.who,P.last,P.lw);
  if(X.over){ this.done=true; return true; }
  this.i--; this.from=this.i; this.val[this.i]=v;
  if(v!==this.val[this.i+1]){                       /* 出牌的人把自己這邊的必勝打掉了 */
    k=X.keep(P.h,P.who,P.last,P.lw,4000);
    this.turns.unshift({no:this.i,who:P.who,mv:mvName(this.G.hist[this.i].mv),keep:k.map(mvName)});
  }
  if(!this.i) this.done=true;
  return this.done;
};
ExactReview.prototype.result=function(){ while(!this.step()); return {from:this.from,val:this.val.slice(this.from),turns:this.turns}; };
