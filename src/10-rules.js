'use strict';
/* ===== 10-rules：牌、牌型判定、比大小、出牌產生 =====
   點數索引：0=3 … 7=10 8=J 9=Q 10=K 11=A 12=2 13=小王 14=大王
   手牌在引擎裡用「各點數幾張」的 15 格陣列表示（花色只在畫面用）。 */
var RN = ['3','4','5','6','7','8','9','10','J','Q','K','A','2','小王','大王'];
var RC = ['3','4','5','6','7','8','9','T','J','Q','K','A','2','X','D'];
var T_PASS=0,T_S=1,T_P=2,T_T=3,T_T1=4,T_T2=5,T_ST=6,T_PS=7,T_PL=8,T_PL1=9,T_PL2=10,T_41=11,T_42=12,T_B=13,T_R=14;
var TNAME = ['不出','單張','對子','三張','三帶一','三帶二','順子','連對','飛機','飛機帶單','飛機帶對','四帶二','四帶兩對','炸彈','王炸'];

function mk(t,m,l,c){ return {t:t,m:m,l:l,c:c}; }
var PASS = mk(0,-1,0,[]);
function zero15(){ return [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]; }
function cntOf(rs){ var c=zero15(); for(var i=0;i<rs.length;i++) c[rs[i]]++; return c; }
function cntN(c){ var n=0; for(var i=0;i<15;i++) n+=c[i]; return n; }
function listOf(c){ var o=[]; for(var i=0;i<15;i++) for(var j=0;j<c[i];j++) o.push(i); return o; }
function sub(c,mv){ var d=c.slice(); for(var i=0;i<mv.c.length;i++) d[mv.c[i]]--; return d; }
function rep(r,n){ var o=[]; for(var i=0;i<n;i++) o.push(r); return o; }
function chainCards(lo,L,k){ var o=[]; for(var i=lo;i<lo+L;i++) for(var j=0;j<k;j++) o.push(i); return o; }
function mvKey(mv){ return mv.t+':'+mv.c.slice().sort(function(a,b){return a-b;}).join('.')+(mv.v?'|'+mv.m+'.'+mv.l:''); }
function cardsText(rs){ return rs.slice().sort(function(a,b){return a-b;}).map(function(r){return RN[r];}).join(' '); }
function codeOf(c){ var s=''; for(var i=0;i<15;i++) for(var j=0;j<c[i];j++) s+=RC[i]; return s; }
function parseCode(s){ var c=zero15(); for(var i=0;i<s.length;i++){ var k=RC.indexOf(s[i].toUpperCase()); if(k>=0) c[k]++; } return c; }

/* 主體以外的牌（帶的牌） */
function kickOf(mv){
  var per = (mv.t===T_41||mv.t===T_42)?4:3, c=cntOf(mv.v||mv.c), i;
  if(mv.t===T_T1||mv.t===T_T2||mv.t===T_41||mv.t===T_42) c[mv.m]-=per;
  else if(mv.t===T_PL1||mv.t===T_PL2) for(i=mv.m-mv.l+1;i<=mv.m;i++) c[i]-=3;
  else return [];
  return listOf(c);
}
function mvName(mv){ return mvName0(mv)+(mv.v?subsText(mv):''); }
function mvName0(mv){
  var t=mv.t, m=mv.m, lo=m-mv.l+1, k;
  switch(t){
    case T_PASS: return '不出';
    case T_S: return RN[m];
    case T_P: return '對'+RN[m];
    case T_T: return '三張'+RN[m];
    case T_T1: return '三帶一 '+RN[m]+RN[m]+RN[m]+'+'+cardsText(kickOf(mv));
    case T_T2: k=kickOf(mv); return '三帶二 '+RN[m]+RN[m]+RN[m]+'+對'+RN[k[0]];
    case T_ST: return '順子 '+RN[lo]+'–'+RN[m];
    case T_PS: return '連對 '+RN[lo]+'–'+RN[m];
    case T_PL: return '飛機 '+RN[lo]+'–'+RN[m];
    case T_PL1: return '飛機 '+RN[lo]+'–'+RN[m]+' 帶 '+cardsText(kickOf(mv));
    case T_PL2: return '飛機 '+RN[lo]+'–'+RN[m]+' 帶對 '+cardsText(kickOf(mv));
    case T_41: return '四帶二 '+RN[m]+'×4+'+cardsText(kickOf(mv));
    case T_42: return '四帶兩對 '+RN[m]+'×4+'+cardsText(kickOf(mv));
    case T_B: return (mv.v?'軟炸 ':mv.s===2?'純癩子炸 ':'炸彈 ')+RN[m]+RN[m]+RN[m]+RN[m];
    case T_R: return '王炸';
  }
  return '?';
}

