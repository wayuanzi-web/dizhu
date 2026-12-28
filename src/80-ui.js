'use strict';
/* ===== 80-ui：牌局畫面、流程、教練、檢討 ===== */
function $(id){ return document.getElementById(id); }
function load(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)); if(v&&typeof v==='object'){ for(var x in d) if(!sameKind(v[x],d[x])) v[x]=d[x]; return v; } }catch(e){} return d; }
/* 存檔的欄位型別不對（壞掉、舊版）就用預設值 */
function sameKind(a,b){ if(a===undefined) return false; if(b===null) return a===null||typeof a==='object'; if(a===null||typeof a!==typeof b||Array.isArray(a)!==Array.isArray(b)) return false; return typeof a!=='number'||isFinite(a); }
function save(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function pct(x){ return Math.round(x*100)+'%'; }
function esc(s){ return String(s).replace(/[&<>]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]; }); }

var SET=load('dizhu-set-1',{mode:'score',ns:false,lv:2,speed:2,coach:'champ',peek:false,counter:true,autopass:true,auto:false,snd:2,open:false,lz:false});
if([1,2,3,4].indexOf(SET.lv)<0) SET.lv=2; if([1,2,3,4].indexOf(SET.speed)<0) SET.speed=2; if([0,1,2].indexOf(SET.snd)<0) SET.snd=2; if(['master','champ','solid','off'].indexOf(SET.coach)<0) SET.coach='champ'; if(SET.mode!=='rob') SET.mode='score';
var ST=load('dizhu-stats-1',{hands:0,win:0,landN:0,landW:0,farmN:0,farmW:0,score:0,bombs:0,spring:0,streak:0,best:0,ok:0,warn:0,bad:0,bidOk:0,bidN:0});
var G=null, UI={sel:{},hints:null,hintI:-1,timer:0,ctimer:0,coach:null,dec:[],open:{},cant:false,view:'game'};
var SPEEDS=['慢','中','快','超快'], LVS=['','新手','普通','高手','大師'], COACH={master:'大師',champ:'冠軍',solid:'穩健',off:'關'};
function delay(){ return [1000,600,330,130][SET.speed-1]; }
function toast(msg){ var t=$('toast'); t.textContent=msg; t.style.display='block'; clearTimeout(toast.t); toast.t=setTimeout(function(){ t.style.display='none'; },2200); }
function armCtrl(){ var c=$('ctrl'), k=$('coach'); c.classList.add('arm'); k.classList.add('arm'); clearTimeout(armCtrl.t); armCtrl.t=setTimeout(function(){ c.classList.remove('arm'); k.classList.remove('arm'); },450); }

var GLOSS={
 '手數':'把手牌拆成一手一手的牌型之後，一共要出幾次才出得完。手數越少越好打。',
 '控制牌':'出去多半沒人壓得住、能把出牌權搶回來的牌：大王、小王、2、炸彈，或外面已經沒有更大的那一手。',
 '出牌權':'另外兩家都不出時，最後出牌的人可以自由領出任何牌型。小牌和長牌型只有這時候出得掉。',
 '頂牌':'農民坐在地主上家時，把牌墊高，逼地主用大牌才能過，不讓他便宜送走小牌。',
 '必勝路線':'照已經出過的牌推算，接下來每一手都沒人壓得住（或最多只有最後一手會被壓），照順序出就一定贏。',
 '春天':'地主贏而且農民一張都沒出，分數 ×2。地主只出了第一手就輸叫反春天，也 ×2。',
 '世界':'模擬時把還沒出現的牌隨機分給另外兩家的一種分法。每個世界都把整局打完，統計你這一邊贏了幾次。',
 '底牌':'發牌剩下的 3 張，翻開後歸地主。農民可以記住這 3 張在地主手上。'
};
function glossify(html){
  var used={};
  return html.replace(/手數|控制牌|出牌權|頂牌|必勝路線|春天|世界|底牌/g,function(w,off,str){
    if(used[w]) return w;
    var lt=str.lastIndexOf('<',off), gt=str.lastIndexOf('>',off);
    if(lt>gt) return w;
    used[w]=1; return '<button class="g" data-g="'+w+'">'+w+'</button>';
  });
}
document.addEventListener('click',function(e){
  var g=e.target.closest&&e.target.closest('.g'); if(!g) return;
  var nx=g.nextElementSibling;
  if(nx&&nx.classList.contains('gdef')){ nx.remove(); return; }
  var d=document.createElement('span'); d.className='gdef'; d.textContent=g.dataset.g+'：'+GLOSS[g.dataset.g]; g.after(d);
});

