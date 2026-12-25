'use strict';
/* ===== 30-policy：規則式打法（電腦對手、模擬裡每個人的打法） =====
   局面 S：{h:[三家手牌計數], n:[三家張數], land, turn, last, lw(上一手是誰), pl(已出的牌計數), bombs, np:[各家出過幾手]} */
var PP={leadHi:10,block1:1,fThrMate:1.8,fThrLast:1.5,lThr:0.7,topD:-0.5,topMax:12,fBombN:5,lBombN:5,mate1:8,topHigh:1,lastHigh:0,lastD:-0.5,lastMax:12,upSingle:0,upPair:0};
function nextP(i){ return (i+1)%3; }
function unseenOf(S,me){
  var u=zero15(), h=S.h[me], i;
  for(i=0;i<13;i++) u[i]=4-h[i]-S.pl[i];
  u[13]=1-h[13]-S.pl[13]; u[14]=1-h[14]-S.pl[14];
  return u;
}
/* 外面的牌（U）有沒有可能壓過 mv；maxN＝對手最多幾張 */
function beatable(mv,U,maxN){
  var t=mv.t,m=mv.m,L=mv.l,i,k,e,ok;
  if(t===T_R) return false;
  if(U[13]&&U[14]&&maxN>=2) return true;
  if(maxN>=4) for(i=(t===T_B?m+1:0);i<13;i++) if(U[i]===4) return true;
  if(t===T_B) return false;
  if(mv.c.length>maxN) return false;
  switch(t){
    case T_S: for(i=m+1;i<15;i++) if(U[i]) return true; return false;
    case T_P: for(i=m+1;i<13;i++) if(U[i]>=2) return true; return false;
    case T_T: case T_T1: case T_T2: for(i=m+1;i<13;i++) if(U[i]>=3) return true; return false;
    case T_ST: k=1; break;
    case T_PS: k=2; break;
    case T_PL: case T_PL1: case T_PL2: k=3; break;
    default: return false;
  }
  for(e=m+1;e<=11;e++){
    ok=true; for(i=e-L+1;i<=e;i++) if(U[i]<k){ ok=false; break; }
    if(ok) return true;
  }
  return false;
}
function lowestRank(c){ for(var i=0;i<15;i++) if(c[i]) return i; return -1; }

function policy(S,me,lvl){
  if(S.wild>=0) return policyW(S,me,lvl);
  if(lvl===1) return policyNovice(S,me);
  var H=S.h[me], land=S.land, isL=me===land, mate=isL?-1:3-me-land, nx=nextP(me), i;
  var free=!S.last||S.lw===me;
  var U=unseenOf(S,me);
  var o1=nx, o2=nextP(nx);
  var enMax=isL?Math.max(S.n[o1],S.n[o2]):S.n[land];
  var enMin=isL?Math.min(S.n[o1],S.n[o2]):S.n[land];
  if(S.n[me]<=12){
    var all=classify(listOf(H));
    if(all.length){
      if(free) return all[0];
      for(i=0;i<all.length;i++) if(canBeat(all[i],S.last)) return all[i];
    }
  }
  var sp=split(H);
  return free?leadMove(S,me,H,sp,U,isL,mate,enMax,enMin):followMove(S,me,H,sp,U,isL,mate,enMax,enMin);
}

function leadScore(x){ return x.m-x.c.length*0.6+((x.t===T_S||x.t===T_P)&&x.m>=11?6:0); }
function pickLow(list,up){
  var b=null, bs=1e9, i, s;
  for(i=0;i<list.length;i++){
    s=leadScore(list[i]);
    if(up){ if(list[i].t===T_S) s+=PP.upSingle; else if(list[i].t===T_P) s+=PP.upPair; }
    if(s<bs){ bs=s; b=list[i]; }
  }
  return b;
}
function leadMove(S,me,H,sp,U,isL,mate,enMax,enMin){
  var cb=sp.combos, i, tops=[], non=[];
  for(i=0;i<cb.length;i++){ if(beatable(cb[i],U,enMax)) non.push(cb[i]); else tops.push(cb[i]); }
  if(non.length<=1&&tops.length){
    tops.sort(function(a,b){ return (a.t>=T_B)-(b.t>=T_B)||b.c.length-a.c.length; });
    return tops[0];
  }
  var lo=lowestRank(H);
  if(!isL&&S.n[mate]===1&&lo<=PP.mate1) return mk(T_S,lo,1,[lo]);
  if(!isL&&S.n[mate]===2&&nextP(me)===mate){
    for(i=0;i<7;i++) if(H[i]>=2) return mk(T_P,i,1,[i,i]);
  }
  var cand=cb.filter(function(x){ return x.t<T_B; });
  if(!cand.length) return cb[0];
  if(enMin===1){
    var ns=cand.filter(function(x){ return x.t!==T_S; });
    if(ns.length) return pickLow(ns);
    return cand[cand.length-1].t===T_S?cand.reduce(function(a,b){ return b.m>a.m?b:a; }):cand[0];
  }
  if(enMin===2){
    var np=cand.filter(function(x){ return x.t!==T_P; });
    if(np.length) cand=np;
  }
  var b=pickLow(cand);
  /* 地主上家領單張、對子：出不傷牌型的裡面（到 K 為止）最大的，不讓地主便宜過小牌 */
  if(PP.leadHi&&!isL&&nextP(me)===S.land&&(b.t===T_S||b.t===T_P))
    cand.forEach(function(x){ if(x.t===b.t&&x.m<=PP.leadHi&&x.m>b.m) b=x; });
  return b;
}