/* 判定一組牌是什麼牌型；可能有多種解讀（例如 333444555666），全部回傳，自然的排前面 */
function classify(rs){
  var n=rs.length, out=[], c=cntOf(rs), i, j, s, L, ok;
  if(!n) return out;
  var srt=rs.slice().sort(function(a,b){return a-b;});
  var kinds=[]; for(i=0;i<15;i++) if(c[i]) kinds.push(i);
  var k=kinds.length, lo=kinds[0], hi=kinds[k-1];
  if(n===1) return [mk(T_S,lo,1,srt)];
  if(n===2){ if(k===1) return [mk(T_P,lo,1,srt)]; if(lo===13&&hi===14) return [mk(T_R,14,1,srt)]; return out; }
  if(n===3){ if(k===1) return [mk(T_T,lo,1,srt)]; return out; }
  if(n===4&&k===1) return [mk(T_B,lo,1,srt)];
  var cons=(hi-lo+1===k)&&hi<=11, same=true;
  for(i=1;i<k;i++) if(c[kinds[i]]!==c[lo]) same=false;
  if(same&&cons){
    if(c[lo]===1&&k>=5) out.push(mk(T_ST,hi,k,srt));
    if(c[lo]===2&&k>=3) out.push(mk(T_PS,hi,k,srt));
    if(c[lo]===3&&k>=2) out.push(mk(T_PL,hi,k,srt));
  }
  var jok2=c[13]&&c[14];
  /* 三張為主體：帶單（n=4L）、帶對（n=5L） */
  for(var mode=1;mode<=2;mode++){
    var per=3+mode; if(n%per) continue; L=n/per;
    for(s=12;s>=0;s--){
      if(L>1&&s+L-1>11) continue;
      if(s+L-1>12) continue;
      ok=true; for(i=s;i<s+L;i++) if(c[i]<3){ ok=false; break; }
      if(!ok) continue;
      var r=c.slice(); for(i=s;i<s+L;i++) r[i]-=3;
      if(mode===1){
        if(jok2) continue;
        if(L===1&&r[s]) continue;
        out.push(mk(L===1?T_T1:T_PL1,s+L-1,L,srt));
      } else {
        if(r[13]||r[14]) continue;
        ok=true; for(i=0;i<13;i++) if(r[i]%2){ ok=false; break; }
        if(ok) out.push(mk(L===1?T_T2:T_PL2,s+L-1,L,srt));
      }
    }
  }
  /* 四帶二、四帶兩對 */
  if(n===6&&!jok2){ for(i=12;i>=0;i--) if(c[i]===4) out.push(mk(T_41,i,1,srt)); }
  if(n===8&&!c[13]&&!c[14]){
    for(i=12;i>=0;i--) if(c[i]===4){
      ok=true; for(j=0;j<13;j++) if(j!==i&&c[j]%2){ ok=false; break; }
      if(ok) out.push(mk(T_42,i,1,srt));
    }
  }
  return out;
}

/* mv 能不能壓過 last（last 為 null 表示自由出牌） */
function canBeat(mv,last){
  if(!mv.t) return false;
  if(!last||!last.t) return true;
  if(mv.t===T_R) return true;
  if(last.t===T_R) return false;
  if(mv.t===T_B) return last.t!==T_B||(mv.s||0)*20+mv.m>(last.s||0)*20+last.m;      /* s：癩子玩法的炸彈等級 */
  if(last.t===T_B) return false;
  return mv.t===last.t&&mv.l===last.l&&mv.m>last.m;
}

