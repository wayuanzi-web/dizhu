'use strict';
/* ===== 60-coach：候選出法、模擬選牌、教練的說明與評分 ===== */

var CAND_ALT=4;   /* 領出時另外加幾種「別的拆法」 */
/* 候選出法：第一個一定是規則式打法選的那一手 */
function candMoves(S,me){
  if(S.wild>=0) return candW(S,me);
  var H=S.h[me], free=!S.last||S.lw===me, out=[], seen={}, i, mv;
  function add(m){ var k=mvKey(m); if(!seen[k]){ seen[k]=1; out.push(m); } }
  add(policy(S,me,2));
  if(free){
    var all=classify(listOf(H)); if(all.length) add(all[0]);
    var sp=split(H);
    for(i=0;i<sp.combos.length;i++) add(sp.combos[i]);
    var lo=lowestRank(H); add(mk(T_S,lo,1,[lo]));
    if(H[lo]>=2&&lo<13) add(mk(T_P,lo,1,[lo,lo]));
    if(out.length>11) out.length=11;
    if(CAND_ALT){
      /* 別的拆法：所有領出照「出完之後的拆牌成本」排，補上還沒列到的前幾種（同牌型同主體只留一種帶法） */
      var al=distinctLeads(H), main={}, nA=0;
      out.forEach(function(m){ main[m.t+'.'+m.m+'.'+m.l]=1; });
      for(i=0;i<al.length;i++) al[i].d=split(sub(H,al[i])).cost;
      al.sort(function(a,b){ return a.d-b.d||b.c.length-a.c.length; });
      for(i=0;i<al.length&&nA<CAND_ALT;i++){
        var mk0=al[i].t+'.'+al[i].m+'.'+al[i].l;
        if(al[i].t>=T_B||main[mk0]) continue;
        main[mk0]=1; add(al[i]); nA++;
      }
    }
  } else {
    add(PASS);
    var c=genFollow(H,S.last), base=split(H).cost, nb=0, bomb=0;
    for(i=0;i<c.length;i++){ c[i].d=split(sub(H,c[i])).cost-base; }
    c.sort(function(a,b){ return (a.t>=T_B)-(b.t>=T_B)||a.d-b.d||a.m-b.m; });
    for(i=0;i<c.length;i++){
      mv=c[i];
      if(mv.t>=T_B){ if(bomb<2){ add(mv); bomb++; } }
      else if(nb<6){ add(mv); nb++; }
    }
  }
  return out;
}
/* bd＝{lim:叫牌推出的範圍,bot:翻開的底牌}（bidClue） */
function knownOf(S,me,botLeft,hist,lvm,open,bd){
  var K={me:me,hand:S.h[me].slice(),n:S.n.slice(),pl:S.pl.slice(),land:S.land,botLeft:botLeft||null,obs:null,lvm:lvm||null,wild:S.wild>=0?S.wild:-1};
  if(open&&me!==S.land){ K.open=S.h[S.land].slice(); return K; }     /* 明牌：地主的牌看得到，剩下的就是隊友的 */
  if(hist&&hist.length&&K.wild<0) K.obs=buildObs(hist,S.land,me);
  if(bd&&hist&&K.wild<0&&Object.keys(bd.lim).length) K.bid={lim:bd.lim,bot:bd.bot,by:farmBy(hist)};
  return K;
}
/* 這一局的叫牌線索；看牌的人是 me。你怎麼叫不一定照門檻，所以範圍放寬 */
function bidClue(G,me){ return G.bid&&G.bid.log.length?{lim:bidLimits(G.bid.log,G.mode,me,[1,G.lv[1],G.lv[2]]),bot:cntOf(ranksOf(G.bottom))}:null; }
/* 叫牌、加倍時當農民的勝率：同一批實測，對高手與大師再往下修 */
function farmBidCal(p,lv){ var d=lv===4?0.75:lv===3?0.3:0, q=Math.max(0.01,Math.min(0.99,p)); return d?1/(1+Math.exp(d-Math.log(q/(1-q)))):p; }
function baseOf(S){ return {tot:S.n[0]+S.n[1]+S.n[2],last:S.last,lw:S.lw,bombs:S.bombs,np:S.np.slice()}; }

