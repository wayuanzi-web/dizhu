'use strict';
/* ===== 35-wild：癩子玩法 =====
   癩子 W＝翻底牌後隨機定的一個點數（3–2），四張都能當任何非王的牌；單獨出（整手都是癩子）只算本身。
   出法 mv：c＝實際的牌、v＝當成的牌（有替代才有）、s＝炸彈等級 2 純癩子／1 硬／0 軟。王炸 > 純癩子 > 硬炸 > 軟炸。
   模擬時先把每家的癩子換成最省手數的牌（virtualize），之後就用原本的引擎。 */
function wildTag(mv,rs,v,s){
  var m=mk(mv.t,mv.m,mv.l,rs); if(v&&v.join()!==rs.join()) m.v=v;
  if(mv.t===T_B) m.s=s; return m;
}
function sortR(a){ return a.slice().sort(function(x,y){ return x-y; }); }
function classifyW(rs0,W){
  var rs=sortR(rs0), nat=rs.filter(function(r){ return r!==W; }), k=rs.length-nat.length, out=[], seen={};
  function add(v){
    var c=cntOf(v), i; for(i=0;i<13;i++) if(c[i]>4) return;
    v=sortR(v);
    classify(v).forEach(function(x){
      var key=x.t+'.'+x.m+'.'+x.l; if(seen[key]) return; seen[key]=1; out.push(wildTag(x,rs,v,nat.length?(k?0:1):2));
    });
  }
  if(!nat.length||!k){ add(rs); return out; }
  add(rs);                                             /* 癩子當本身的解讀排最前 */
  var n0=out.length;
  (function rec(i,lo,v){ if(i===k){ add(v); return; } for(var r=lo;r<13;r++) rec(i+1,r,v.concat([r])); })(0,0,nat);
  var rest=out.splice(n0).sort(function(a,b){ return b.m-a.m||a.t-b.t; });
  return out.concat(rest);
}
/* 把「當成的牌」換回手上實際的牌；不夠就回傳 null */
function toReal(h,W,mv){
  var used=zero15(), w=h[W], c=[], i, r, nat=0;
  for(i=0;i<mv.c.length;i++){ r=mv.c[i]; if(r!==W&&used[r]<h[r]){ used[r]++; c.push(r); nat++; } else if(r<13&&w>0){ w--; c.push(W); } else return null; }
  if(!nat&&mv.c.some(function(x){ return x!==W; })) return null;
  return wildTag(mv,sortR(c),sortR(mv.c),!nat?2:nat===mv.c.length?1:0);
}
var WILD_CACHE=new Map();
/* 癩子當什麼最省：一張一張試，每步留最好的 beam 種。回傳換好的手牌（最好的在前） */
function assignW(h,W,beam){
  var key=beam+'|'+W+'|'+h.join(''), R=WILD_CACHE.get(key); if(R) return R;
  var c=h.slice(), w=h[W], L, i, r; c[W]=0; L=[c];
  for(i=0;i<w;i++){
    var nx=[], seen={};
    L.forEach(function(x){ for(r=0;r<13;r++) if(x[r]<4){ var y=x.slice(); y[r]++; var k=y.join(''); if(!seen[k]){ seen[k]=1; nx.push(y); } } });
    nx.sort(function(a,b){ return split(a).cost-split(b).cost; }); L=nx.slice(0,beam);
  }
  if(WILD_CACHE.size>20000) WILD_CACHE.clear(); WILD_CACHE.set(key,L); return L;
}
function costW(h,W){ return split(assignW(h,W,1)[0]).cost; }
function virtualize(S){
  var W=S.wild, p, i; S.wild=-1;
  for(p=0;p<3;p++) if(S.h[p][W]) S.h[p]=assignW(S.h[p],W,1)[0].slice();      /* 快取的陣列不能給人改 */
  for(i=0;i<15;i++) S.pl[i]=(i<13?4:1)-S.h[0][i]-S.h[1][i]-S.h[2][i];
}
/* 所有能壓過 last 的出法（帶牌只給一種最省的） */
function genFollowW(h,W,last){
  var out=[], t=last.t, L=last.l, w=h[W], nat=h.slice(), m, i; nat[W]=0;
  function build(tt,mm,l,k,kick,pair){
    var need=[], us=nat.slice(), left=w, v=[], c=[], real=0, r, j;
    for(r=mm-l+1;r<=mm;r++){ need.push(r); for(j=0;j<k;j++){ v.push(r); if(r!==W&&us[r]>0){ us[r]--; c.push(r); real++; } else { left--; c.push(W); } } }
    if(left<0) return;
    if(kick){
      var kk=null, tries=[], isM=function(x){ return need.indexOf(x)>=0; }, base=us.slice(), ow, y; need.forEach(function(x){ base[x]=k; });
      tries.push(base);
      if(left>0){
        ow=W; if(isM(W)) for(ow=0;ow<13&&isM(ow);) ow++;
        y=base.slice(); y[ow]=Math.min(4,y[ow]+left); tries.push(y);
        if(pair) for(var q=0,z=base.slice(),lf=left;q<13&&lf>0;q++) if(!isM(q)&&z[q]%2===1){ z=z.slice(); z[q]++; lf--; tries.push(z); if(lf>=2){ y=z.slice(); y[ow]=Math.min(4,y[ow]+2); tries.push(y); } }
      }
      for(j=0;j<tries.length&&!kk;j++) kk=pickKick(tries[j],need,k,kick,pair);
      if(!kk) return;
      kk.forEach(function(x){ v.push(x); if(x!==W&&us[x]>0){ us[x]--; c.push(x); real++; } else c.push(W); });
    }
    if(!real&&v.some(function(x){ return x!==W; })) return;
    out.push(wildTag(mk(tt,mm,l,[]),sortR(c),sortR(v),0));
  }
  if(t===T_R) return out;
  if(t===T_S){ for(m=last.m+1;m<15;m++) if(h[m]) out.push(mk(T_S,m,1,[m])); }
  else if(t!==T_B) for(m=last.m+1;m<(L>1?12:13);m++) switch(t){
    case T_P: build(t,m,1,2,0); break; case T_T: build(t,m,1,3,0); break;
    case T_T1: build(t,m,1,3,1,false); break; case T_T2: build(t,m,1,3,1,true); break;
    case T_ST: build(t,m,L,1,0); break; case T_PS: build(t,m,L,2,0); break; case T_PL: build(t,m,L,3,0); break;
    case T_PL1: build(t,m,L,3,L,false); break; case T_PL2: build(t,m,L,3,L,true); break;
    case T_41: build(t,m,1,4,2,false); break; case T_42: build(t,m,1,4,2,true); break;
  }
  for(i=0;i<13;i++) if(i!==W&&nat[i]&&nat[i]+w>=4){ var c=rep(i,nat[i]).concat(rep(W,4-nat[i])); out.push(wildTag(mk(T_B,i,1,[]),sortR(c),rep(i,4),nat[i]===4?1:0)); }
  if(w===4) out.push(wildTag(mk(T_B,W,1,[]),rep(W,4),null,2));
  if(h[13]&&h[14]) out.push(mk(T_R,14,1,[13,14]));
  return out.filter(function(x){ return canBeat(x,last); });
}
function followsOf(S,h,last){ return S.wild>=0?genFollowW(h,S.wild,last):genFollow(h,last); }
function intsOf(rs,W){ return W>=0?classifyW(rs,W):classify(rs); }
function fixW(mv,W){ if(mv.t===T_B&&mv.s===undefined) mv.s=mv.m===W?2:1; return mv; }