/* ---------- 音效、報牌、特效 ---------- */
var SNDS=['靜音','音效','報牌'], AU=null, FXT=0;
function unlockAudio(){
  if(!SET.snd) return;
  try{
    if(!AU){ var A=window.AudioContext||window.webkitAudioContext; if(A) AU=new A(); }
    if(AU&&AU.state!=='running') AU.resume();
    if(SET.snd===2&&!unlockAudio.v&&window.speechSynthesis){ unlockAudio.v=1; var u=new SpeechSynthesisUtterance(' '); u.volume=0; speechSynthesis.speak(u); }
  }catch(e){}
}
document.addEventListener('pointerdown',unlockAudio,true);
document.addEventListener('click',unlockAudio,true);
function tone(f,t,d,v,type,f2){
  var o=AU.createOscillator(), g=AU.createGain(), t0=AU.currentTime+t;
  o.type=type||'sine'; o.frequency.setValueAtTime(f,t0); if(f2) o.frequency.exponentialRampToValueAtTime(f2,t0+d);
  g.gain.setValueAtTime(0.0001,t0); g.gain.exponentialRampToValueAtTime(v,t0+0.008); g.gain.exponentialRampToValueAtTime(0.0001,t0+d);
  o.connect(g); g.connect(AU.destination); o.start(t0); o.stop(t0+d+0.02);
}
function noise(t,d,v,fc){
  var n=Math.floor(AU.sampleRate*d), b=AU.createBuffer(1,n,AU.sampleRate), x=b.getChannelData(0), i;
  for(i=0;i<n;i++) x[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
  var s=AU.createBufferSource(), f=AU.createBiquadFilter(), g=AU.createGain();
  s.buffer=b; f.type='lowpass'; f.frequency.value=fc; g.gain.value=v;
  s.connect(f); f.connect(g); g.connect(AU.destination); s.start(AU.currentTime+t);
}
function sfx(k){
  if(!SET.snd||!AU||AU.state!=='running') return;
  try{
    if(k==='card') noise(0,0.07,0.5,2600);
    else if(k==='deal'){ for(var i=0;i<9;i++) noise(i*0.055,0.05,0.28,3200); }
    else if(k==='pass') tone(190,0,0.09,0.1,'sine',150);
    else if(k==='boom'){ noise(0,0.9,1,620); tone(120,0,0.6,0.5,'sine',34); }
    else if(k==='rocket'){ tone(260,0,0.4,0.14,'sawtooth',1500); noise(0.38,1.1,1,760); tone(130,0.38,0.8,0.5,'sine',30); }
    else if(k==='run'){ [523,659,784].forEach(function(f,j){ tone(f,j*0.06,0.13,0.12,'triangle'); }); }
    else if(k==='warn'){ tone(880,0,0.1,0.12,'square'); tone(880,0.16,0.1,0.12,'square'); }
    else if(k==='win'){ [523,659,784,1047].forEach(function(f,j){ tone(f,j*0.12,0.3,0.16,'triangle'); }); }
    else if(k==='lose'){ [392,330,262].forEach(function(f,j){ tone(f,j*0.17,0.32,0.13,'triangle'); }); }
  }catch(e){}
}
function say(t){
  if(SET.snd!==2||!window.speechSynthesis) return;
  try{ speechSynthesis.cancel(); var u=new SpeechSynthesisUtterance(t); u.lang='zh-TW'; u.rate=1.25; speechSynthesis.speak(u); }catch(e){}
}
function sayMove(mv){
  switch(mv.t){
    case T_PASS: return '不要';
    case T_S: return RN[mv.m];
    case T_P: return '對'+RN[mv.m];
    case T_T: return '三個'+RN[mv.m];
    case T_PL: case T_PL1: case T_PL2: return '飛機';
  }
  return TNAME[mv.t];
}
function banner(t,cls){
  var b=$('fx'); b.textContent=t; b.className=''; void b.offsetWidth; b.className='on '+(cls||'');
  clearTimeout(FXT); FXT=setTimeout(function(){ b.className=''; },1000);
}
/* 每出一手之後：聲音、報牌、大牌型字幕、快出完警告 */
function fxPlay(who,mv){
  var n=G.cards[who].length, w=['你','下家','上家'][who], txt=sayMove(mv);
  UI.anim=G.hist.length;
  if(!mv.t) sfx('pass');
  else if(mv.t===T_R){ sfx('rocket'); banner('王炸','boom'); }
  else if(mv.t===T_B){ sfx('boom'); banner('炸彈','boom'); }
  else if(mv.t>=T_ST&&mv.t<=T_PL2){ sfx('run'); banner(mv.t>=T_PL?'飛機':TNAME[mv.t]); }
  else sfx('card');
  if(mv.t&&n&&n<=2){ sfx('warn'); if(who) txt+='，剩'+(n===1?'一':'兩')+'張'; }
  say(txt);
}

/* ---------- 開局與流程 ---------- */
/* 實戰考核：對高手電腦，教練、提示、偷看、託管全關；只算「出法之間勝率差 10% 以上」的決定 */
var EX_NEED=20, EX_PASS=0.85;
function exAdd(g){
  var X=LP.ex; if(!G.exam||!X||X.n>=EX_NEED) return;
  X.n++; X.s+=g==='ok'?1:g==='warn'?0.5:0; X[g]++;
  if(X.n>=EX_NEED&&(!LP.exam||X.s/X.n>LP.exam)) LP.exam=X.s/X.n;
  save('dizhu-learn-1',LP);
}
function startExam(fresh){
  if(fresh||!LP.ex||!(LP.ex.n<EX_NEED)){ LP.ex={n:0,s:0,ok:0,warn:0,bad:0,b:0}; LP.exHand=null; save('dizhu-learn-1',LP); }
  else if(G&&G.exam&&G.phase!=='over'){ render(); return; }                 /* 這一局還沒打完：接著打，不能換牌 */
  else if(LP.exHand&&LP.exHand.G){                                          /* 中途離開過：接回同一局 */
    var H=LP.exHand; LP.exHand=null; save('dizhu-learn-1',LP);
    if(resumeHand(H)) return;
  }
  startHand(0,true);
}
function resumeHand(H){
  try{ clearTimeout(UI.timer); stopCoach(); G=H.G; UI.dec=H.dec||[]; UI.sel={}; UI.coach=null; UI.anim=-1; advance(); return true; }
  catch(e){ try{ localStorage.removeItem('dizhu-hand-1'); }catch(e2){} return false; }
}
/* 每日一局：同一天大家拿到同一副牌，對手固定高手、叫分制；一天只記第一次的結果 */
function dayKey(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function startDaily(){
  var k=dayKey(), H=LP.dayHand;
  if(LP.day[k]!==undefined) return false;
  if(G&&G.daily===k&&!G.replay&&G.phase!=='over'){ render(); scheduleAuto(); return true; }
  if(H&&H.G&&H.G.daily===k){ LP.dayHand=null; save('dizhu-learn-1',LP); if(resumeHand(H)) return true; }
  startHand(+k.replace(/-/g,'')*7+11,false,k); return true;
}
function startHand(seed,exam,daily){
  clearTimeout(UI.timer); stopCoach();
  if(!exam&&G&&G.exam&&G.phase!=='over'){ LP.exHand={G:G,dec:UI.dec}; save('dizhu-learn-1',LP); }
  if(!daily&&G&&G.daily&&!G.replay&&G.phase!=='over'){ LP.dayHand={G:G,dec:UI.dec}; save('dizhu-learn-1',LP); }
  G=newGame({seed:seed||((Date.now()^(Math.random()*1e9))>>>0),mode:exam||daily?'score':SET.mode,ns:!exam&&!daily&&SET.ns,lv:exam||daily?[0,3,3]:[0,SET.lv,SET.lv],first:exam?null:daily?seed%3:ST.hands%3,ask:!exam&&!daily&&SET.open,lz:!exam&&!daily&&SET.lz});
  if(daily) G.daily=daily;
  if(NETL.state!=='err') needNet();
  if(exam){ G.exam=1; G.exn0=LP.ex.n; }
  UI.dec=[]; UI.sel={}; UI.coach=null; UI.anim=-1;
  sfx('deal');
  advance();
  var hd=$('hand'); hd.classList.add('deal'); setTimeout(function(){ hd.classList.remove('deal'); },700);
}
/* 重打：從這一局的第 no 手重新開始（同一副牌），不計入統計；原局先留著 */
function startReplay(no,byCoach){
  var hs=handAt(no), O=G.replay?UI.orig:{G:G,dec:UI.dec}, g=JSON.parse(JSON.stringify(G)), i, e, j;
  g.cards=hs; g.hist=g.hist.slice(0,no); g.pl=zero15(); g.np=[0,0,0]; g.bombs=0; g.last=null; g.lw=-1; g.result=null; g.counted=0; g.phase='play';
  g.botLeft=cntOf(ranksOf(g.bottom)); delete g.exam; delete g.exn0; delete g.exact; delete g.exBusy; g.turn=g.land;
  for(i=0;i<no;i++){
    e=g.hist[i];
    if(e.mv.t){
      for(j=0;j<e.mv.c.length;j++){ g.pl[e.mv.c[j]]++; if(e.who===g.land&&g.botLeft[e.mv.c[j]]>0) g.botLeft[e.mv.c[j]]--; }
      g.last=e.mv; g.lw=e.who; g.np[e.who]++; if(e.mv.t>=T_B) g.bombs++;
    }
    g.turn=nextP(e.who);
  }
  g.replay=byCoach?2:1; g.from=no;
  UI.orig=O; save('dizhu-orig-1',O); closeModal();
  clearTimeout(UI.timer); stopCoach(); G=g; UI.dec=[]; UI.sel={}; UI.coach=null; UI.anim=-1; window.scrollTo(0,0); advance();
}
function backToOrig(){
  if(!UI.orig) UI.orig=load('dizhu-orig-1',{G:null,dec:[]});
  if(!UI.orig.G){ startHand(); return; }
  clearTimeout(UI.timer); stopCoach(); G=UI.orig.G; UI.dec=UI.orig.dec; UI.coach=null; UI.sel={}; UI.anim=-1; persist(); render(); openModal(reviewHTML());
}
function autoOn(){ return (SET.auto&&!G.exam)||G.replay===2; }
function persist(){ save('dizhu-hand-1',{G:G,dec:UI.dec}); }
function advance(){
  clearTimeout(UI.timer); stopCoach();
  if(G.phase==='bid') UI.sel={};      /* 出牌階段保留先選好的牌，自己出完才清 */
  UI.hints=null; UI.hintI=-1; UI.cant=false;
  if(G.phase==='double'){
    [1,2].forEach(function(w){ if(!G.dblDone[w]) gDouble(G,w,botDouble(G,w)); });
  }
  if(G.phase==='over'){ onOver(); render(); armCtrl(); persist(); return; }
  if(G.wild>=0&&!G.wshown){ G.wshown=1; banner('癩子 '+RN[G.wild]); say('癩子是'+RN[G.wild]); }
  persist();                            /* 每一步都存：重新整理不能悔棋，也不會掉進度 */
  if(G.phase==='open'){
    if(G.land===0){ startOpenCoach(); render(); armCtrl(); scheduleAuto(); }
    else { render(); UI.timer=setTimeout(function(){ var v=landChance(G.land,160)>=0.9; gOpen(G,v); if(v){ say('明牌'); banner('明牌'); } advance(); },delay()); }
    return;
  }
  if(G.phase==='double'){ startDblCoach(); render(); armCtrl(); scheduleAuto(); return; }
  if(G.turn===0){
    if(G.phase==='bid') startBidCoach(); else humanTurn();
    render(); armCtrl(); scheduleAuto();
    return;
  }
  render();
  UI.timer=setTimeout(G.phase==='bid'?botBid:botPlay,delay());
}
/* 自動不出與託管共用一個計時器，動手前再確認一次開關 */
function scheduleAuto(){
  var mine=G.phase==='double'||(G.turn===0&&G.phase!=='over');
  if(!mine) return;
  clearTimeout(UI.timer);
  if(G.phase==='play'&&UI.cant&&(SET.autopass||G.replay===2)){ UI.timer=setTimeout(function(){ humanPlay([]); },Math.max(650,delay())); return; }
  if(!autoOn()||!UI.coach||!UI.coach.done) return;
  UI.timer=setTimeout(function(){ if(autoOn()) coachDo(); },Math.max(350,delay()));
}
/* 加倍：看得到自己的牌和底牌，模擬 240 局；別人已經決定，贏面過半就值得加 */
function landChance(me,N){                     /* 從 me 看得到的資訊，模擬 me 這一邊的勝率 */
  var S=simS(G), K=knownOf(S,me,G.land===me?null:G.botLeft,[],null,G.open,bidClue(G,me)), rng=mulberry(G.seed+77), w=0, tot=0, i, S2, d;
  for(i=0;i<N;i++){ d=drawWorld(K,rng); S2=cloneS(S); S2.h=d.hs; S2.turn=S2.land; tot+=d.f; if(sideWin(S2,K.open?rolloutEps(S2,rng):rollout(S2,null),me)) w+=d.f; }
  return me===0&&G.land!==0&&!G.open&&!(G.wild>=0)?farmBidCal(w/tot,oppLv()):w/tot;
}
function startDblCoach(){
  var p=landChance(0,240), th=G.open&&G.land===0?0.62:0.53;      /* 自己攤了牌，農民會打得更準，門檻高一點 */
  UI.coach={kind:'dbl',done:true,p:p,k:240,th:th,v:p>=th?1:0};
}
/* 明牌的門檻由 test/openev.js 量出來：模擬勝率 80% 以上，攤牌後仍有九成左右，倍數 ×2 划算；留一點餘地用 85% */
function startOpenCoach(){ var p=landChance(0,240); UI.coach={kind:'open',done:true,p:p,k:240,v:p>=0.85?1:0}; }
function humanOpen(v){
  if(G.phase!=='open'||G.land!==0) return;
  var C=UI.coach;
  if(C&&C.kind==='open') UI.dec.push({kind:'open',ids:G.cards[0].slice(),p:C.p,k:C.k,mine:v?'明牌':'不明牌',pick:C.v?'明牌':'不明牌',grade:v===C.v||Math.abs(C.p-0.85)<0.08?'ok':v?(C.p<0.65?'bad':'warn'):'warn'});
  gOpen(G,v); if(v){ say('明牌'); banner('明牌'); } advance();
}
function humanDouble(v){
  if(G.phase!=='double') return;
  var C=UI.coach;
  if(C&&C.kind==='dbl') UI.dec.push({kind:'dbl',ids:G.cards[0].slice(),p:C.p,k:C.k,mine:v?'加倍':'不加倍',pick:C.v?'加倍':'不加倍',grade:v===C.v||Math.abs(C.p-C.th)<0.05?'ok':Math.abs(C.p-C.th)<0.12?'warn':'bad'});
  gDouble(G,0,v); advance();
}
function botBid(){
  var w=G.turn, c=cntOf(ranksOf(G.cards[w])), r=gRnd(G), v;
  if(G.mode==='score') v=botBidScore(c,G.bid.hi,G.lv[w],r);
  else v=botBidRob(c,G.bid.stage==='rob',G.lv[w],r)?1:0;
  say(bidLabel(v).replace('叫 ',''));
  if(gBid(G,v)==='redeal') toast('沒有人叫地主，重新發牌');
  advance();
}
/* 大師：對手等級或教練用到時才需要模型；沒準備好就先用高手／冠軍頂著 */
function wantNet(){ return SET.lv===4||SET.coach==='master'; }
function netProgress(){ Array.prototype.forEach.call(document.querySelectorAll('.netp'),function(e){ e.textContent=netText(); }); }
function netText(){ return netReady()?'大師模型已在這台裝置，離線也能用。':NETL.state==='load'?'下載大師模型… '+Math.min(99,Math.round(100*NETL.got/NET_SIZE))+'%':NETL.state==='err'?'大師模型沒下載成功，先用高手和冠軍代替。連上網路後再選一次「大師」。':'大師第一次使用要下載約 7 MB。'; }
function needNet(cacheOnly){
  if(!wantNet()||netReady()) return;
  netLoad(function(ok){
    if(!ok&&!cacheOnly) toast('大師模型沒下載成功，先用高手和冠軍代替');
    if(ok&&!cacheOnly) toast('大師準備好了');
    if(UI.view==='set') renderSet();
    if(ok&&G&&G.phase==='play'&&G.turn===0&&masterOn()&&UI.view==='game'){ stopCoach(); humanTurn(); renderCtrl(); renderCoach(); scheduleAuto(); }
  },cacheOnly);
  netProgress();
}
function masterOn(){ return SET.coach==='master'&&netReady()&&!G.exam&&!(G.open&&G.land!==0)&&!(G.wild>=0); }   /* 大師沒學過「看得到地主的牌」，明牌局當農民時用模擬 */
function netFor(who,S){ return netPlay(G.land,who,S.h[who],G.hist,isFree(G)?null:G.last); }
/* 小農民腦：高手當農民時用（大師還沒下載好也用它頂著）；明牌、癩子沒學過，照舊用模擬 */
function farmOn(w){ return G.lv[w]>=3&&w!==G.land&&!G.open&&!(G.wild>=0)&&!!farmLoad(); }
function botPlay(){
  var w=G.turn, S=simS(G), mv;
  if(G.open&&w!==G.land&&G.lv[w]>=2) mv=mcChoose(S,w,null,90,G.seed+G.hist.length*131+w,null,null,1);      /* 看得到地主的牌 */
  else if(G.lv[w]===4&&netReady()&&!(G.wild>=0)){ var o=netFor(w,S); mv=o.moves[o.best]; }
  else if(farmOn(w)) mv=farmPick(S,w,farmBy(G.hist));                                        /* 高手農民：大師教出來的小網路 */
  else if(G.lv[w]>=3){ var lvm=[3,G.lv[1],G.lv[2]]; mv=mcChoose(S,w,w===G.land?null:G.botLeft,90,G.seed+G.hist.length*131+w,G.hist,lvm,0,bidClue(G,w)); }
  else mv=policy(S,w,G.lv[w]);
  if(!mv.t&&isFree(G)){ var lo=lowestRank(S.h[w]); mv=mk(T_S,lo,1,[lo]); }
  var pr=gPlay(G,w,idsForMove(G,w,mv),mv); fxPlay(w,pr.mv||mv);
  advance();
}

/* ---------- 教練 ---------- */
function stopCoach(){ clearTimeout(UI.ctimer); }
function startBidCoach(){
  var hand=cntOf(ranksOf(G.cards[0]));
  UI.coach={kind:'bid',hand:hand,ev:new BidEvaluator(hand,0,260,G.seed+3,bidLimits(G.bid.log,G.mode,0,G.lv),G.mode==='score'?G.bid.who:G.bid.cand),done:false,t0:Date.now(),f:bidFeatures(hand)};
  UI.coach.ev.lz=G.lz;
  UI.ctimer=setTimeout(coachTick,30);
}
/* 對手實際的強度（大師還沒下載好時由高手頂著） */
function oppLv(){ var l=Math.max(G.lv[1],G.lv[2]); return l===4&&!netReady()?3:l; }
function humanTurn(){
  var S=simS(G), free=isFree(G);
  UI.cant=!free&&!followsOf(S,S.h[0],G.last).length;
  if(masterOn()&&!UI.cant){
    var o=netFor(0,S), M={kind:'play',S:S,cands:o.moves,ev:o.moves.length>1?new NetEval(o,G.land===0):null,done:true,pick:o.best,t0:Date.now(),sit:situation(S,0,G.land===0?null:G.botLeft)};
    if(M.ev&&G.hist.length){                       /* 讀牌照舊在背景算，算好才補上 */
      M.rd=new Evaluator(knownOf(S,0,G.land===0?null:G.botLeft,G.hist,G.lv,0,bidClue(G,0)),baseOf(S),[PASS],320,G.seed+G.hist.length*977+11);
      if(M.rd.reading) UI.ctimer=setTimeout(readTick,60);
    }
    UI.coach=M; return;
  }
  var cands=candMoves(S,0), C={kind:'play',S:S,cands:cands,ev:null,done:true,pick:0,t0:Date.now(),sit:situation(S,0,G.land===0?null:G.botLeft)};
  if(cands.length>1){
    C.ev=new Evaluator(knownOf(S,0,G.land===0?null:G.botLeft,G.hist,G.lv,G.open,bidClue(G,0)),baseOf(S),cands,320,G.seed+G.hist.length*977+11);
    if(!G.open&&!(G.wild>=0)) C.ev.cal=(G.land===0?'L':'F')+oppLv();
    C.done=false;
    UI.ctimer=setTimeout(coachTick,30);
  }
  UI.coach=C;
}
var SLICE=28;      /* 一次算幾毫秒就讓畫面喘口氣：太短大半時間花在切換（Safari 尤其明顯），太長按鈕會鈍 */
function readTick(){
  var C=UI.coach; if(!C||!C.rd) return;
  if(C.rd.prep(Date.now(),SLICE)){ C.ev.read=C.rd.read; C.rd=null; renderCoach(); return; }
  UI.ctimer=setTimeout(readTick,0);
}
function coachTick(){
  var C=UI.coach; if(!C||C.done) return;
  var fin=C.ev.step(SLICE);
  if(fin||Date.now()-C.t0>3500){ coachDone(); return; }
  var p=$('cprog'); if(p&&(C.tk=(C.tk||0)+1)%4===0) p.textContent=(C.kind==='play'&&C.ev.reading&&!C.ev.sel)?'讀牌中… '+C.ev.pool.length+'／'+C.ev.R:'模擬中… '+C.ev.k+'／'+C.ev.maxK;
  UI.ctimer=setTimeout(coachTick,0);
}
function coachDone(){
  var C=UI.coach; C.done=true;
  if(C.kind==='play') C.pick=pickFromEval(C.ev,0.015);
  renderCoach(); renderCtrl();
  scheduleAuto();
}
function bidPlan(C){
  var k=Math.max(1,C.ev.k), pL=C.ev.wL/k, pF=G.lz?C.ev.wF/k:farmBidCal(C.ev.wF/k,oppLv()), B=G.bid, v, label, why;
  var last=B.log.length===2&&(G.mode==='score'?B.hi===0:B.stage==='call');      /* 前兩家都不叫 */
  var adv=bidAdvice(pL,pF,G.mode==='score'?B.hi:1,last), evL;
  if(G.mode==='score'){ v=adv.bid>B.hi?adv.bid:0; label=v?'叫 '+v+' 分':'不叫'; evL=adv.evL(3); }
  else {
    evL=adv.evL(B.stage==='rob'?2:1); v=pL>=0.5&&evL>adv.evF?1:0;
    label=B.stage==='call'?(v?'叫地主':'不叫'):(v?'搶地主':'不搶');
  }
  if(v) why='當地主勝率過半，期望也比不叫高'+(G.mode==='score'?'：直接叫滿 3 分，不留機會給別人。':'。');
  else if(pL<0.5) why='當地主勝率不到一半，一個打兩個會吃虧'+(last?'；你也不叫就重新發牌，沒有輸贏。':'。');
  else why='當地主勝率雖然過半，但當農民更划算。';
  return {pL:pL,pF:pF,v:v,label:label,adv:adv,why:why,last:last};
}
function coachPickMove(){ var C=UI.coach; return C.cands[SET.coach==='solid'?0:C.pick]; }
function coachDo(){
  var C=UI.coach; if(!C||!C.done) return;
  if(C.kind==='open'){ humanOpen(C.v); return; }
  if(C.kind==='dbl'){ humanDouble(C.v); return; }
  if(G.turn!==0) return;
  if(C.kind==='bid'){ humanBid(bidPlan(C).v); return; }
  humanPlay(idsForMove(G,0,coachPickMove()),coachPickMove());
}

/* ---------- 你的動作 ---------- */
function humanBid(v){
  if(G.phase!=='bid'||G.turn!==0) return;
  var C=UI.coach;
  if(C&&C.kind==='bid'){
    if(C.ev.k<60) C.ev.step(400);
    var P=bidPlan(C), same=(P.v===v), g=same?'ok':((P.v>0)!==(v>0)&&Math.abs(P.pL-0.5)>0.08?'bad':'warn');
    UI.dec.push({kind:'bid',ids:G.cards[0].slice(),hand:C.hand,pL:P.pL,pF:P.pF,k:C.ev.k,mine:bidLabel(v),pick:P.label,grade:g,f:C.f,hi:G.bid.hi,mode:G.mode,stage:G.bid.stage});
    if(G.exam){ if((LP.ex.b||0)<3&&Math.abs(P.pL-0.5)>=0.08){ LP.ex.b=(LP.ex.b||0)+1; exAdd(g); } } else { ST.bidN++; if(same) ST.bidOk++; }
  }
  if(gBid(G,v)==='redeal') toast('沒有人叫地主，重新發牌');
  advance();
}
function bidLabel(v){
  if(G.mode==='score') return v?'叫 '+v+' 分':'不叫';
  return G.bid.stage==='call'?(v?'叫地主':'不叫'):(v?'搶地主':'不搶');
}
function humanPlay(ids,want){
  if(G.phase!=='play'||G.turn!==0) return;
  var C=UI.coach, n0=G.hist.length;
  var r=gPlay(G,0,ids,want);
  if(!r.ok){ toast(r.err); return; }
  UI.sel={};
  if(C&&C.kind==='play'&&C.ev) recordPlay(C,r.mv,n0);
  fxPlay(0,r.mv);
  advance();
}
/* 給表格用的出法清單；大師會列出全部合法出法，只留前 7 名和你出的那一手 */
function evOpts(ev,cands,keep){
  var a=cands.map(function(c,j){ return {name:mvName(c),r:ev.disp(j),pt:ev.pt?ev.pt[j]/ev.k:null,j:j}; });
  if(ev.net) a=a.sort(function(x,y){ return ev.q[y.j]-ev.q[x.j]; }).filter(function(x,i){ return i<7||x.j===keep; });
  return a;
}
function recordPlay(C,mv,no){
  var S=C.S, ev=C.ev, cands=C.cands, key=mvKey(mv), idx=-1, i;
  for(i=0;i<cands.length;i++) if(mvKey(cands[i])===key) idx=i;
  var D={kind:'play',no:no,hand:S.h[0].slice(),last:S.last,lw:S.lw,free:!S.last||S.lw===0,n:S.n.slice(),land:S.land,
         mine:mvName(mv),sit:C.sit,opts:[],k:0,grade:'ok',forced:!ev};
  if(ev){
    var minK=G.exam?200:80, NE=!!ev.net;
    if(!NE&&ev.k<minK){ ev.maxK=Math.max(ev.maxK,minK); while(ev.k<minK) ev.step(200); }
    var pick=NE?ev.b:pickFromEval(ev,0.015), best=ev.bestIdx(), rMine;
    if(idx>=0) rMine=ev.rate(idx);
    else if(NE) rMine=netRate(netEval(netState(S.land,0,S.h[0],G.hist.slice(0,no)),[mv])[0],S.land===0);
    else {
      var e2=new Evaluator(ev.K,ev.base,[mv],ev.maxK,G.seed+no*977+11); e2.stopAt=ev.k; e2.step(1e9); rMine=e2.rate(0);
    }
    var ref=Math.max(ev.rate(best),ev.rate(pick));
    D.k=ev.k; D.pick=mvName(cands[pick]); D.rPick=ev.disp(pick);
    D.grade=(idx===pick)?'ok':gradeOf(ref-rMine);      /* 評分用原始差距 */
    rMine=D.rMine=idx>=0?ev.disp(idx):NE?rMine:ev.show(rMine);
    D.opts=evOpts(ev,cands,idx); D.net=NE?1:0;
    if(idx<0) D.opts.push({name:mvName(mv),r:rMine,pt:null});
    D.why=reasonFor(S,0,cands[pick]);
    D.read=ev.read;
    /* 事後看牌：用當時實際的牌，照規則式打法往下打 */
    var act=function(m){ var S2=cloneS(S); applyMove(S2,0,m); return sideWin(S2,S2.n[0]===0?0:rollout(S2,null),0); };
    D.actMine=act(mv); D.actPick=act(cands[pick]);
  } else { D.pick=mvName(cands[0]); D.why=reasonFor(S,0,cands[0]); }
  UI.dec.push(D);
  if(G.replay){}
  else if(!G.exam){ ST[D.grade]++; save('dizhu-stats-1',ST); }
  else if(ev){
    var rs=D.opts.map(function(o){ return o.r; });
    if(Math.max.apply(null,rs)-Math.min.apply(null,rs)>=0.10){ D.counted=1; exAdd(D.grade); }
  }
}
/* 殘局精算：打完在背景一手一手往回算（每段約 25 毫秒）；檢討先開，算好再補進去 */
function exactStart(g){
  if(g.exact||(g.exBusy&&g.exBusy===exactStart.run)||g.wild>=0||g.phase!=='over'||!g.result) return;
  var R=new ExactReview(g), run=exactStart.run=(exactStart.run||0)+1; g.exBusy=run;
  setTimeout(function tick(){
    if(G!==g||g.exact||g.exBusy!==run) return;
    var t=performance.now(), fin; while(!(fin=R.step())&&performance.now()-t<25);
    if(!fin){ setTimeout(tick,0); return; }
    g.exact=R.result(); exactFill();
  },30);
}
function exactFill(){
  var el=$('exwait'); if(el) el.outerHTML=exactHTML();
  document.querySelectorAll('#sheet [data-exl]').forEach(function(x){ var D=UI.dec[+x.dataset.exl], h=D&&exactLine(D); if(h) x.innerHTML=h; });
}
function exactOf(g){ if(!g.exact) exactStart(g); return g.exact&&g.exact.val.length>1?g.exact:null; }
function exactHTML(){
  var E=exactOf(G), nm=['你','下家','上家'], isL=G.land===0;
  if(!E) return !G.exact&&!(G.wild>=0)&&G.phase==='over'?'<div id="exwait"><h3>殘局精算</h3><p class="mute">計算中，好了會自動出現…</p></div>':'';
  var side=function(v){ return v===isL?'<b class="goodc">你這一邊必勝</b>':'<b class="badc">對方必勝</b>'; };
  var h='<h3>殘局精算</h3><p>從第 '+(E.from+1)+' 手起，照三家實際的牌可以算到底：那時'+side(E.val[0])+'。';
  if(!E.turns.length) return h+'之後沒有人失手，結果就沒再變過。</p><p class="mute">假設三家都看得到牌、都打到最好。</p>';
  h+='之後勝負換邊 '+E.turns.length+' 次：</p>';
  E.turns.forEach(function(t){
    var mine=t.who===0, mate=!isL&&!mine&&t.who!==G.land;
    h+='<div class="dcard"><div class="hd"><span>第 '+(t.no+1)+' 手・'+nm[t.who]+(t.who===G.land?'（地主）':mate?'（隊友）':'')+'</span></div><div>出了 <b>'+esc(t.mv)+'</b>，之後變成'+side(E.val[t.no+1-E.from])+'。</div>'+
      (t.keep.length?'<div class="mute">守得住的出法：'+t.keep.slice(0,4).map(esc).join('、')+(t.keep.length>4?' 等':'')+'</div>':'')+'</div>';
  });
  return h+'<p class="mute">假設三家都看得到牌、都打到最好。實際打的時候看不到別人的牌，所以這裡的失手不一定是當時判斷錯，也不影響評分。</p>';
}
function exactLine(D){
  var E=exactOf(G); if(!E||D.no<E.from||D.no>=G.hist.length) return '';
  var isL=G.land===0, a=E.val[D.no-E.from]===isL, b=E.val[D.no+1-E.from]===isL;
  return '<p>殘局精算（照實際的牌、三家都打到最好）：'+(!a?'這時對方已經必勝，你出什麼都一樣。':b?'<b class="goodc">你出完仍然必勝</b>。':'<b class="badc">原本必勝，這一手放掉了</b>。')+'</p>';
}
function onOver(){
  exactStart(G);
  if(G.counted) return; G.counted=1;
  var R=G.result, me=0, isL=G.land===me, win=R.landWin===isL;
  if(G.daily&&!G.replay&&LP.day[G.daily]===undefined){
    LP.day[G.daily]=R.delta[0]; Object.keys(LP.day).sort().slice(0,-60).forEach(function(k){ delete LP.day[k]; }); save('dizhu-learn-1',LP);
  }
  if(!G.exam&&!G.replay){
  ST.hands++; if(win){ ST.win++; ST.streak++; ST.best=Math.max(ST.best,ST.streak); } else ST.streak=0;
  if(isL){ ST.landN++; if(win) ST.landW++; } else { ST.farmN++; if(win) ST.farmW++; }
  ST.score+=R.delta[0]; ST.bombs+=R.bombs; if(R.spring) ST.spring++;
  save('dizhu-stats-1',ST);
  }
  setTimeout(function(){ sfx(win?'win':'lose'); if(R.spring) banner(R.spring==='spring'?'春天':'反春天'); },700);
}

/* ---------- 畫面 ---------- */
function trickStart(){ for(var i=G.hist.length-1;i>=0;i--) if(G.hist[i].free) return i; return 0; }
function pileHTML(i){
  var k,e;
  if(G.phase==='bid'){
    for(k=G.bid.log.length-1;k>=0;k--) if(G.bid.log[k].who===i){
      e=G.bid.log[k];
      var t=G.mode==='score'?(e.v?e.v+' 分':'不叫'):(e.stage==='call'?(e.v?'叫地主':'不叫'):(e.v?'搶地主':'不搶'));
      return '<span class="say">'+t+'</span>';
    }
    return '';
  }
  if(G.phase==='double') return G.dblDone[i]?'<span class="say">'+(G.dbl[i]?'加倍':'不加倍')+'</span>':'';
  if(G.phase==='play'&&G.turn===i) return '';
  var ts=trickStart();
  for(k=G.hist.length-1;k>=ts;k--) if(G.hist[k].who===i){
    e=G.hist[k];
    if(!e.mv.t) return '<span class="say">不出</span>';
    return '<span class="row sm'+(UI.anim===G.hist.length&&k===G.hist.length-1?' fly f'+i:'')+'">'+sortIds(e.ids.slice()).reverse().map(function(id){ return cardHTML(id,'sm'+(G.wild>=0&&cardRank(id)===G.wild?' wild':'')); }).join('')+'</span>';
  }
  return '';
}
function seatHTML(i){
  var land=G.land, turn=G.phase!=='over'&&G.turn===i&&(G.phase!=='double');
  var role=land<0?'':'<span class="role'+(i===land?' land':'')+'">'+(i===land?'地主':'農民')+'</span>';
  var h='<div class="seat'+(turn?' turn':'')+(G.phase==='play'&&G.cards[i].length<=2?' low':'')+'"><div class="who">'+role+'<span>'+(i===1?'下家':'上家')+'<i class="lvl">・'+LVS[G.wild>=0?Math.min(3,G.lv[i]):G.lv[i]]+'</i></span><span class="cnt"><b class="num">'+G.cards[i].length+'</b> 張</span></div>';
  h+='<div class="pile">'+pileHTML(i)+'</div>';
  var shown=G.open&&i===G.land;
  if(((SET.peek&&!G.exam)||shown||G.phase==='over')&&G.cards[i].length) h+='<div class="peek">'+(G.phase==='over'?'剩下：':shown?'<b class="warnc">明牌：</b>':'偷看：')+ranksOf(G.cards[i]).map(function(r){ return RN[r]; }).join(' ')+'</div>';
  return h+'</div>';
}
function statusText(){
  if(G.phase==='bid') return G.turn===0?'輪到你'+(G.mode==='score'?'叫分':(G.bid.stage==='call'?'叫地主':'搶地主')):(G.turn===1?'下家':'上家')+'考慮中…';
  if(G.phase==='open') return G.land===0?'要不要明牌？':'地主考慮要不要明牌…';
  if(G.phase==='double') return '要不要加倍？';
  if(G.phase==='over') return '這一局結束';
  if(G.replay===2) return '教練代打同一副牌中…';
  if(G.turn!==0) return (G.turn===1?'下家':'上家')+'出牌中…';
  if(isFree(G)) return '輪到你領出，可以出任何牌型';
  return '要壓過'+(G.lw===1?'下家':'上家')+'的 '+mvName(G.last)+(UI.cant?'：你沒有牌壓得過':'');
}
function renderTable(){
  var h=seatHTML(2)+seatHTML(1), land=G.land;
  h+='<div id="mid"><span class="mute" style="font-size:12px">底牌</span><span class="row sm">'+G.bottom.map(function(id){ return land<0?'<span class="cd sm back"></span>':cardHTML(id,'sm'); }).join('')+'</span>';
  h+='<span class="chips">';
  if(land>=0){
    h+='<span class="chip">'+(G.mode==='score'?'叫 <b>'+G.bid.hi+'</b> 分':'搶 <b>×'+Math.pow(2,G.bid.robs)+'</b>')+'</span>';
    if(G.bombs) h+='<span class="chip">炸彈 <b>×'+Math.pow(2,G.bombs)+'</b></span>';
    if(G.dbl[0]||G.dbl[1]||G.dbl[2]) h+='<span class="chip">加倍：'+[0,1,2].filter(function(i){ return G.dbl[i]; }).map(function(i){ return ['你','下家','上家'][i]; }).join('、')+'</span>';
    if(G.wild>=0) h+='<span class="chip">癩子 <b>'+RN[G.wild]+'</b></span>';
    if(G.open) h+='<span class="chip">明牌 <b>×2</b></span>';
    if(G.daily) h+='<span class="chip"><b>每日一局</b></span>';
    if(G.replay) h+='<span class="chip"><b>重打</b></span>';
  } else h+='<span class="chip">'+(G.mode==='score'?'叫分制':'搶地主制')+(G.ns?'・不洗牌':'')+(G.lz?'・癩子':'')+'</span>';
  h+='</span><span id="status">'+statusText()+'</span></div>';
  h+='<div id="mypile">'+(land>=0?'<span class="role'+(land===0?' land':'')+'">你是'+(land===0?'地主':'農民')+'</span>':'')+pileHTML(0)+'</div>';
  $('table').innerHTML=h; UI.anim=-1;
}
function renderCounter(){
  var el=$('counter');
  if(!SET.counter){ el.innerHTML=''; el.style.display='none'; return; }
  el.style.display='';
  var mine=cntOf(ranksOf(G.cards[0])), h='', i, u;
  for(i=14;i>=0;i--){
    u=(i>=13?1:4)-mine[i]-G.pl[i];
    h+='<div class="'+(u===0?'z':'')+(u===4?' f':'')+'" title="別人手上還有幾張">'+(i===14?'大':i===13?'小':RN[i])+'<b class="num">'+u+'</b></div>';
  }
  el.innerHTML=h+'<p>別人手上還有幾張（紅字＝四張都在外面，可能有炸彈）</p>';
}
function renderHand(){
  var ids=G.cards[0], n=ids.length, isW=function(id){ return G.wild>=0&&cardRank(id)===G.wild; }, el=$('hand'), W=Math.min(el.clientWidth||340,736), cw=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cw'))||46;
  if(!n){ el.innerHTML=''; return; }
  if(G.wild>=0) ids=ids.filter(isW).concat(ids.filter(function(x){ return !isW(x); }));      /* 癩子排最前 */
  var rows=[ids], step=(W-cw)/Math.max(1,n-1);
  if(step<25&&n>8){ var half=Math.ceil(n/2); rows=[ids.slice(0,half),ids.slice(half)]; }
  var bot=(G.land===0&&G.botLeft)?G.bottom:[];
  el.innerHTML=rows.map(function(r){
    var st=Math.min(40,(W-cw)/Math.max(1,r.length-1));
    return '<div class="row" style="--ov:'+(st-cw).toFixed(1)+'px">'+r.map(function(id){
      return cardHTML(id,(UI.sel[id]?'sel':'')+(isW(id)?' wild':bot.indexOf(id)>=0?' bot':''),'button').replace(' data-id',' aria-pressed="'+(UI.sel[id]?'true':'false')+'" data-id');
    }).join('')+'</div>';
  }).join('');
}
function selIds(){ return G.cards[0].filter(function(id){ return UI.sel[id]; }); }
function selState(){
  var ids=selIds();
  if(!ids.length) return {ids:ids,ok:false,msg:''};
  var rs=ranksOf(ids), ints, free=isFree(G), i;
  if(G.wild>=0){
    ints=classifyW(rs,G.wild); if(!ints.length) return {ids:ids,ok:false,msg:'這幾張不是合法牌型'};
    if(!free) ints=ints.filter(function(x){ return canBeat(x,G.last); });
    return ints.length?{ids:ids,ok:true,mv:ints[0],opts:ints}:{ids:ids,ok:false,msg:'這樣壓不過 '+mvName(G.last)};
  }
  ints=classify(rs);
  if(!ints.length) return {ids:ids,ok:false,msg:'這幾張不是合法牌型'};
  if(free) return {ids:ids,ok:true,mv:ints[0]};
  for(i=0;i<ints.length;i++) if(canBeat(ints[i],G.last)) return {ids:ids,ok:true,mv:ints[i]};
  return {ids:ids,ok:false,msg:whyNot(rs,G.last)};
}
function renderCtrl(){
  var el=$('ctrl'), h='', C=UI.coach, me=G.turn===0;
  if(G.phase==='over'){
    var R=G.result, isL=G.land===0, win=R.landWin===isL, d=R.delta[0];
    var parts=(G.mode==='score'?'叫 '+G.bid.hi+' 分':'搶地主 ×'+Math.pow(2,G.bid.robs))+(G.open?' × 明牌 2':'')+(R.bombs?' × 炸彈 '+Math.pow(2,R.bombs):'')+(R.spring?' × '+(R.spring==='spring'?'春天':'反春天')+' 2':'');
    var cnt={ok:0,warn:0,bad:0}; UI.dec.forEach(function(x){ cnt[x.grade]++; });
    h+='<div id="result"><div class="big '+(win?'goodc':'badc')+'">'+(win?'你贏了':'你輸了')+' <span class="num">'+(win?'+':'')+Math.abs(d)+'</span> 分</div>'+
       '<div class="mute">'+parts+' ＝ 每位農民 '+R.stake+' 分'+(G.dbl[0]||G.dbl[1]||G.dbl[2]?'；有加倍的人，他那一份再 ×2（地主加倍則兩份都 ×2）':'')+'。'+(isL?'你是地主，一個人對兩位農民，所以是兩份。':'你是農民，只算你這一份。')+'</div>'+
       '<div>教練評你這一局：<span class="pill ok">✓ '+cnt.ok+'</span> <span class="pill warn">△ '+cnt.warn+'</span> <span class="pill bad">✗ '+cnt.bad+'</span></div></div>';
    if(G.exam&&LP.ex){
      var X=LP.ex, fin=X.n>=EX_NEED, sc=X.n?X.s/X.n:0;
      h+='<div id="result"><div class="big '+(fin?(sc>=EX_PASS?'goodc':'badc'):'')+'">'+(fin?(sc>=EX_PASS?'考核過關':'考核沒過'):'考核進行中')+' <span class="num">'+pct(sc)+'</span></div><div class="mute">已評 '+X.n+'／'+EX_NEED+' 個決定：✓ '+X.ok+'、△ '+X.warn+'（算半分）、✗ '+X.bad+'。平均 '+pct(EX_PASS)+' 過關，跟牌局輸贏無關。</div></div>';
      h+='<button class="btn" id="bReview">逐步檢討</button>'+(fin?'<button class="btn" id="bExAgain">再考一次</button><button class="btn pri" id="bNext">回一般牌局</button>':'<button class="btn pri" id="bExNext">下一局</button>');
    } else if(G.replay){
      var OG=(UI.orig&&UI.orig.G)||load('dizhu-orig-1',{G:null,dec:[]}).G, od=OG&&OG.result?OG.result.delta[0]:null;
      if(od!==null) h+='<div id="result"><b>'+(G.replay===2?'教練打':'重打')+'同一副牌：</b>原局 '+(od>0?'贏 ':'輸 ')+Math.abs(od)+' 分 → 這次 '+(win?'贏 ':'輸 ')+Math.abs(d)+' 分。<div class="mute">重打不計入統計。對手看到不同的出牌，也會跟著改變打法。</div></div>';
      h+='<button class="btn" id="bOrig">回原局檢討</button><button class="btn" id="bAgain">再重打一次</button><button class="btn pri" id="bNext">再來一局</button>';
    } else h+=(G.daily?'<button class="btn" id="bDayShare">複製今天的成績</button>':'')+'<button class="btn" id="bReview">逐步檢討</button><button class="btn pri" id="bNext">再來一局</button>';
  } else if(G.phase==='bid'&&me){
    var rec=C&&C.done&&!G.exam&&SET.coach!=='off'?bidPlan(C).v:-1;
    if(G.mode==='score'){
      h+='<button class="btn'+(rec===0?' rec':'')+'" data-bid="0">不叫</button>';
      for(var b=1;b<=3;b++) h+='<button class="btn'+(rec===b?' rec':'')+'" data-bid="'+b+'"'+(b<=G.bid.hi?' disabled':'')+'>'+b+' 分</button>';
    } else {
      var call=G.bid.stage==='call';
      h+='<button class="btn'+(rec===0?' rec':'')+'" data-bid="0">'+(call?'不叫':'不搶')+'</button><button class="btn pri'+(rec===1?' rec':'')+'" data-bid="1">'+(call?'叫地主':'搶地主 ×2')+'</button>';
    }
  } else if(G.phase==='open'&&G.land===0){
    h+='<button class="btn" data-open="0">不明牌</button><button class="btn red" data-open="1">明牌 ×2</button>';
  } else if(G.phase==='double'){
    h+='<button class="btn" data-dbl="0">不加倍</button><button class="btn red" data-dbl="1">加倍 ×2</button>';
  } else if(G.phase==='play'&&me){
    var s=selState(), free=isFree(G);
    h+='<button class="btn" id="bPass"'+(free?' disabled':'')+'>不出</button><button class="btn" id="bHint"'+(UI.cant||G.exam?' disabled':'')+'>提示</button>'+
       (s.opts&&s.opts.length>1?'':'<button class="btn pri" id="bPlay"'+(s.ok?'':' disabled')+'>'+(s.ok?'出 '+esc(mvName(s.mv)):'出牌')+'</button>');
    if(s.opts&&s.opts.length>1) h+='<div class="mute" style="flex:1 1 100%;font-size:13px">癩子有 '+s.opts.length+' 種當法，選一種：</div>'+s.opts.slice(0,8).map(function(o,k){ return '<button class="btn pri" style="flex:1 1 45%" data-as="'+k+'">'+esc(mvName(o))+'</button>'; }).join('');
    if(s.msg) h+='<div class="warnc" style="flex:1 1 100%;font-size:13px">'+s.msg+'</div>';
    else if(UI.cant) h+='<div class="mute" style="flex:1 1 100%;font-size:13px">沒有牌壓得過'+(SET.autopass?'，自動不出':'')+'。</div>';
  } else h+='<div id="wait">'+statusText()+'</div>';
  el.innerHTML=h;
}
function det(key,title,body,defOpen){
  var o=(key in UI.open)?UI.open[key]:!!defOpen;
  return '<details data-k="'+key+'"'+(o?' open':'')+'><summary>'+title+'</summary><div>'+body+'</div></details>';
}
function optsTable(opts,mineName,pickName){
  var rows=opts.slice().sort(function(a,b){ return b.r-a.r; }), PT=opts.some(function(o){ return typeof o.pt==='number'; }), h='<div class="tw"><table><tr><th>出法</th><th>勝率</th>'+(PT?'<th class="n">平均倍數</th>':'')+'</tr>';
  rows.forEach(function(o){
    h+='<tr class="'+(o.name===pickName?'best':'')+(o.name===mineName?' mine':'')+'"><td>'+(o.name===pickName?'★ ':'')+esc(o.name)+(o.name===mineName?'（你）':'')+'</td>'+
       '<td><span class="bar" style="width:'+Math.round(o.r*60)+'px"></span><span class="num">'+pct(o.r)+'</span></td>'+(PT?'<td class="n">'+(typeof o.pt==='number'?(o.pt>0?'+':'')+o.pt.toFixed(2):'–')+'</td>':'')+'</tr>';
  });
  return h+'</table></div>';
}
function deepHTML(S,k){
  if(S.wild>=0) return '<p>把還沒出現的牌隨機分給另外兩家'+(G.open&&S.land!==0?'（地主攤了牌，所以是確定的）':'')+'，每個出法各打 '+k+' 局。模擬時每家先把癩子換成最省手數的牌，之後照規則式打法出完。</p><p class="mute">限制：實戰中癩子可以臨時改當別的牌，模擬沒有這個彈性，也沒有讀牌，所以比一般玩法粗略。</p>';
  if(G.open&&S.land!==0) return '<p>地主攤了牌，剩下的就是隊友的牌，所以三家的牌都確定了。每個出法打 '+k+' 局，之後大家照規則式打法出牌，但每一手有 10% 會換成別的出法，看哪個出法最穩。你這一邊贏的比例就是勝率。</p>';
  var cal=COACH_CAL[(S.land===0?'L':'F')+oppLv()], strong=cal?'<p>模擬裡的對手比這一局的對手弱，直接用會太樂觀。所以顯示的勝率再用<b>實際打完的幾百局</b>校正過：教練說 60%，打到底大約就贏六成（前提是後面也照教練打）。各出法之間的差距沒有動。</p>':'';
  var nU=S.n[1]+S.n[2], se=Math.round(100*0.5/Math.sqrt(Math.max(1,k)));
  return '<p>把還沒出現的 '+nU+' 張牌，照兩家的張數（'+S.n[1]+' 張、'+S.n[2]+' 張）隨機分下去'+(S.land!==0?'；地主還沒出的底牌固定放在地主手上':'')+'。一種分法叫一個世界。跟叫牌紀錄對不上的分法先排除；有出牌紀錄之後還會讀牌，跟對手之前的打法對不上的少用。</p>'+
    '<p>每個候選出法都在同一批 '+k+' 個世界裡把整局打完，之後每個人（包括你）都照規則式打法出牌。你這一邊贏的比例就是<b>勝率</b>，誤差大約 ±'+se+'%。</p>'+strong+
    '<p><b>平均倍數</b>：贏記正、輸記負，乘上那一局的炸彈和春天倍數，再取平均。勝率接近時看這個。</p>'+
    '<p>★ 是教練的建議：比規則式打法的首選勝率高出 1.5% 以上才換，不然維持原判斷，避免被誤差帶著走。</p>'+
    '<p class="mute">限制：模擬裡的對手看不到你的牌，也不會做很深的配合；數字是估計，不是保證。</p>';
}
function netDeep(){
  return '<p>大師是公開的鬥地主 AI「DouZero」：它自己跟自己打了非常多局，學會看手牌、已出的牌、張數和最近 15 手，替每一種合法出法打分數。它跟你一樣看不到別人的牌。</p>'+
    '<p>原始分數對農民太樂觀，所以顯示的勝率用大師互打的實際輸贏校正過，前提是<b>之後每個人都打得像大師</b>。對手比較弱時，實際會更好打。</p>'+
    '<p class="mute">它只給分數，不會說理由；「為什麼這樣出」是另外照牌面規則寫的說明，不一定是它的想法。它不會叫地主，叫牌和加倍用的是原本的模擬。</p>';
}
function readHTML(R,land){
  if(!R||!R.rows.length) return '';
  var nm=function(i){ return (i===1?'下家':'上家')+(i===land?'（地主）':''); };
  var h='<div class="tw"><table><tr><th>牌</th><th class="n">'+nm(R.a)+'</th><th class="n">'+nm(R.b)+'</th><th class="n">不讀牌時</th></tr>';
  R.rows.forEach(function(x){
    var hot=function(p,q){ return Math.abs(p-q)>=0.15?' style="color:var(--gold)"':''; };
    h+='<tr><td>'+RN[x.r]+'</td><td class="n"'+hot(x.a,x.pa)+'>'+pct(x.a)+'</td><td class="n"'+hot(x.b,x.pb)+'>'+pct(x.b)+'</td><td class="n mute">'+pct(x.pa)+'／'+pct(x.pb)+'</td></tr>';
  });
  h+='<tr><td>有炸彈或王炸</td><td class="n">'+pct(R.bombA)+'</td><td class="n">'+pct(R.bombB)+'</td><td></td></tr></table></div>';
  h+='<p class="mute" style="font-size:12px">數字是「他手上至少有一張」的機率。做法：先隨機抽 '+R.raw+' 種分法，每一種都拿去重演對手最近的決定——照他的等級該怎麼打、實際怎麼打——演出來不一樣的分法份量打折，再照份量挑出要模擬的那一批。金色＝跟不讀牌時差 15% 以上。有效樣本約 '+Math.round(R.ess)+' 個；太少時數字會跳。</p>';
  return h;
}
function renderCoach(){
  var el=$('coach'), more=$('cmore'), C=UI.coach, h=''; more.innerHTML='';
  if(G.exam&&LP.ex&&G.phase!=='over'){
    el.innerHTML='<div id="cline"><div class="t">實戰考核：<b>'+G.exn0+'／'+EX_NEED+'</b><span class="p">教練、提示、偷看都關閉；這一局打完才看得到評分。先想：我剩幾手？誰快出完？哪一手沒人壓得住？</span></div><button class="btn sm" id="bExQuit">離開考核</button></div>';
    return;
  }
  if(!C||SET.coach==='off'||G.phase==='over'||(G.turn!==0&&G.phase!=='double')){ el.innerHTML=''; return; }
  var tag=SET.coach==='solid'?'穩健教練':C.ev&&C.ev.net?'大師教練':'冠軍教練';
  if(C.kind==='open'){
    el.innerHTML='<div id="cline"><div class="t">'+tag+'：<b>'+(C.v?'明牌':'不明牌')+'</b><span class="p">不攤牌的勝率約 '+pct(C.p)+'（模擬 '+C.k+' 局）。攤牌後這一局 ×2，但兩位農民看得到你的牌，會打得準很多；勝率 85% 以上才建議。</span></div><button class="btn sm pri" id="bCoach">照教練</button></div>';
    return;
  }
  if(C.kind==='dbl'){
    el.innerHTML='<div id="cline"><div class="t">'+tag+'：<b>'+(C.v?'加倍':'不加倍')+'</b><span class="p">'+(G.land===0?'你當地主':'你當農民')+'，這手牌的勝率約 '+pct(C.p)+'（模擬 '+C.k+' 局）。加倍讓'+(G.land===0?'你跟兩位農民的輸贏都':'你這一份的輸贏')+' ×2，'+(C.v?'贏面過半就划算。':'贏面不到一半（或差不多）就別加。')+'</span></div><button class="btn sm pri" id="bCoach">照教練</button></div>';
    return;
  }
  if(C.kind==='bid'){
    var P=bidPlan(C), f=C.f;
    h+='<div id="cline"><div class="t">'+tag+'：<b>'+(C.done?P.label:'計算中')+'</b><span class="p" id="cprog">'+
       (C.done?'當地主勝率 '+pct(P.pL)+'、當農民勝率 '+pct(P.pF)+'（模擬 '+C.ev.k+' 局）':'模擬中…')+'</span></div>'+
       '<button class="btn sm pri" id="bCoach"'+(C.done?'':' disabled')+'>照教練</button></div>';
    if(C.done){
      var why='<ul class="why"><li>你的牌：大王 '+f.dw+'、小王 '+f.xw+'、2 有 '+f.two+' 張、A 有 '+f.ace+' 張、炸彈 '+f.bomb+' 個；最省拆成 '+f.n+' 手。</li>'+
        '<li>當地主（多拿 3 張底牌、先出）：模擬勝率 <b>'+pct(P.pL)+'</b>。每叫 1 分，平均一局 '+((2*P.pL-1)*2>=0?'+':'')+((2*P.pL-1)*2).toFixed(2)+' 分。</li>'+
        '<li>不當地主（'+(C.ev.other>=0?'已經叫的那一家當':'假設牌比較好的那個對手當')+'）：你當農民的勝率 <b>'+pct(P.pF)+'</b>。</li>'+
        '<li>'+P.why+'</li></ul>';
      h+=det('bwhy','為什麼',glossify(why),false);
      h+=det('bdeep','勝率怎麼算的','<p>你的 17 張固定，其餘 37 張隨機分成兩家各 17 張和 3 張底牌；前面的人叫過或不叫也算線索，跟他牌力對不上的分法會重抽。然後三家都照規則式打法把整局打完，重複 '+C.ev.k+' 次。</p><p class="mute">對手實際打得比模擬好時，地主勝率會再低一些。</p>');
    }
  } else {
    var mv=coachPickMove(), pi=C.cands.indexOf(mv);
    h+='<div id="cline"><div class="t">'+tag+'：<b>'+esc(mvName(mv))+'</b><span class="p" id="cprog">'+
      (C.ev?(C.done?'這樣出，你這一邊的勝率約 '+pct(C.ev.disp(pi))+(C.ev.net?'（大師估計）':'（模擬 '+C.ev.k+' 局'+(COACH_CAL[C.ev.cal]?'，已校正':'')+'）'):'模擬中… '+C.ev.k+'／'+C.ev.maxK):(UI.cant?'沒有牌壓得過':'只有這一種出法'))+
      (SET.coach==='solid'&&C.ev&&C.done&&C.pick!==0?'<br>冠軍教練會改出「'+esc(mvName(C.cands[C.pick]))+'」，勝率約 '+pct(C.ev.disp(C.pick))+'；評分以冠軍為準。':'')+'</span></div>'+
      '<button class="btn sm pri" id="bCoach"'+(C.done?'':' disabled')+'>照教練出</button></div>';
    var why2='<ul class="why">'+reasonFor(C.S,0,mv).concat(C.sit).map(function(x){ return '<li>'+x+'</li>'; }).join('')+'</ul>';
    h+=det('why','為什麼這樣出、現在的局勢',glossify(why2),false);
    if(C.ev&&C.done){
      var opts=evOpts(C.ev,C.cands,-1);
      h+=det('tbl','每種出法的勝率',optsTable(opts,null,mvName(C.cands[C.pick])),false);
      if(C.ev.read&&C.ev.read.rows.length) h+=det('read','讀牌：對手手上有什麼',readHTML(C.ev.read,G.land),false);
      h+=det('deep','勝率怎麼算的',C.ev.net?netDeep():glossify(deepHTML(C.S,C.ev.k)),false);
    }
  }
  el.innerHTML=h;
  /* 說明放在常用開關下面，開關才不會被擠出畫面 */
  Array.prototype.slice.call(el.querySelectorAll('details')).forEach(function(d){ more.appendChild(d); });
}
function renderTogs(){
  if(G.exam){ $('togs').innerHTML='<button class="chip" data-tog="snd">聲音：<b>'+SNDS[SET.snd]+'</b></button><button class="chip" data-tog="speed">速度：<b>'+SPEEDS[SET.speed-1]+'</b></button>'; return; }
  $('togs').innerHTML='<button class="chip" data-tog="snd">聲音：<b>'+SNDS[SET.snd]+'</b></button><button class="chip" data-tog="speed">速度：<b>'+SPEEDS[SET.speed-1]+'</b></button><button class="chip" data-tog="coach">教練：<b>'+COACH[SET.coach]+'</b></button>'+
    '<button class="chip" data-tog="peek">偷看：<b>'+(SET.peek?'開':'關')+'</b></button><button class="chip" data-tog="auto">託管：<b>'+(SET.auto?'開':'關')+'</b></button>'+(wantNet()&&!netReady()?'<span class="mute netp" style="font-size:12px;flex:1 1 100%">'+netText()+'</span>':'');
}
function logHTML(){
  if(!G.hist.length) return '<p class="mute">還沒有人出牌。</p>';
  var h='', n=0, names=['你','下家','上家'];
  G.hist.forEach(function(e){
    if(e.free){ n++; h+=(h?'<br>':'')+'<span class="num">第 '+n+' 輪</span>　'; }
    else h+='　→　';
    h+=names[e.who]+(e.who===G.land?'（地）':'')+' <b>'+esc(mvName(e.mv))+'</b>';
  });
  return '<div id="log">'+h+'</div>';
}
function renderBelow(){ $('below').innerHTML=det('log','出牌紀錄',logHTML(),false); }
function render(){ renderTable(); renderCounter(); renderHand(); renderCtrl(); renderCoach(); renderTogs(); renderBelow(); }

/* ---------- 逐步檢討 ---------- */
function handAt(no){
  /* 第 no 手之前，三家的手牌（由發牌與出牌紀錄重建） */
  var hs=[G.deal0[0].slice(),G.deal0[1].slice(),G.deal0[2].slice()], i;
  hs[G.land]=hs[G.land].concat(G.bottom);
  for(i=0;i<no;i++){ var e=G.hist[i]; hs[e.who]=hs[e.who].filter(function(x){ return e.ids.indexOf(x)<0; }); }
  return hs.map(function(h){ return sortIds(h); });
}
function rowIds(ids){ return '<span class="row sm" style="display:inline-flex;vertical-align:middle">'+ids.map(function(id){ return cardHTML(id,'sm'); }).join('')+'</span>'; }
/* 讓勝率掉最多的三手（掉超過 3% 才算） */
function lossOf(D){ return D.kind==='play'&&!D.forced?Math.max(0,Math.max.apply(null,D.opts.map(function(o){ return o.r; }))-D.rMine):0; }
function keyMoves(dec){
  return dec.map(function(D,i){ return i; }).filter(function(i){ return dec[i].grade!=='ok'&&lossOf(dec[i])>0.03; }).sort(function(a,b){ return lossOf(dec[b])-lossOf(dec[a]); }).slice(0,3).sort(function(a,b){ return a-b; });
}
/* 勝率曲線：每次你出牌之後，你這一邊的估計勝率；點一下跳到那一手 */
function curveHTML(dec){
  var P=[]; dec.forEach(function(D,i){ if(D.kind==='play'&&!D.forced) P.push([i,D]); });
  if(P.length<2) return '';
  var W=340, H=120, L=30, x=function(k){ return L+k*(W-L-10)/(P.length-1); }, y=function(r){ return 8+(1-r)*(H-26); }, col={ok:'var(--good)',warn:'var(--warn)',bad:'var(--bad)'};
  var h='<h3>你的勝率變化</h3><svg id="curve" viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;display:block" role="img" aria-label="每次出牌後的估計勝率">';
  [0,0.5,1].forEach(function(r){ h+='<line x1="'+L+'" x2="'+(W-6)+'" y1="'+y(r)+'" y2="'+y(r)+'" stroke="var(--line)"/><text x="'+(L-4)+'" y="'+(y(r)+3)+'" font-size="9" fill="var(--mute)" text-anchor="end">'+r*100+'%</text>'; });
  h+='<polyline fill="none" stroke="var(--gold)" stroke-width="2" points="'+P.map(function(p,k){ return x(k).toFixed(1)+','+y(p[1].rMine).toFixed(1); }).join(' ')+'"/>';
  P.forEach(function(p,k){ var D=p[1]; h+='<circle cx="'+x(k).toFixed(1)+'" cy="'+y(D.rMine).toFixed(1)+'" r="'+(D.grade==='ok'?3:5)+'" fill="'+col[D.grade]+'" data-dc="'+p[0]+'"><title>第 '+(D.no+1)+' 手 '+esc(D.mine)+' '+pct(D.rMine)+'</title></circle>'; });
  h+='<text x="'+L+'" y="'+(H-3)+'" font-size="9" fill="var(--mute)">開局</text><text x="'+(W-6)+'" y="'+(H-3)+'" font-size="9" fill="var(--mute)" text-anchor="end">最後一次出牌</text></svg>';
  return h+'<p class="mute" style="font-size:12px">大紅點是失誤，黃點是小失誤。曲線下降不一定是你打錯：別人出了好牌也會掉。</p>';
}
function reviewHTML(){
  var h='<div class="mh"><h2>逐步檢討</h2><button class="btn sm" id="mClose">關閉</button></div>', names=['你','下家','上家'];
  var cnt={ok:0,warn:0,bad:0}; UI.dec.forEach(function(x){ cnt[x.grade]++; });
  h+='<p>你做了 '+UI.dec.length+' 個決定：<span class="pill ok">✓ '+cnt.ok+'</span> <span class="pill warn">△ '+cnt.warn+'</span> <span class="pill bad">✗ '+cnt.bad+'</span>　評分看的是「跟最好的出法差多少勝率」：3% 以內 ✓、10% 以內 △；最好的出法由'+(UI.dec.some(function(D){ return D.net; })?'大師教練':'冠軍教練的模擬')+'決定。</p>';
  if(G.result){
    var isL=G.land===0, win=G.result.landWin===isL;
    if(win&&cnt.bad) h+='<p class="warnc">這局贏了，但有 '+cnt.bad+' 個決定讓勝率掉超過 10%：贏不代表每一步都對。</p>';
    if(!win&&!cnt.bad&&!cnt.warn) h+='<p class="goodc">這局輸了，但每個決定都跟教練一樣好：輸在牌，不是輸在打法。</p>';
  }
  function card(D,i){
    var h='<div class="dcard" id="dc'+i+'"><div class="hd"><span class="pill '+D.grade+'">'+GRADE_ZH[D.grade]+'</span>';
    if(D.kind==='open'){
      h+='<span>要不要明牌</span></div><div class="qcards">'+rowIds(D.ids)+'</div><div>你：<b>'+D.mine+'</b>　教練：<b>'+D.pick+'</b></div><div class="mute">不攤牌的勝率約 '+pct(D.p)+'（模擬 '+D.k+' 局），85% 以上才建議明牌。</div>';
    } else if(D.kind==='dbl'){
      h+='<span>要不要加倍</span></div><div class="qcards">'+rowIds(D.ids)+'</div><div>你：<b>'+D.mine+'</b>　教練：<b>'+D.pick+'</b></div><div class="mute">當時的勝率約 '+pct(D.p)+'（模擬 '+D.k+' 局），過半才值得加倍。</div>';
    } else if(D.kind==='bid'){
      h+='<span>叫地主</span></div><div class="qcards">'+(D.ids?rowIds(D.ids):rowH(listOf(D.hand),true))+'</div>'+
        '<div>你：<b>'+D.mine+'</b>　教練：<b>'+D.pick+'</b></div><div class="mute">當地主勝率 '+pct(D.pL)+'、當農民勝率 '+pct(D.pF)+'（模擬 '+D.k+' 局）。大王 '+D.f.dw+'、小王 '+D.f.xw+'、2 有 '+D.f.two+' 張、炸彈 '+D.f.bomb+' 個，拆成 '+D.f.n+' 手。</div>';
    } else {
      var hs=handAt(D.no);
      h+='<span>第 '+(D.no+1)+' 手・'+(D.free?'你領出':'要壓'+names[D.lw]+'的 '+esc(mvName(D.last)))+'</span><span>下家 '+D.n[1]+' 張、上家 '+D.n[2]+' 張</span></div>'+
        '<div class="qcards">'+rowIds(hs[0])+'</div>';
      if(D.forced) h+='<div>你：<b>'+esc(D.mine)+'</b>（只有這一種出法）</div>';
      else {
        h+='<div>你：<b>'+esc(D.mine)+'</b> <span class="num">'+pct(D.rMine)+'</span>　教練：<b>'+esc(D.pick)+'</b> <span class="num">'+pct(D.rPick)+'</span></div>';
        h+=det('r'+i,'為什麼、每種出法的勝率、當時別人的牌',
          glossify('<ul class="why">'+(D.why||[]).concat(D.sit||[]).map(function(x){ return '<li>'+x+'</li>'; }).join('')+'</ul>')+optsTable(D.opts,D.mine,D.pick)+
          (D.read&&D.read.rows.length?'<p class="mute">當時的讀牌：</p>'+readHTML(D.read,D.land):'')+
          '<div data-exl="'+i+'">'+(exactLine(D)||D.actMine===undefined?exactLine(D):'<p>事後看牌：用當時實際的牌往下打（之後大家都照規則式打法）——你的出法 <b class="'+(D.actMine?'goodc':'badc')+'">'+(D.actMine?'贏':'輸')+'</b>'+(D.mine!==D.pick?'、教練的出法 <b class="'+(D.actPick?'goodc':'badc')+'">'+(D.actPick?'贏':'輸')+'</b>':'')+'。這只是那一種牌的結果；評分看的是所有可能分法的平均。</p>')+'</div>'+
          '<p class="mute">當時實際的牌（打的時候看不到）：</p><div class="qcards">下家 '+rowIds(hs[1])+'</div><div class="qcards">上家 '+rowIds(hs[2])+'</div>',false);
      }
    }
    if(D.kind==='play') h+='<button class="btn sm" data-re="'+D.no+'" style="margin-top:6px">從這一手重打</button>';
    return h+'</div>';
  }
  h+=curveHTML(UI.dec);
  var key=keyMoves(UI.dec);
  if(key.length){
    h+='<h3>最關鍵的 '+key.length+' 手</h3><p class="mute">讓勝率掉最多的決定，先看這幾手就好。</p>';
    key.forEach(function(i){ h+=card(UI.dec[i],i); });
  } else if(UI.dec.some(function(D){ return D.kind==='play'&&!D.forced; })) h+='<p class="goodc">這一局沒有讓勝率掉超過 3% 的出牌。</p>';
  h+=exactHTML();
  if(UI.dec.length&&G.hist.length) h+='<button class="btn" data-re="c" style="width:100%;margin:6px 0">看'+(SET.coach==='solid'?'穩健':masterOn()?'大師':'冠軍')+'教練打同一副牌</button>';
  var bb=UI.dec.filter(function(D){ return D.kind!=='play'&&D.grade==='bad'; }).length;
  if(bb) h+='<p class="warnc">另外，叫地主、加倍或明牌有 '+bb+' 個失誤，在下面「其他決定」裡。</p>';
  var rest=UI.dec.map(function(_,i){ return i; }).filter(function(i){ return key.indexOf(i)<0; });
  if(rest.length) h+=det('rrest',(key.length?'其他 ':'全部 ')+rest.length+' 個決定',rest.map(function(i){ return card(UI.dec[i],i); }).join(''),false);
  h+=det('rlog','整局出牌紀錄',logHTML(),false);
  return h;
}
function dayText(){
  var c={ok:0,warn:0,bad:0}, d=G.result.delta[0]; UI.dec.forEach(function(x){ c[x.grade]++; });
  return '地主軍師 每日一局 '+G.daily+'：'+(G.land===0?'當地主':'當農民')+(d>0?' 贏 ':' 輸 ')+Math.abs(d)+' 分（✓'+c.ok+' △'+c.warn+' ✗'+c.bad+'）https://wayuanzi-web.github.io/dizhu/';
}
function openModal(html){ openModal.from=document.activeElement; $('sheet').innerHTML=html; $('modal').classList.add('on'); $('sheet').scrollTop=0; var c=$('mClose'); if(c) c.focus(); }
function closeModal(){ $('modal').classList.remove('on'); if(openModal.from&&openModal.from.isConnected) openModal.from.focus(); }
document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&$('modal').classList.contains('on')) closeModal(); });