/* 選牌：比規則式打法明顯好（勝率多 margin）才換 */
function pickFromEval(ev,margin){
  var b=ev.bestIdx();
  if(b!==0&&ev.rate(b)-ev.rate(0)<=margin) b=0;
  return b;
}
function mcChoose(S,me,botLeft,nW,seed,hist,lvm,open,bd){
  var cands=candMoves(S,me);
  if(cands.length===1) return cands[0];
  var ev=new Evaluator(knownOf(S,me,botLeft,hist,lvm,open,bd),baseOf(S),cands,nW,seed);
  ev.step(1e9);
  return cands[pickFromEval(ev,0.02)];
}

/* 評分：跟最好的出法差多少勝率 */
function gradeOf(diff){ return diff<=0.03?'ok':diff<=0.10?'warn':'bad'; }
var GRADE_ZH={ok:'✓ 好',warn:'△ 小失誤',bad:'✗ 失誤'};

/* ---- 白話說明 ---- */
function seatName(i,land){ return (i===0?'你':i===1?'下家':'上家')+(i===land?'（地主）':''); }
function topSingle(U){ for(var i=14;i>=0;i--) if(U[i]) return i; return -1; }

/* 這一手牌的局勢重點（幾句話） */
function situation(S,me,botLeft){
  if(S.wild>=0) return situationW(S,me);
  var out=[], land=S.land, isL=me===land, U=unseenOf(S,me), a=nextP(me), b=nextP(a), i;
  var sp=split(S.h[me]);
  out.push('你的牌最省可以拆成 <b>'+sp.n+' 手</b>：'+sp.combos.map(mvName).join('、')+'。');
  var en=isL?[a,b]:[land];
  en.forEach(function(e){
    if(S.n[e]<=2) out.push('<b class="warnc">'+seatName(e,land)+'只剩 '+S.n[e]+' 張</b>：'+(S.n[e]===1?'不要出單張讓他走，非出不可就從最大的出。':'小心對子和單張。'));
  });
  if(!isL){
    var mate=3-me-land;
    if(S.n[mate]<=2) out.push('<b class="goodc">隊友只剩 '+S.n[mate]+' 張</b>：想辦法出小'+(S.n[mate]===1?'單張':'牌')+'送他走，他出的牌不要壓。');
  }
  var ts=topSingle(U);
  if(ts>=0) out.push('外面最大的單張是 <b>'+RN[ts]+'</b>'+(U[12]?'，2 還有 '+U[12]+' 張在外面':'，2 已經出完')+'。');
  else out.push('外面已經沒有牌比你大。');
  var bm=[]; for(i=0;i<13;i++) if(U[i]===4) bm.push(RN[i]);
  var pj=(U[13]&&U[14]);
  if(bm.length||pj){
    var na=S.n[a], nb=S.n[b], txt=[];
    /* 地主還沒出的底牌一定在他手上：先扣掉再算 */
    var kb=(botLeft&&!isL)?botLeft:zero15(), nl=isL?na:S.n[land]-cntN(kb), no=isL?nb:S.n[3-me-land];
    var pr=function(have,g){ return have>=g?1:have?oneHandProb(nl,no,g-have):sameHandProb(nl,no,g); };
    if(pj) txt.push('王炸 '+Math.round(100*pr(kb[13]+kb[14],2))+'%');
    bm.forEach(function(r){ txt.push(r+' 炸彈 '+Math.round(100*pr(kb[r],4))+'%'); });
    out.push('外面可能的炸彈（同一家拿齊的機率）：'+txt.join('、')+'。');
  } else out.push('外面湊不出炸彈，也沒有王炸。');
  return out;
}