/* 壓不過的原因（給畫面說明用） */
function whyNot(sel,last){
  var ints=classify(sel);
  if(!ints.length) return '這幾張不是合法牌型';
  if(!last||!last.t) return '';
  for(var i=0;i<ints.length;i++) if(canBeat(ints[i],last)) return '';
  var a=ints[0];
  if(a.t!==last.t||a.l!==last.l) return '要出同樣牌型（'+TNAME[last.t]+(last.l>1?'、'+last.l+' 連':'')+'）而且更大，或用炸彈';
  return TNAME[a.t]+'要比 '+RN[last.m]+' 大才壓得過';
}

/* 帶牌挑選：盡量拿拆牌後落單的小牌 */
function pickKick(c,mains,per,need,pair){
  var rest=c.slice(), i, ex={};
  for(i=0;i<mains.length;i++){ rest[mains[i]]-=per; ex[mains[i]]=1; }
  var sp=split(rest), loose={}, att={}, cb, j, cand=[];
  for(i=0;i<sp.combos.length;i++){
    cb=sp.combos[i];
    if(!pair&&cb.t===T_S) loose[cb.m]=1;
    if(pair&&cb.t===T_P) loose[cb.m]=1;
    if(cb.k) for(j=0;j<cb.k.length;j++) att[cb.k[j]]=1;
  }
  for(i=0;i<15;i++){
    if(ex[i]||!rest[i]) continue;
    var sc;
    if(!pair){
      sc=i+(loose[i]?0:att[i]&&rest[i]===1?4:rest[i]===1?9:rest[i]===2?18:rest[i]===3?30:90)+(i>=12?40:0);
      for(j=0;j<rest[i];j++) cand.push([sc+j*0.01,i]);
    } else {
      if(rest[i]<2||i>=13) continue;
      sc=i+(loose[i]?0:att[i]&&rest[i]===2?4:rest[i]===2?9:rest[i]===3?25:90)+(i>=12?40:0);
      cand.push([sc,i]);
    }
  }
  cand.sort(function(a,b){return a[0]-b[0];});
  var out=[], jk=0;
  for(i=0;i<cand.length&&out.length<need*(pair?2:1);i++){
    var r=cand[i][1];
    if(r>=13){ if(jk) continue; jk=1; }
    out.push(r); if(pair) out.push(r);
  }
  return out.length===need*(pair?2:1)?out:null;
}

/* 能壓過 last 的出法（帶牌只給一種最省的；電腦與提示用） */
function genFollow(c,last){
  var out=[], t=last.t, m=last.m, L=last.l, i, e, k, kk, ok, per;
  if(t===T_R) return out;
  switch(t){
    case T_S: for(i=m+1;i<15;i++) if(c[i]) out.push(mk(T_S,i,1,[i])); break;
    case T_P: for(i=m+1;i<13;i++) if(c[i]>=2) out.push(mk(T_P,i,1,[i,i])); break;
    case T_T: for(i=m+1;i<13;i++) if(c[i]>=3) out.push(mk(T_T,i,1,[i,i,i])); break;
    case T_T1: case T_T2:
      for(i=m+1;i<13;i++) if(c[i]>=3){
        kk=pickKick(c,[i],3,1,t===T_T2);
        if(kk) out.push(mk(t,i,1,[i,i,i].concat(kk)));
      } break;
    case T_ST: case T_PS: case T_PL: case T_PL1: case T_PL2:
      k=t===T_ST?1:t===T_PS?2:3;
      for(e=m+1;e<=11;e++){
        ok=true; for(i=e-L+1;i<=e;i++) if(c[i]<k){ ok=false; break; }
        if(!ok) continue;
        var cards=chainCards(e-L+1,L,k);
        if(t===T_PL1||t===T_PL2){
          var mains=[]; for(i=e-L+1;i<=e;i++) mains.push(i);
          kk=pickKick(c,mains,3,L,t===T_PL2); if(!kk) continue;
          cards=cards.concat(kk);
        }
        out.push(mk(t,e,L,cards));
      } break;
    case T_41: case T_42:
      for(i=m+1;i<13;i++) if(c[i]===4){
        kk=pickKick(c,[i],4,2,t===T_42);
        if(kk) out.push(mk(t,i,1,[i,i,i,i].concat(kk)));
      } break;
  }
  for(i=(t===T_B?m+1:0);i<13;i++) if(c[i]===4) out.push(mk(T_B,i,1,[i,i,i,i]));
  if(c[13]&&c[14]) out.push(mk(T_R,14,1,[13,14]));
  return out;
}

