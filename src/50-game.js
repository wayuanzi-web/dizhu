'use strict';
/* ===== 50-game：一局的流程（發牌、叫分／搶地主、加倍、出牌、結算） =====
   座位 0＝你、1＝下家（右邊）、2＝上家（左邊）；出牌順序 0→1→2。 */
var SUITS=['♠','♥','♣','♦'];
function cardRank(id){ return id<52?id>>2:id-39; }
function cardSuit(id){ return id<52?id&3:-1; }
function sortIds(ids){ return ids.sort(function(a,b){ return cardRank(b)-cardRank(a)||a-b; }); }
function ranksOf(ids){ return ids.map(cardRank); }

function newGame(o){
  var G={seed:(o.seed>>>0)||1,mode:o.mode||'score',ns:!!o.ns,lv:o.lv||[0,2,2],redeals:0,rc:0,first:o.first,ask:!!o.ask,open:0,lz:!!o.lz,wild:-1};
  dealGame(G);
  return G;
}
function gRnd(G){ return mulberry(G.seed*31+(G.rc++)*977+5)(); }
function dealGame(G){
  var rng=mulberry(G.seed+G.redeals*7919), d=[], i, k, p;
  for(i=0;i<54;i++) d.push(i);
  G.cards=[[],[],[]];
  if(G.ns){
    /* 不洗牌：整副牌照點數排好，只搬動幾疊，再一疊一疊發 → 炸彈、長順變多 */
    for(k=0;k<9;k++){
      var len=2+Math.floor(rng()*5), from=Math.floor(rng()*(54-len)), chunk=d.splice(from,len);
      d.splice(Math.floor(rng()*(d.length+1)),0,chunk[0]);
      for(i=1;i<chunk.length;i++) d.splice(d.indexOf(chunk[i-1])+1,0,chunk[i]);
    }
    var cut=Math.floor(rng()*54); d=d.slice(cut).concat(d.slice(0,cut));
    var sizes=[6,6,5], pos=0;
    for(k=0;k<3;k++) for(p=0;p<3;p++){ for(i=0;i<sizes[k];i++) G.cards[p].push(d[pos++]); }
    G.bottom=d.slice(51);
  } else {
    shuffleArr(d,rng);
    for(p=0;p<3;p++) G.cards[p]=d.slice(p*17,p*17+17);
    G.bottom=d.slice(51);
  }
  for(p=0;p<3;p++) sortIds(G.cards[p]);
  G.deal0=[G.cards[0].slice(),G.cards[1].slice(),G.cards[2].slice()];
  if(G.first===undefined||G.first===null||G.redeals) G.first=Math.floor(rng()*3);
  G.phase='bid'; G.turn=G.first; G.land=-1;
  G.bid={hi:0,who:-1,log:[],cnt:0,stage:'call',caller:-1,cand:-1,robs:0,queue:[],fin:false};
  G.dbl=[0,0,0]; G.dblDone=[0,0,0];
  G.last=null; G.lw=-1; G.hist=[]; G.pl=zero15(); G.np=[0,0,0]; G.bombs=0; G.result=null; G.botLeft=null;
}
function simS(G){
  return {h:[cntOf(ranksOf(G.cards[0])),cntOf(ranksOf(G.cards[1])),cntOf(ranksOf(G.cards[2]))],
          n:[G.cards[0].length,G.cards[1].length,G.cards[2].length],
          land:G.land,turn:G.turn,last:G.last,lw:G.lw,pl:G.pl.slice(),bombs:G.bombs,np:G.np.slice(),wild:G.wild>=0?G.wild:-1};
}
function isFree(G){ return !G.last||G.lw===G.turn; }