/* 為什麼建議這一手（規則面的理由） */
function reasonFor(S,me,mv){
  if(S.wild>=0) return reasonW(S,me,mv);
  var out=[], land=S.land, isL=me===land, mate=isL?-1:3-me-land, nx=nextP(me), U=unseenOf(S,me);
  var free=!S.last||S.lw===me;
  var enMax=isL?Math.max(S.n[nx],S.n[nextP(nx)]):S.n[land];
  var enMin=isL?Math.min(S.n[nx],S.n[nextP(nx)]):S.n[land];
  if(!mv.t){
    if(!isL&&S.lw===mate) out.push(nx===land?'這一手是隊友出的，已經夠大（或你墊不起），讓隊友繼續控場。':'地主已經不要，隊友繼續有出牌權，壓他等於幫地主。');
    else {
      var c=genFollow(S.h[me],S.last);
      if(!c.length) out.push('你沒有牌壓得過。');
      else out.push('壓得過，但要拆掉好牌或用掉大牌，代價太高；留著等更值得的時機。'+(!isL&&nx===mate?'後面還有隊友可以處理。':''));
    }
    return out;
  }
  if(mv.c.length===S.n[me]){ out.push('一手出完，直接贏。'); return out; }
  var after=sub(S.h[me],mv), s2=split(after), top=!beatable(mv,U,enMax), nb=0, j;
  for(j=0;j<s2.combos.length;j++) if(beatable(s2.combos[j],U,enMax)) nb++;
  if(top&&nb<=1) out.push('<b class="goodc">必勝路線</b>：這一手沒人壓得住，出完之後剩下的牌最多只有一手會被壓。');
  else if(top) out.push('這一手外面沒有牌壓得住（看已出的牌算出來的），出牌權會留在你手上。');
  if(mv.t>=T_B) out.push('用炸彈搶回出牌權，倍數會再 ×2。'+(enMin<=3?'對手快出完了，現在不炸就沒機會。':''));
  if(free){
    if(!isL&&S.n[mate]===1&&mv.t===T_S&&mv.m<=8) out.push('隊友只剩 1 張，出小單張送他走。');
    else if(enMin===1&&mv.t!==T_S) out.push('對手只剩 1 張，避開單張，出他接不了的牌型。');
    else if(mv.t===T_S||mv.t===T_P){ 
      if(!isL&&nx===land&&mv.m>lowestRank(S.h[me])&&mv.m>=5) out.push('下一個就是地主：領出不要太小，別讓他便宜過牌。');
      else if(mv.m<=7) out.push('先把小牌送出去'+((S.h[me][12]||S.h[me][13]||S.h[me][14])?'，2 和王留著搶回出牌權。':'；你沒有 2 和王，要靠大一點的牌或隊友搶回出牌權。'));
    }
    else if(mv.t<=T_T2) out.push('三張一次可以帶走小牌，少一手；這種牌也比較不容易被壓。');
    else if(mv.t<T_B) out.push('先出長的牌型（'+TNAME[mv.t]+'），這種牌只有在自己領出時才出得掉，而且一次少很多張。');
  } else {
    var own=split(S.h[me]).combos.some(function(x){ return mvKey(x)===mvKey(mv); }), hiLast=S.last.m>=11;
    if(!isL&&S.lw===mate&&nx===land&&S.n[land]===1&&mv.t===T_S) out.push('地主只剩 1 張、下一個就是他：用最大的單張蓋住，不讓他走。');
    else if(!isL&&S.lw===mate&&nx===land) out.push(hiLast?'隊友的牌已經不小；接過來是為了換你領出。':'你在地主上家：隊友出得小，你墊高一點，逼地主用大牌。');
    else if(!isL&&S.lw===mate) out.push('地主這一輪不要；接過隊友的牌，換你領出。');
    else if(mv.t<T_B){
      var d=s2.cost-split(S.h[me]).cost;
      if(d<=-0.5&&mv.m<12) out.push('順手壓：這是本來就落單的牌，出掉不傷牌型。');
      else if(mv.m>=12) out.push('用大牌搶出牌權，接下來可以出你自己的長牌或小牌。');
      else if(own) out.push('這本來就是你拆好的一手，壓過去不傷牌型。');
      else out.push('壓這一手要動到其他牌型，但放'+(isL?'農民':'地主')+'繼續出更糟。');
    }
  }
  if(s2.n<=2) out.push('出完之後你只剩 '+s2.n+' 手。');
  return out;
}

/* 叫地主的期望值。st＝不叫時這一局的底（別人已叫的分，沒人叫過就當 2）；noOne＝我不叫就會重發（期望 0） */
function bidAdvice(pL,pF,st,noOne){
  var evL=function(b){ return (2*pL-1)*2*b; }, evF=noOne?0:(2*pF-1)*(st||2);
  return {bid:(pL>=0.5&&evL(3)>evF)?3:0,evL:evL,evF:evF};
}