function followMove(S,me,H,sp,U,isL,mate,enMax,enMin){
  var last=S.last, lw=S.lw, land=S.land, nx=nextP(me), fromMate=!isL&&lw===mate;
  var cands=genFollow(H,last);
  if(!cands.length) return PASS;
  var base=sp.cost, i, j, mv, s2, best=null, bestK=1e9, bomb=null, bombK=1e9, nb;
  for(i=0;i<cands.length;i++){
    mv=cands[i];
    if(mv.c.length===S.n[me]) return mv;
    s2=split(sub(H,mv));
    mv.d=s2.cost-base; mv.h2=s2.n;
    if(s2.n<=4&&!beatable(mv,U,enMax)){
      nb=0; for(j=0;j<s2.combos.length;j++) if(beatable(s2.combos[j],U,enMax)) nb++;
      if(nb<=1) return mv;
    }
    if(mv.t>=T_B){ if(mv.d<bombK){ bombK=mv.d; bomb=mv; } }
    else if(mv.d+mv.m*0.01<bestK){ bestK=mv.d+mv.m*0.01; best=mv; }
  }
  var threat=enMin<=2||(lw!==mate&&S.n[lw]<=3);
  if(fromMate){
    /* 地主只剩 1 張、下一個就是他：隊友這張擋不住時，用最大的單張蓋上去 */
    if(PP.block1&&nx===land&&S.n[land]===1&&last.t===T_S&&beatable(last,U,1)){
      var big=null; for(i=0;i<cands.length;i++) if(cands[i].t===T_S&&(!big||cands[i].m>big.m)) big=cands[i];
      if(big) return big;
    }
    if(S.n[mate]<=2) return PASS;
    if(nx!==land) return PASS;                       /* 地主已經不要，讓隊友繼續出 */
    var high=(last.t===T_S&&last.m>=11)||(last.t===T_P&&last.m>=10)||last.t>=T_T;
    if(high) return PASS;
    if(PP.topHigh){
      var hb=null;
      for(i=0;i<cands.length;i++){ mv=cands[i]; if(mv.t<T_B&&mv.d<=PP.topD&&mv.m<PP.topMax&&(!hb||mv.m>hb.m)) hb=mv; }
      if(hb) return hb;
      return PASS;
    }
    if(best&&best.d<=PP.topD&&best.m<PP.topMax) return best;   /* 頂牌：在地主上家，墊高一點 */
    return PASS;
  }
  if(best){
    var thr=threat?2.0:(!isL&&nx===mate?PP.fThrMate:(isL?PP.lThr:PP.fThrLast));
    if(!threat&&best.m>=13&&last.t<=T_P&&last.m<=6&&S.n[me]>6) thr=Math.min(thr,0);
    if(PP.lastHigh&&!isL&&nx===land&&!threat&&(last.t===T_S||last.t===T_P)){
      var hb2=null;
      for(i=0;i<cands.length;i++){ mv=cands[i]; if(mv.t<T_B&&mv.d<=PP.lastD&&mv.m<PP.lastMax&&(!hb2||mv.m>hb2.m)) hb2=mv; }
      if(hb2) return hb2;
    }
    if(best.d<=thr) return best;
  }
  if(bomb){
    if(threat) return bomb;
    if(bomb.h2<=2) return bomb;
    if(S.n[lw]<=(isL?PP.lBombN:PP.fBombN)) return bomb;
  }
  return PASS;
}

/* 新手電腦：不拆牌、不配合，能壓就用最小的壓 */
function policyNovice(S,me){
  var H=S.h[me], free=!S.last||S.lw===me, i;
  if(free){
    var all=classify(listOf(H)); if(all.length) return all[0];
    i=lowestRank(H);
    var k=H[i];
    if(i>=13||k===1) return mk(T_S,i,1,[i]);
    if(k===2) return mk(T_P,i,1,[i,i]);
    if(k===3) return mk(T_T,i,1,[i,i,i]);
    return mk(T_S,i,1,[i]);
  }
  var c=genFollow(H,S.last), en=S.n[S.lw];
  for(i=0;i<c.length;i++){
    if(c[i].t<T_B) return c[i];
    if(en<=4||S.n[me]<=6) return c[i];
  }
  return PASS;
}

/* ---- 叫地主：手牌評分 → 估計當地主的勝率（係數由離線模擬回歸而來，見 test/calib.js） ---- */
var BID_K = {b0:0.2618,dw:0.2525,xw:0.1635,two:0.0828,ace:0.0439,bomb:0.1044,rocket:0.0254,cost:-0.0367};
function bidFeatures(c){
  var bombs=0,i; for(i=0;i<13;i++) if(c[i]===4) bombs++;
  var sp=split(c);
  return {dw:c[14],xw:c[13],two:c[12],ace:c[11],bomb:bombs,rocket:(c[13]&&c[14])?1:0,cost:sp.cost,n:sp.n};
}
function bidEst(c){
  var f=bidFeatures(c), K=BID_K;
  var p=K.b0+K.dw*f.dw+K.xw*f.xw+K.two*f.two+K.ace*f.ace+K.bomb*f.bomb+K.rocket*f.rocket+K.cost*f.cost;
  return Math.max(0.03,Math.min(0.97,p));
}
/* 叫分制：回傳要叫幾分（0＝不叫），hi＝目前最高叫分 */
function botBidScore(c,hi,lvl,rnd){
  var p=bidEst(c)+(lvl===1?(rnd-0.5)*0.24:(rnd-0.5)*0.05);
  var want=p>=0.62?3:p>=0.54?2:p>=0.47?1:0;
  return want>hi?want:0;
}
/* 搶地主制：叫不叫／搶不搶 */
function botBidRob(c,robbing,lvl,rnd){
  var p=bidEst(c)+(lvl===1?(rnd-0.5)*0.24:(rnd-0.5)*0.05);
  return p>=(robbing?0.58:0.48);
}
