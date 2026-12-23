'use strict';
/* ===== 20-split：拆牌（把手牌拆成最容易出完的幾手） =====
   成本 = 手數 − W × 控制力總和。控制力 q 是「這一手出去多半沒人壓得住」的程度。 */
var SPLIT_W = 1.6;
var SPLIT_CACHE = new Map();

function qCtl(t,m,l){
  switch(t){
    case T_S: return m===14?1:m===13?0.75:m===12?0.45:m===11?0.15:m===10?0.05:0;
    case T_P: return m===12?0.8:m===11?0.45:m===10?0.2:m===9?0.1:0;
    case T_T: case T_T1: case T_T2: return Math.min(1,0.2+0.065*m);
    case T_ST: return Math.min(0.95,0.45+0.07*(m-4)+0.1*(l-5));
    case T_PS: return Math.min(0.95,0.7+0.03*m);
    case T_PL: case T_PL1: case T_PL2: return 0.92;
    case T_41: case T_42: return 0.9;
    case T_B: return 1.25;
    case T_R: return 1.35;
  }
  return 0;
}

function split(cnt){
  var key=cnt.join('');
  var r=SPLIT_CACHE.get(key);
  if(r) return r;
  r=splitCalc(cnt);
  if(SPLIT_CACHE.size>30000) SPLIT_CACHE.clear();
  SPLIT_CACHE.set(key,r);
  return r;
}

function splitCalc(cnt){
  var c=cnt.slice(), base=zero15(), chains=[], leaves=0;
  var best={cost:1e9,n:99,combos:[]};
  base[12]=c[12]; base[13]=c[13]; base[14]=c[14];

  function leaf(){
    leaves++;
    var i,j,b,N=chains.length,Q=0,sing=[],pair=[],trip=[],bomb=[];
    var rocket=base[13]&&base[14];
    for(i=0;i<chains.length;i++) Q+=chains[i].q;
    for(i=0;i<15;i++){
      b=base[i]; if(!b) continue;
      if(b===1){ if(rocket&&i>=13) continue; sing.push(i); }
      else if(b===2) pair.push(i);
      else if(b===3) trip.push(i);
      else bomb.push(i);
    }
    N+=bomb.length; Q+=1.25*bomb.length;
    if(rocket){ N++; Q+=1.35; }
    var nKS=0,nKP=0,si=0,pi=0;
    while(nKS<sing.length&&sing[nKS]<=11) nKS++;
    while(nKP<pair.length&&pair[nKP]<=10) nKP++;
    var pk=[];           // 飛機帶什麼：[模式, 起點]
    for(i=0;i<chains.length;i++){
      if(chains[i].t!==T_PL){ pk.push(null); continue; }
      var L=chains[i].l;
      if(nKS-si>=L){ pk.push([1,si]); si+=L; }
      else if(nKP-pi>=L){ pk.push([2,pi]); pi+=L; }
      else pk.push(null);
    }
    var tk=[];
    for(i=0;i<trip.length;i++){
      N++; Q+=qCtl(T_T,trip[i],1);
      if(si<nKS){ tk.push([1,si]); si++; }
      else if(pi<nKP){ tk.push([2,pi]); pi++; }
      else tk.push(null);
    }
    N+=sing.length-si+pair.length-pi;
    for(j=si;j<sing.length;j++) Q+=qCtl(T_S,sing[j],1);
    for(j=pi;j<pair.length;j++) Q+=qCtl(T_P,pair[j],1);
    var cost=N-SPLIT_W*Q;
    if(cost>best.cost-1e-9&&!(Math.abs(cost-best.cost)<1e-9&&N<best.n)) return;
    /* 記下這個拆法 */
    var cb=[],ch,cards,k,mv;
    for(i=0;i<chains.length;i++){
      ch=chains[i]; k=ch.t===T_ST?1:ch.t===T_PS?2:3;
      cards=chainCards(ch.m-ch.l+1,ch.l,k); mv=null;
      if(pk[i]){
        var ks=[];
        for(j=0;j<ch.l;j++){
          if(pk[i][0]===1) ks.push(sing[pk[i][1]+j]);
          else { ks.push(pair[pk[i][1]+j]); ks.push(pair[pk[i][1]+j]); }
        }
        mv=mk(pk[i][0]===1?T_PL1:T_PL2,ch.m,ch.l,cards.concat(ks)); mv.k=ks;
      } else mv=mk(ch.t,ch.m,ch.l,cards);
      mv.q=ch.q; cb.push(mv);
    }
    for(i=0;i<trip.length;i++){
      b=trip[i];
      if(!tk[i]) mv=mk(T_T,b,1,[b,b,b]);
      else if(tk[i][0]===1){ mv=mk(T_T1,b,1,[b,b,b,sing[tk[i][1]]]); mv.k=[sing[tk[i][1]]]; }
      else { j=pair[tk[i][1]]; mv=mk(T_T2,b,1,[b,b,b,j,j]); mv.k=[j,j]; }
      mv.q=qCtl(T_T,b,1); cb.push(mv);
    }
    for(j=si;j<sing.length;j++){ mv=mk(T_S,sing[j],1,[sing[j]]); mv.q=qCtl(T_S,sing[j],1); cb.push(mv); }
    for(j=pi;j<pair.length;j++){ mv=mk(T_P,pair[j],1,[pair[j],pair[j]]); mv.q=qCtl(T_P,pair[j],1); cb.push(mv); }
    for(j=0;j<bomb.length;j++){ mv=mk(T_B,bomb[j],1,rep(bomb[j],4)); mv.q=1.25; cb.push(mv); }
    if(rocket){ mv=mk(T_R,14,1,[13,14]); mv.q=1.35; cb.push(mv); }
    best={cost:cost,n:N,combos:cb};
  }

  function rec(r){
    while(r<12&&c[r]===0) r++;
    if(r>=12){ leaf(); return; }
    if(leaves>2500){ return; }
    var L,k,m;
    m=0; while(r+m<12&&c[r+m]>=1) m++;
    for(L=m;L>=5;L--){
      for(k=0;k<L;k++) c[r+k]--;
      chains.push({t:T_ST,m:r+L-1,l:L,q:qCtl(T_ST,r+L-1,L)}); rec(r); chains.pop();
      for(k=0;k<L;k++) c[r+k]++;
    }
    m=0; while(r+m<12&&c[r+m]>=2) m++;
    for(L=m;L>=3;L--){
      for(k=0;k<L;k++) c[r+k]-=2;
      chains.push({t:T_PS,m:r+L-1,l:L,q:qCtl(T_PS,r+L-1,L)}); rec(r); chains.pop();
      for(k=0;k<L;k++) c[r+k]+=2;
    }
    m=0; while(r+m<12&&c[r+m]>=3) m++;
    for(L=m;L>=2;L--){
      for(k=0;k<L;k++) c[r+k]-=3;
      chains.push({t:T_PL,m:r+L-1,l:L,q:qCtl(T_PL,r+L-1,L)}); rec(r); chains.pop();
      for(k=0;k<L;k++) c[r+k]+=3;
    }
    var sv=c[r]; base[r]=sv; c[r]=0; rec(r+1); c[r]=sv; base[r]=0;
  }
  rec(0);
  best.combos.sort(function(a,b){ return a.m-b.m||a.t-b.t; });
  return best;
}

/* 最少幾手出完（純手數，不看控制力；課程與題目用） */
function minHands(cnt){
  var sv=SPLIT_W; SPLIT_W=0;
  var r=splitCalc(cnt); SPLIT_W=sv;
  return r.n;
}