/* ---- 完整列舉（殘局求解器用：所有帶牌組合） ---- */
function kickCombos(c,ex,need,pair){
  var res=[], cur=[];
  (function rec(r,left){
    if(left===0){ res.push(cur.slice()); return; }
    if(r>=15) return;
    var mx=ex[r]?(ex[r]===3?c[r]-3:0):c[r], j, take;
    if(pair){ mx=(r>=13)?0:Math.floor(mx/2); }
    for(take=Math.min(mx,left);take>=0;take--){
      if(!pair&&r===14&&take&&cur.indexOf(13)>=0) continue;
      for(j=0;j<take*(pair?2:1);j++) cur.push(r);
      rec(r+1,left-take);
      for(j=0;j<take*(pair?2:1);j++) cur.pop();
    }
  })(0,need);
  return res;
}
function genAll(c,last){
  var out=[], i, L, e, k, ok, t, ks, j, ex;
  var free=!last||!last.t;
  function want(tt,m,l){ return free||(last.t===tt&&last.l===l&&m>last.m); }
  if(!free&&last.t===T_R) return out;
  if(free||last.t<T_B){
    for(i=0;i<15;i++){
      if(c[i]>=1&&want(T_S,i,1)) out.push(mk(T_S,i,1,[i]));
      if(i<13&&c[i]>=2&&want(T_P,i,1)) out.push(mk(T_P,i,1,[i,i]));
      if(i<13&&c[i]>=3){
        if(want(T_T,i,1)) out.push(mk(T_T,i,1,[i,i,i]));
        ex={}; ex[i]=1;
        if(want(T_T1,i,1)){ ks=kickCombos(c,ex,1,false); for(j=0;j<ks.length;j++) out.push(mk(T_T1,i,1,[i,i,i].concat(ks[j]))); }
        if(want(T_T2,i,1)){ ks=kickCombos(c,ex,1,true); for(j=0;j<ks.length;j++) out.push(mk(T_T2,i,1,[i,i,i].concat(ks[j]))); }
      }
      if(i<13&&c[i]===4){
        ex={}; ex[i]=1;
        if(want(T_41,i,1)){ ks=kickCombos(c,ex,2,false); for(j=0;j<ks.length;j++) out.push(mk(T_41,i,1,[i,i,i,i].concat(ks[j]))); }
        if(want(T_42,i,1)){ ks=kickCombos(c,ex,2,true); for(j=0;j<ks.length;j++) out.push(mk(T_42,i,1,[i,i,i,i].concat(ks[j]))); }
      }
    }
    for(k=1;k<=3;k++){
      var minL=k===1?5:k===2?3:2; t=k===1?T_ST:k===2?T_PS:T_PL;
      for(i=0;i<=11;i++){
        L=0; while(i+L<=11&&c[i+L]>=k){
          L++; e=i+L-1;
          if(L<minL) continue;
          if(want(t,e,L)) out.push(mk(t,e,L,chainCards(i,L,k)));
          if(k===3){
            ex={}; for(j=i;j<=e;j++) ex[j]=3;   /* 飛機主體的第 4 張也可以當帶的單張 */
            if(want(T_PL1,e,L)){ ks=kickCombos(c,ex,L,false); for(j=0;j<ks.length;j++) out.push(mk(T_PL1,e,L,chainCards(i,L,3).concat(ks[j]))); }
            if(want(T_PL2,e,L)){ ks=kickCombos(c,ex,L,true); for(j=0;j<ks.length;j++) out.push(mk(T_PL2,e,L,chainCards(i,L,3).concat(ks[j]))); }
          }
        }
      }
    }
  }
  for(i=0;i<13;i++) if(c[i]===4&&(free||last.t!==T_B||i>last.m)) out.push(mk(T_B,i,1,[i,i,i,i]));
  if(c[13]&&c[14]) out.push(mk(T_R,14,1,[13,14]));
  return out;
}