/* 規則式打法：換好癩子，用原本的打法，再換回來 */
function policyW(S,me,lvl){
  var W=S.wild, h=S.h[me], free=!S.last||S.lw===me, vh=lvl===1?h:assignW(h,W,3)[0].slice(), T=cloneS(S), i, mv, r, best=null;
  T.wild=-1; T.h=[zero15(),zero15(),zero15()]; T.h[me]=vh; T.pl=S.pl.slice(); for(i=0;i<15;i++) T.pl[i]+=h[i]-vh[i];
  if(S.n[me]<=8){ var all=classifyW(listOf(h),W); for(i=0;i<all.length;i++) if(free||canBeat(all[i],S.last)) return all[i]; }
  mv=policy(T,me,lvl);
  if(mv.t){ r=toReal(h,W,mv); if(r) fixW(r,W); if(r&&(free||canBeat(r,S.last))) return r; }
  if(free){ i=lowestRank(h); if(i===W) for(var j=i+1;j<13;j++) if(h[j]){ i=j; break; } return mk(T_S,i,1,[i]); }
  if(lvl===1||(me!==S.land&&S.lw!==S.land)) return PASS;
  /* 換好的那手壓不過：重新配癩子，便宜或情勢緊急才壓 */
  var en=me===S.land?Math.min(S.n[nextP(me)],S.n[nextP(nextP(me))]):S.n[S.land], c0=costW(h,W);
  genFollowW(h,W,S.last).forEach(function(x){ x.d=costW(sub(h,x),W)-c0+(x.t>=T_B?1.2:0); if(!best||x.d<best.d) best=x; });
  return best&&(best.d<=(en<=2?3:0.8))?best:PASS;
}
/* 候選出法（教練與高手電腦） */
function candW(S,me){
  var W=S.wild, h=S.h[me], free=!S.last||S.lw===me, out=[], seen={}, i, nb=0, bm=0;
  function add(m){ if(!m) return; var k=mvKey(m); if(!seen[k]){ seen[k]=1; out.push(m); } }
  add(policyW(S,me,2));
  if(free){
    if(S.n[me]<=12) add(classifyW(listOf(h),W)[0]);
    assignW(h,W,3).slice(0,3).forEach(function(v){ split(v).combos.forEach(function(m){ if(out.length<14) add(toReal(h,W,m)); }); });
    for(i=0;i<13;i++) if(h[i]&&i!==W){ add(mk(T_S,i,1,[i])); if(h[i]>=2) add(mk(T_P,i,1,[i,i])); break; }
  } else {
    add(PASS); var c0=costW(h,W), c=genFollowW(h,W,S.last);
    c.forEach(function(x){ x.d=costW(sub(h,x),W)-c0; });
    c.sort(function(a,b){ return (a.t>=T_B)-(b.t>=T_B)||a.d-b.d||a.m-b.m; }).forEach(function(x){ if(x.t>=T_B){ if(bm++<2) add(x); } else if(nb++<6) add(x); });
  }
  return out;
}
/* 說明文字 */
function subsText(mv){
  if(!mv.v) return '';
  var a=cntOf(mv.v), b=cntOf(mv.c), o=[], i, j; for(i=0;i<13;i++) for(j=b[i];j<a[i];j++) o.push(RN[i]);
  return o.length?'（癩子當 '+o.join('、')+'）':'';
}
function situationW(S,me){
  var W=S.wild, h=S.h[me], out=[], sp=split(assignW(h,W,3)[0]), U=zero15(), i, isL=me===S.land;
  for(i=0;i<15;i++) U[i]=(i<13?4:1)-h[i]-S.pl[i];
  out.push('癩子是 <b>'+RN[W]+'</b>：你有 '+h[W]+' 張，外面還有 '+U[W]+' 張。');
  out.push('你的牌最省大約可以拆成 <b>'+sp.n+' 手</b>'+(h[W]?'（癩子換成最合適的牌）':'')+'：'+sp.combos.map(mvName).join('、')+'。');
  (isL?[nextP(me),nextP(nextP(me))]:[S.land]).forEach(function(e){ if(S.n[e]<=2) out.push('<b class="warnc">'+seatName(e,S.land)+'只剩 '+S.n[e]+' 張</b>。'); });
  if(!isL&&S.n[3-me-S.land]<=2) out.push('<b class="goodc">隊友只剩 '+S.n[3-me-S.land]+' 張</b>：想辦法送他走。');
  if(U[W]) out.push('外面還有癩子，任何三張都可能變成軟炸，一般牌型很難說一定沒人壓得住。');
  if(U[13]&&U[14]) out.push('兩張王都在外面，可能有王炸。');
  return out;
}
function reasonW(S,me,mv){
  var W=S.wild, h=S.h[me], out=[], isL=me===S.land, a, k;
  if(!mv.t){
    if(!isL&&S.lw===3-me-S.land) out.push('這一手是隊友出的，讓他繼續控場。');
    else out.push(genFollowW(h,W,S.last).length?'壓得過，但要用掉癩子、大牌或拆散牌型，留著比較好。':'你沒有牌壓得過。');
    return out;
  }
  if(mv.c.length===S.n[me]) return ['一手出完，直接贏。'];
  a=split(assignW(sub(h,mv),W,3)[0]); k=mv.c.filter(function(r){ return r===W; }).length;
  if(mv.t===T_B) out.push(mv.s===2?'純癩子炸彈，只有王炸壓得過。':mv.s===1?'硬炸，壓得過所有軟炸。':'軟炸：硬炸、純癩子炸和更大的軟炸都壓得過它。');
  if(mv.t>=T_B) out.push('用炸彈搶出牌權，倍數 ×2。');
  if(k&&mv.t<T_B) out.push(mv.v?'用 '+k+' 張癩子把牌型補齊，一次多出掉幾張落單的牌。':'癩子在這一手當本身用。');
  if(!k&&h[W]) out.push('這一手不用癩子，把 '+h[W]+' 張癩子留給後面補牌型或湊炸彈。');
  out.push('出完之後大約還剩 '+a.n+' 手。');
  return out;
}