function setLandlord(G,who){
  G.land=who;
  G.cards[who]=sortIds(G.cards[who].concat(G.bottom));
  G.botLeft=cntOf(ranksOf(G.bottom));
  G.turn=who;
  if(G.lz) G.wild=Math.floor(gRnd(G)*13);        /* 癩子：翻底牌後才定 */
  G.phase=G.ask?'open':G.mode==='rob'?'double':'play';
}
/* 明牌：地主拿完底牌、出第一張牌之前決定要不要攤牌。攤了，三家都看得到地主的牌，這一局倍數 ×2 */
function gOpen(G,v){ G.open=v?1:0; G.phase=G.mode==='rob'?'double':'play'; G.turn=G.land; }
/* 叫分制：v=0 不叫、1–3 分。搶地主制：v=0 不叫／不搶、1 叫／搶。回傳 'redeal'｜'land'｜'' */
function gBid(G,v){
  var who=G.turn, B=G.bid, i;
  B.log.push({who:who,v:v,stage:B.stage});
  if(G.mode==='score'){
    B.cnt++;
    if(v>B.hi){ B.hi=v; B.who=who; }
    if(v===3||B.cnt===3){
      if(B.hi===0){ G.redeals++; dealGame(G); return 'redeal'; }
      setLandlord(G,B.who); return 'land';
    }
    G.turn=nextP(who); return '';
  }
  if(B.stage==='call'){
    B.cnt++;
    if(v){
      B.caller=B.cand=who; B.stage='rob';
      for(i=B.cnt;i<3;i++) B.queue.push((G.first+i)%3);
      if(!B.queue.length){ setLandlord(G,who); return 'land'; }
      G.turn=B.queue.shift(); return '';
    }
    if(B.cnt===3){ G.redeals++; dealGame(G); return 'redeal'; }
    G.turn=nextP(who); return '';
  }
  if(v){ B.cand=who; B.robs++; }
  if(B.queue.length){ G.turn=B.queue.shift(); return ''; }
  if(!B.fin&&B.robs>0&&B.cand!==B.caller){ B.fin=true; G.turn=B.caller; return ''; }
  setLandlord(G,B.cand); return 'land';
}
function gDouble(G,who,v){
  G.dbl[who]=v?1:0; G.dblDone[who]=1;
  if(G.dblDone[0]&&G.dblDone[1]&&G.dblDone[2]){ G.phase='play'; G.turn=G.land; }
}
function botDouble(G,who){
  var c=cntOf(ranksOf(G.cards[who])), p=bidEst(c);
  if(who===G.land) return p>=0.70;
  return p>=0.46;
}

/* 出牌。ids＝牌的編號陣列（空陣列＝不出）。回傳 {ok, err, mv} */
function gPlay(G,who,ids,want){                  /* want：癩子有好幾種當法時指定哪一種 */
  if(G.phase!=='play'||who!==G.turn) return {ok:false,err:'還沒輪到'};
  var free=isFree(G), i, mv;
  if(!ids.length){
    if(free) return {ok:false,err:'輪到你領出，不能不出'};
    mv=PASS;
  } else {
    for(i=0;i<ids.length;i++) if(G.cards[who].indexOf(ids[i])<0) return {ok:false,err:'沒有這張牌'};
    var W=G.wild>=0?G.wild:-1, ints=intsOf(ranksOf(ids),W);
    if(!ints.length) return {ok:false,err:'這幾張不是合法牌型'};
    if(!free) ints=ints.filter(function(x){ return canBeat(x,G.last); });
    if(!ints.length) return {ok:false,err:W>=0?'這樣壓不過 '+mvName(G.last):whyNot(ranksOf(ids),G.last)};
    mv=ints[0];
    if(want) for(i=0;i<ints.length;i++) if(ints[i].t===want.t&&ints[i].m===want.m&&ints[i].l===want.l) mv=ints[i];
  }
  G.hist.push({who:who,mv:mv,ids:ids.slice(),free:free});
  if(mv.t){
    G.cards[who]=G.cards[who].filter(function(x){ return ids.indexOf(x)<0; });
    for(i=0;i<mv.c.length;i++){
      G.pl[mv.c[i]]++;
      if(who===G.land&&G.botLeft[mv.c[i]]>0) G.botLeft[mv.c[i]]--;
    }
    G.last=mv; G.lw=who; G.np[who]++;
    if(mv.t>=T_B) G.bombs++;
    if(!G.cards[who].length){ finishGame(G,who); return {ok:true,mv:mv,over:true}; }
  }
  G.turn=nextP(who);
  return {ok:true,mv:mv};
}
/* 把引擎的出法（只有點數）換成手上實際的牌 */
function idsForMove(G,who,mv){
  var pool=G.cards[who].slice(), out=[], i, j;
  for(i=0;i<mv.c.length;i++){
    for(j=pool.length-1;j>=0;j--) if(cardRank(pool[j])===mv.c[i]){ out.push(pool[j]); pool.splice(j,1); break; }
  }
  return out;
}
function stakeBase(G){ return (G.mode==='score'?G.bid.hi:Math.pow(2,G.bid.robs))*(G.open?2:1); }
function curMult(G){ return stakeBase(G)*Math.pow(2,G.bombs); }
function finishGame(G,winner){
  var L=G.land, a=nextP(L), b=nextP(a), landWin=winner===L, spring=null;
  if(landWin&&G.np[a]===0&&G.np[b]===0) spring='spring';
  if(!landWin&&G.np[L]<=1) spring='anti';
  var st=stakeBase(G)*Math.pow(2,G.bombs)*(spring?2:1);
  var delta=[0,0,0];
  [a,b].forEach(function(f){
    var s=st*(G.dbl[L]?2:1)*(G.dbl[f]?2:1);
    delta[f]=landWin?-s:s; delta[L]+=landWin?s:-s;
  });
  G.phase='over';
  G.result={winner:winner,landWin:landWin,spring:spring,stake:st,delta:delta,base:stakeBase(G),bombs:G.bombs};
}
