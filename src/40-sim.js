'use strict';
/* ===== 40-sim：把看不到的牌隨機分給另外兩家，照規則式打法打完，統計勝率 ===== */
function mulberry(a){
  a=a>>>0;
  return function(){
    a=(a+0x6D2B79F5)>>>0; var t=a;
    t=Math.imul(t^(t>>>15),t|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
function shuffleArr(a,rng){
  for(var i=a.length-1;i>0;i--){ var j=Math.floor(rng()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; }
  return a;
}
function cloneS(S){
  return {h:[S.h[0].slice(),S.h[1].slice(),S.h[2].slice()],n:S.n.slice(),land:S.land,turn:S.turn,
          last:S.last,lw:S.lw,pl:S.pl.slice(),bombs:S.bombs,np:S.np.slice(),wild:S.wild};
}
function applyMove(S,who,mv){
  if(mv.t){
    var h=S.h[who], c=mv.c, i;
    for(i=0;i<c.length;i++){ h[c[i]]--; S.pl[c[i]]++; }
    S.n[who]-=c.length; S.last=mv; S.lw=who; S.np[who]++;
    if(mv.t>=T_B) S.bombs++;
  }
  S.turn=nextP(who);
}
/* 打到結束；回傳贏家座位 */
function rollout(S,lv){
  if(S.wild>=0) virtualize(S);
  var who, mv, g=0;
  while(g++<400){
    who=S.turn;
    mv=policy(S,who,lv?lv[who]:2);
    if(!mv.t&&(!S.last||S.lw===who)){ var lo=lowestRank(S.h[who]); mv=mk(T_S,lo,1,[lo]); }
    applyMove(S,who,mv);
    if(S.n[who]===0) return who;
  }
  return S.land;
}
/* 明牌時只有一種牌局，照規則打只會得到「必贏」或「必輸」；讓每個人偶爾（10%）換一手，看哪個出法最穩 */
function rolloutEps(S,rng){
  if(S.wild>=0) virtualize(S);
  var who, mv, g=0, f, c, fr;
  while(g++<400){
    who=S.turn; fr=!S.last||S.lw===who; mv=policy(S,who,2);
    if(rng()<0.1&&mv.c.length!==S.n[who]){ c=fr?split(S.h[who]).combos:genFollow(S.h[who],S.last).concat([PASS]); mv=c[Math.floor(rng()*c.length)]; }
    if(!mv.t&&fr){ f=lowestRank(S.h[who]); mv=mk(T_S,f,1,[f]); }
    applyMove(S,who,mv);
    if(S.n[who]===0) return who;
  }
  return S.land;
}
function sideWin(S,winner,me){ return (winner===S.land)===(me===S.land); }
/* 結果倍數：炸彈、春天 */
function outcomeMult(S,winner){
  var m=Math.pow(2,S.bombs), L=S.land, a=nextP(L), b=nextP(a);
  if(winner===L&&S.np[a]===0&&S.np[b]===0) m*=2;
  if(winner!==L&&S.np[L]<=1) m*=2;
  return m;
}

/* 已知資訊 K：{me, hand(我的牌計數), n:[三家張數], pl, land, botLeft(地主手上還沒出的底牌計數，沒有就 null)} → 抽一個世界 */
function sampleWorld(K,rng){
  var me=K.me, a=nextP(me), b=nextP(a), i, j, U=[], hs=[null,null,null];
  hs[me]=K.hand.slice(); hs[a]=zero15(); hs[b]=zero15();
  var u=zero15();
  for(i=0;i<13;i++) u[i]=4-K.hand[i]-K.pl[i];
  u[13]=1-K.hand[13]-K.pl[13]; u[14]=1-K.hand[14]-K.pl[14];
  if(K.open){ var mt=3-me-K.land; hs[K.land]=K.open.slice(); for(i=0;i<15;i++) hs[mt][i]=u[i]-K.open[i]; return hs; }
  var na=K.n[a], nb=K.n[b];
  if(K.botLeft&&K.land!==me){
    for(i=0;i<15;i++){
      var k=Math.min(K.botLeft[i],u[i]);
      if(k){ hs[K.land][i]+=k; u[i]-=k; if(K.land===a) na-=k; else nb-=k; }
    }
  }
  for(i=0;i<15;i++) for(j=0;j<u[i];j++) U.push(i);
  shuffleArr(U,rng);
  for(i=0;i<U.length;i++){ if(i<na) hs[a][U[i]]++; else hs[b][U[i]]++; }
  return hs;
}


/* ---- 讀牌：把對手之前的每個決定記下來，拿抽到的世界去對——照他的打法，拿那手牌會不會做出一樣的事 ---- */
var READ_M = 12;              /* 只對最近幾個決定 */
function buildObs(hist,land,me){
  var n=[17,17,17], pl=zero15(), last=null, lw=-1, bombs=0, np=[0,0,0], obs=[], i, j, e;
  n[land]=20;
  for(i=0;i<hist.length;i++){
    e=hist[i];
    if(e.who!==me) obs.push({who:e.who,mv:e.mv,n:n.slice(),pl:pl.slice(),last:last,lw:lw,bombs:bombs,np:np.slice(),after:null,i:i});
    if(e.mv.t){
      for(j=0;j<e.mv.c.length;j++) pl[e.mv.c[j]]++;
      n[e.who]-=e.mv.c.length; last=e.mv; lw=e.who; np[e.who]++; if(e.mv.t>=T_B) bombs++;
    }
  }
  /* after＝那個決定（含）之後他又出掉的牌：現在的手牌加回去就是當時的手牌 */
  var acc=[zero15(),zero15(),zero15()], k=obs.length-1;
  for(i=hist.length-1;i>=0;i--){
    e=hist[i];
    if(e.mv.t) for(j=0;j<e.mv.c.length;j++) acc[e.who][e.mv.c[j]]++;
    if(k>=0&&obs[k].i===i){ obs[k].after=acc[e.who].slice(); k--; }
  }
  return obs.slice(-READ_M);
}
/* 一個世界的份量：每個決定「一樣」×1、「都有出但不同手」×mid、「一個出一個不出」×eps */
var READ_W = {1:[0.5,0.12],2:[0.55,0.22],3:[0.7,0.4],4:[0.7,0.4],5:[0.3,0.4]};      /* 5＝高手當農民（56-farm） */
/* 叫牌線索：把另外兩家還原成叫牌時的 17 張，跟他叫的分數對得上嗎（1＝對得上，差越多越小） */
function bidFit(K,hs){
  var B=K.bid, f=1, p, i, h, e, d;
  for(p in B.lim){
    p=+p; h=hs[p].slice();
    for(i=0;i<15;i++) h[i]+=B.by[p][i]-(p===K.land?B.bot[i]:0);
    for(i=0;i<15;i++) if(h[i]<0) return 0.02;
    e=bidEst(h); d=Math.max(0,B.lim[p][0]-e,e-B.lim[p][1]); if(d) f*=Math.max(0.02,Math.exp(-d/0.03));
  }
  return f;
}
/* 抽一種發牌；有叫牌線索時，對不上的重抽，最多 8 次，剩下的差距記在份量裡 */
function drawWorld(K,rng){
  var t, hs, f; if(!K.bid) return {hs:sampleWorld(K,rng),f:1};
  for(t=0;t<8;t++){ hs=sampleWorld(K,rng); f=bidFit(K,hs); if(f>=1||rng()<f) return {hs:hs,f:1}; }
  return {hs:hs,f:f};
}
function worldWeight(K,hs){
  var obs=K.obs||[], w=1, i, j, o, h, S, pm, lv, P;
  for(i=0;i<obs.length;i++){
    o=obs[i]; h=hs[o.who].slice();
    for(j=0;j<15;j++) h[j]+=o.after[j];
    S={h:[null,null,null],n:o.n,land:K.land,turn:o.who,last:o.last,lw:o.lw,pl:o.pl,bombs:o.bombs,np:o.np};
    S.h[o.who]=h;
    lv=(K.lvm&&K.lvm[o.who])||2; P=READ_W[lv===3&&o.who!==K.land?5:lv];
    pm=policy(S,o.who,lv===1?1:2);
    if(!pm.t!==!o.mv.t) w*=P[1];
    else if(pm.t&&(pm.t!==o.mv.t||pm.m!==o.mv.m)) w*=P[0];
    if(w<1e-6) return 1e-6;
  }
  return w;
}
/* 讀牌結果：每個對手拿著某張大牌的機率（讀牌後 vs 純隨機） */
function readStats(K,pool,wts,picked){
  var me=K.me, a=nextP(me), b=nextP(a), keys=[14,13,12,11], out={a:a,b:b,rows:[],ess:0}, i, r, sw=0, sw2=0;
  for(i=0;i<wts.length;i++){ sw+=wts[i]; sw2+=wts[i]*wts[i]; }
  out.ess=sw2?sw*sw/sw2:0; out.raw=pool.length;
  keys.forEach(function(r){
    var pa=0,pr=0,pb=0,qr=0,any=false;
    for(i=0;i<pool.length;i++){ if(pool[i][a][r]||pool[i][b][r]) any=true; if(pool[i][a][r]){ pr++; pa+=wts[i]; } if(pool[i][b][r]){ qr++; pb+=wts[i]; } }
    if(any) out.rows.push({r:r,a:pa/sw,b:pb/sw,pa:pr/pool.length,pb:qr/pool.length});
  });
  var ba=0,bb=0,bp=0;
  for(i=0;i<pool.length;i++){
    var ha=false,hb=false;
    for(r=0;r<13;r++){ if(pool[i][a][r]===4) ha=true; if(pool[i][b][r]===4) hb=true; }
    if(pool[i][a][13]&&pool[i][a][14]) ha=true; if(pool[i][b][13]&&pool[i][b][14]) hb=true;
    if(ha){ ba+=wts[i]; bp++; } if(hb) bb+=wts[i];
  }
  out.bombA=ba/sw; out.bombB=bb/sw;
  return out;
}

/* 逐步執行的評估器：每個候選出法在同一批世界裡各打完一次 */
function Evaluator(K,base,cands,maxK,seed){
  this.K=K; this.base=base; this.cands=cands; this.maxK=maxK; this.k=0;
  this.rng=mulberry(seed||1);
  this.w=cands.map(function(){return 0;});
  this.pt=cands.map(function(){return 0;});
  this.reading=!!(K.obs&&K.obs.length)||!!K.bid;
  this.R=this.reading?maxK*3:0; this.pool=[]; this.wts=[]; this.sel=null; this.read=null;
}
/* 讀牌：先抽 3 倍的世界、算份量，再照份量挑出要模擬的那一批 */
Evaluator.prototype.prep=function(t0,ms){
  var K=this.K, hs, i;
  while(this.pool.length<this.R){
    hs=drawWorld(K,this.rng); this.pool.push(hs.hs); this.wts.push(hs.f*worldWeight(K,hs.hs));
    if(Date.now()-t0>=ms) return false;
  }
  var sw=0; for(i=0;i<this.wts.length;i++) sw+=this.wts[i];
  var step=sw/this.maxK, u=this.rng()*step, acc=0, j=0; this.sel=[];
  for(i=0;i<this.maxK;i++){
    var target=u+i*step;
    while(j<this.wts.length-1&&acc+this.wts[j]<target){ acc+=this.wts[j]; j++; }
    this.sel.push(j);
  }
  this.read=readStats(K,this.pool,this.wts);
  return true;
};
Evaluator.prototype.step=function(ms){
  var t0=Date.now(), K=this.K, me=K.me, i, hs, S, mv, win, wnr;
  if(this.reading&&!this.sel){ if(!this.prep(t0,ms)) return false; }
  while(this.k<this.maxK&&!(this.stopAt&&this.k>=this.stopAt)){
    hs=this.reading?this.pool[this.sel[this.k]]:sampleWorld(K,this.rng);
    for(i=0;i<this.cands.length;i++){
      mv=this.cands[i];
      S={h:[hs[0].slice(),hs[1].slice(),hs[2].slice()],n:K.n.slice(),land:K.land,turn:me,
         last:this.base.last,lw:this.base.lw,pl:K.pl.slice(),bombs:this.base.bombs,np:this.base.np.slice(),wild:K.wild};
      applyMove(S,me,mv);
      wnr=S.n[me]===0?me:K.open?rolloutEps(S,this.rng):rollout(S,null);
      win=sideWin(S,wnr,me);
      if(win) this.w[i]++;
      this.pt[i]+=(win?1:-1)*outcomeMult(S,wnr);
    }
    this.k++;
    if(Date.now()-t0>=ms) break;
  }
  return this.k>=this.maxK||!!(this.stopAt&&this.k>=this.stopAt);
};
Evaluator.prototype.rate=function(i){ return this.k?this.w[i]/this.k:0; };
/* 顯示用的勝率：模擬裡大家都照規則式打法，對手較強或你當農民時會太樂觀。用冠軍教練實際打完的整局校正（test/coachcal.js 產生，test/t14.js 核對公式）。
   每組＝[常數, 原始勝率的對數勝算, 牌還很多時（只有地主）, 每一局模擬都贏時]；普通對手、你當地主時本來就準，沒有列 */
var COACH_CAL={L3:[-0.99,0.80,0.92,1.73],L4:[-2.08,0.99,1.48,1.89],F2:[-0.49,0.78,0,3.10],F3:[-1.28,0.63,0,2.37],F4:[-1.49,0.49,0,2.31]};
function coachCal(p,key,n){
  var c=COACH_CAL[key], q, z; if(!c) return p;
  q=Math.max(0.02,Math.min(0.98,p)); z=c[0]+c[1]*Math.log(q/(1-q))+c[2]*(n-27)/27+(p>=0.9999?c[3]:0);
  return 1/(1+Math.exp(-z));
}
/* 教練選的那一手套校正；其他出法保持跟它的原始差距（不放大誤差），太低時改照比例，不會變負的 */
Evaluator.prototype.show=function(r){
  if(!this.cal) return r;
  var a=this.rate(pickFromEval(this,0.015)), c=coachCal(a,this.cal,this.base.tot);
  return a?Math.min(1,Math.max(c-(a-r),c*Math.min(1,r/a))):Math.min(r,c);
};
Evaluator.prototype.disp=function(i){ return this.cands[i].c.length===this.K.n[this.K.me]?1:this.show(this.rate(i)); };
Evaluator.prototype.bestIdx=function(){
  var b=0,i; for(i=1;i<this.cands.length;i++) if(this.w[i]>this.w[b]||(this.w[i]===this.w[b]&&this.pt[i]>this.pt[b])) b=i;
  return b;
};

/* 叫地主評估：我拿 17 張，其餘 37 張隨機 → 我當地主的勝率、別人當地主時我當農民的勝率 */
/* 從叫牌紀錄推另外兩家的牌力範圍（跟電腦自己的叫牌門檻同一套）；回傳 {座位:[下限,上限]} */
function bidLimits(log,mode,me,lv){
  var lim={}, hi=0;
  log.forEach(function(e){
    var lo=0, up=1, sl=(lv&&lv[e.who]===1)?0.12:0.025;
    if(mode==='score'){
      if(e.v){ lo=[0,0.47,0.54,0.62][e.v]; up=[1,0.54,0.62,1][e.v]; hi=e.v; } else up=[0.47,0.54,0.62][hi];
    } else { var t=e.stage==='rob'?0.58:0.48; if(e.v) lo=t; else up=t; }
    if(e.who===me) return;
    var o=lim[e.who]||[0,1]; lim[e.who]=[Math.max(o[0],lo-sl),Math.min(o[1],up+sl)];
  });
  return lim;
}
function BidEvaluator(hand,me,maxK,seed,lim,other){
  this.lim=lim||{}; this.other=(other===undefined||other===me)?-1:other;   /* other＝已經叫到的人：我不叫就當他是地主 */
  this.hand=hand; this.me=me; this.maxK=maxK; this.k=0; this.rng=mulberry(seed||7);
  this.wL=0; this.wF=0; this.ptL=0; this.ptF=0;
}
BidEvaluator.prototype.step=function(ms){
  var t0=Date.now(), me=this.me, a=nextP(me), b=nextP(a), i, U, hs, bot, S, w, L;
  while(this.k<this.maxK){
    U=[]; for(i=0;i<13;i++) for(var j=0;j<4-this.hand[i];j++) U.push(i);
    if(!this.hand[13]) U.push(13); if(!this.hand[14]) U.push(14);
    for(var tr=0;tr<30;tr++){                      /* 前面叫過、不叫都是線索：對不上的發牌重抽，最多 30 次 */
      shuffleArr(U,this.rng);
      bot=cntOf(U.slice(0,3)); hs=[null,null,null];
      hs[me]=this.hand.slice(); hs[a]=cntOf(U.slice(3,20)); hs[b]=cntOf(U.slice(20,37));
      var la=this.lim[a], lb=this.lim[b], ea=la?bidEst(hs[a]):0, eb=lb?bidEst(hs[b]):0;
      if((!la||(ea>=la[0]&&ea<=la[1]))&&(!lb||(eb>=lb[0]&&eb<=lb[1]))) break;
    }
    /* 我當地主 */
    S={h:[hs[0].slice(),hs[1].slice(),hs[2].slice()],n:[17,17,17],land:me,turn:me,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0],wild:this.lz?Math.floor(this.rng()*13):-1};
    for(i=0;i<15;i++) S.h[me][i]+=bot[i]; S.n[me]=20;
    w=rollout(S,null); if(w===me) this.wL++; this.ptL+=(w===me?1:-1)*outcomeMult(S,w);
    /* 牌比較好的那個對手當地主 */
    L=this.other>=0?this.other:bidEst(hs[a])>=bidEst(hs[b])?a:b;
    S={h:[hs[0].slice(),hs[1].slice(),hs[2].slice()],n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0],wild:this.lz?Math.floor(this.rng()*13):-1};
    for(i=0;i<15;i++) S.h[L][i]+=bot[i]; S.n[L]=20;
    w=rollout(S,null); if(w!==L) this.wF++; this.ptF+=(w!==L?1:-1)*outcomeMult(S,w);
    this.k++;
    if(Date.now()-t0>=ms) break;
  }
  return this.k>=this.maxK;
};

/* 同一家拿到炸彈／王炸的機率：外面 T=a+b 張，其中某 4 張（或 2 張王）全在同一家 */
function binom(n,k){ if(k<0||k>n) return 0; var r=1; for(var i=1;i<=k;i++) r=r*(n-k+i)/i; return r; }
function sameHandProb(a,b,g){
  var T=a+b; if(T<g) return 0;
  return (binom(T-g,a-g)+binom(T-g,b-g))/binom(T,a);
}
function oneHandProb(a,b,g){ var T=a+b; if(T<g) return 0; return binom(T-g,a-g)/binom(T,a); }