/* ---------- 事件 ---------- */
function toggleCard(el,on){
  var id=+el.dataset.id; if(on===undefined) on=!UI.sel[id];
  if(on) UI.sel[id]=1; else delete UI.sel[id];
  el.classList.toggle('sel',!!on); el.setAttribute('aria-pressed',on?'true':'false');
}
function bindGame(){
  var hand=$('hand'), sweep=null;
  hand.addEventListener('pointerdown',function(e){
    var c=e.target.closest('.cd'); if(!c) return;
    e.preventDefault();
    sweep={on:!UI.sel[+c.dataset.id],seen:{},x:e.clientX,y:e.clientY}; sweep.seen[c.dataset.id]=1; toggleCard(c,sweep.on);
  });
  hand.addEventListener('pointermove',function(e){
    if(!sweep) return;
    /* 滑很快時瀏覽器只給幾個點，中間每 8px 補一點，才不會漏牌 */
    var dx=e.clientX-sweep.x, dy=e.clientY-sweep.y, n=Math.max(1,Math.ceil(Math.sqrt(dx*dx+dy*dy)/8)), i, t, c;
    for(i=1;i<=n;i++){
      t=document.elementFromPoint(sweep.x+dx*i/n,sweep.y+dy*i/n); c=t&&t.closest&&t.closest('#hand .cd');
      if(c&&!sweep.seen[c.dataset.id]){ sweep.seen[c.dataset.id]=1; toggleCard(c,sweep.on); }
    }
    sweep.x=e.clientX; sweep.y=e.clientY;
  });
  /* 鍵盤與讀屏：Enter／空白鍵選牌 */
  hand.addEventListener('click',function(e){
    var c=e.target.closest('.cd'); if(!c||e.detail!==0) return;
    toggleCard(c); UI.hintI=-1; if(G.phase==='play'&&G.turn===0) renderCtrl();
  });
  var end=function(){ if(sweep){ sweep=null; UI.hintI=-1; if(G.phase==='play'&&G.turn===0) renderCtrl(); } };
  window.addEventListener('pointerup',end); window.addEventListener('pointercancel',end);

  $('v-game').addEventListener('click',function(e){
    var b=e.target.closest('button'); if(!b) return;
    if(b.dataset.bid!==undefined){ humanBid(+b.dataset.bid); return; }
    if(b.dataset.as!==undefined){ var q=selState(); if(q.ok) humanPlay(q.ids,q.opts[+b.dataset.as]); return; }
    if(b.dataset.open!==undefined){ humanOpen(+b.dataset.open); return; }
    if(b.dataset.dbl!==undefined){ humanDouble(+b.dataset.dbl); return; }
    if(b.dataset.tog){
      var k=b.dataset.tog;
      if(k==='speed') SET.speed=SET.speed%4+1;
      else if(k==='snd'){ SET.snd=(SET.snd+1)%3; if(SET.snd<2&&window.speechSynthesis) speechSynthesis.cancel(); unlockAudio(); }
      else if(k==='coach') { SET.coach={master:'champ',champ:'solid',solid:'off',off:'master'}[SET.coach]; needNet(); if(G.phase==='play'&&G.turn===0&&UI.coach&&!!(UI.coach.ev&&UI.coach.ev.net)!==masterOn()){ stopCoach(); humanTurn(); } }
      else SET[k]=!SET[k];
      save('dizhu-set-1',SET); render(); scheduleAuto();
      return;
    }
    switch(b.id){
      case 'bPass': humanPlay([]); break;
      case 'bPlay': var s=selState(); if(s.ok) humanPlay(s.ids); break;
      case 'bHint': doHint(); break;
      case 'bCoach': coachDo(); break;
      case 'bNext': case 'bExQuit': startHand(); break;
      case 'bExNext': startExam(false); break;
      case 'bExAgain': startExam(true); break;
      case 'bOrig': backToOrig(); break;
      case 'bDayShare': copyText(dayText()); break;
      case 'bAgain': startReplay(G.from,false); break;
      case 'bReview': openModal(reviewHTML()); break;
    }
  });
  document.addEventListener('toggle',function(e){ var d=e.target; if(d.dataset&&d.dataset.k) UI.open[d.dataset.k]=d.open; },true);
  $('modal').addEventListener('click',function(e){
    var r=e.target.closest('[data-re]'), c=e.target.closest('[data-dc]');
    if(r){ if(r.dataset.re==='c') startReplay(0,true); else startReplay(+r.dataset.re,false); return; }
    if(c){ var t=$('dc'+c.dataset.dc); if(t){ var o=t.closest('details'); if(o) o.open=true; t.scrollIntoView({block:'center'}); } return; } if(e.target.id==='modal'||e.target.id==='mClose') closeModal(); });
  window.addEventListener('resize',function(){ if(G&&UI.view==='game') renderHand(); });
}
function doHint(){
  if(G.exam) return;
  if(!UI.hints){
    var S=simS(G), H=S.h[0];
    if(G.wild>=0){ UI.hints=candW(S,0).filter(function(m){ return m.t; }); if(!isFree(G)&&!UI.hints.length) UI.hints=genFollowW(H,G.wild,G.last); }
    else if(isFree(G)){
      UI.hints=split(H).combos.slice().sort(function(a,b){ return (a.t>=T_B)-(b.t>=T_B)||leadScore(a)-leadScore(b); });
    } else {
      var base=split(H).cost;
      UI.hints=genFollow(H,G.last); UI.hints.forEach(function(m){ m.d=split(sub(H,m)).cost-base; });
      UI.hints.sort(function(a,b){ return (a.t>=T_B)-(b.t>=T_B)||a.d-b.d||a.m-b.m; });
    }
  }
  if(!UI.hints.length){ toast('沒有牌壓得過'); return; }
  UI.hintI=(UI.hintI+1)%UI.hints.length;
  UI.sel={}; idsForMove(G,0,UI.hints[UI.hintI]).forEach(function(id){ UI.sel[id]=1; });
  renderHand(); renderCtrl();
}
