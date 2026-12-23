'use strict';
/* ===== 45-solver：兩人明牌殘局求解（輪到的人有沒有必勝走法） ===== */
function Solver(limit){ this.memo=new Map(); this.nodes=0; this.limit=limit||600000; this.over=false; }
Solver.prototype.win=function(a,b,last){
  var key=a.join('')+'|'+b.join('')+'|'+(last?last.t+'.'+last.m+'.'+last.l:'');
  var v=this.memo.get(key);
  if(v!==undefined) return v;
  if(++this.nodes>this.limit){ this.over=true; return false; }
  var mvs=genAll(a,last), i, res=false, na=cntN(a);
  mvs.sort(function(x,y){ return y.c.length-x.c.length; });
  for(i=0;i<mvs.length;i++){
    if(mvs[i].c.length===na){ res=true; break; }
    if(!this.win(b,sub(a,mvs[i]),mvs[i])){ res=true; break; }
  }
  if(!res&&last&&!this.win(b,a,null)) res=true;
  if(!this.over) this.memo.set(key,res);
  return res;
};
/* 所有保持必勝的走法（含「不出」） */
Solver.prototype.winning=function(a,b,last){
  var mvs=genAll(a,last), out=[], na=cntN(a), i, seen={};
  for(i=0;i<mvs.length;i++){
    var k=mvKey(mvs[i]); if(seen[k]) continue; seen[k]=1;
    if(mvs[i].c.length===na||!this.win(b,sub(a,mvs[i]),mvs[i])) out.push(mvs[i]);
  }
  if(last&&!this.win(b,a,null)) out.push(PASS);
  return out;
};
/* 防守方的應手：有必勝就走必勝；沒有就盡量拖（能壓就壓最小的） */
Solver.prototype.reply=function(a,b,last){
  var w=this.winning(a,b,last);
  if(w.length&&!this.over){ w.sort(function(x,y){ return (y.c.length-x.c.length)||x.m-y.m; }); return w[0]; }
  var mvs=genAll(a,last);
  if(!mvs.length) return PASS;
  mvs.sort(function(x,y){ return (x.t>=T_B)-(y.t>=T_B)||x.m-y.m||y.c.length-x.c.length; });
  return mvs[0];
};
function distinctLeads(a){
  var mvs=genAll(a,null), seen={}, out=[];
  for(var i=0;i<mvs.length;i++){ var k=mvKey(mvs[i]); if(!seen[k]){ seen[k]=1; out.push(mvs[i]); } }
  return out;
}
