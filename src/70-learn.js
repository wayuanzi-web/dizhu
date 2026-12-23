'use strict';
/* ===== 70-learn：課程內容與出題（題目由引擎產生、答案由引擎算） ===== */
function cardHTML(id,cls,tag){
  var r=cardRank(id), jk=r>=13, s=cardSuit(id), red=jk?r===14:(s===1||s===3);
  return '<'+(tag||'span')+' class="cd'+(red?' red':'')+(jk?' jk':'')+(cls?' '+cls:'')+'" data-id="'+id+'"><span class="r">'+
    (jk?(r===14?'大王':'小王'):RN[r])+'</span>'+(jk?'':'<span class="s">'+SUITS[s]+'</span>')+'</'+(tag||'span')+'>';
}
/* 只有點數的牌 → 配上花色來畫 */
function idsOfRanks(rs){
  var seen={}, out=[];
  rs.forEach(function(r){ var k=seen[r]||0; seen[r]=k+1; out.push(r>=13?r+39:r*4+(k%4)); });
  return out;
}
function rowH(rs,desc){
  var a=rs.slice().sort(function(x,y){ return desc?y-x:x-y; });
  return '<span class="row sm" style="display:inline-flex;vertical-align:middle">'+idsOfRanks(a).map(function(id){ return cardHTML(id,'sm'); }).join('')+'</span>';
}
function H(code){ return rowH(listOf(parseCode(code))); }
function pickR(rng,a){ return a[Math.floor(rng()*a.length)]; }
function ri(rng,lo,hi){ return lo+Math.floor(rng()*(hi-lo+1)); }
function randDeck(rng){ var d=[],i,j; for(i=0;i<13;i++) for(j=0;j<4;j++) d.push(i); d.push(13,14); return shuffleArr(d,rng); }
function others(rng,ex,n,maxR){
  var o=[], g=0; while(o.length<n&&g++<200){ var r=ri(rng,0,maxR===undefined?12:maxR); if(ex.indexOf(r)<0&&o.indexOf(r)<0) o.push(r); } return o;
}
/* 隨機做一手指定牌型 */
function mkRand(t,rng){
  var m,L,k,o;
  switch(t){
    case T_S: return [ri(rng,0,14)];
    case T_P: m=ri(rng,0,12); return [m,m];
    case T_T: m=ri(rng,0,12); return [m,m,m];
    case T_T1: m=ri(rng,0,12); return [m,m,m].concat(others(rng,[m],1,14));
    case T_T2: m=ri(rng,0,12); o=others(rng,[m],1); return [m,m,m,o[0],o[0]];
    case T_ST: L=ri(rng,5,8); m=ri(rng,0,12-L); return chainCards(m,L,1);
    case T_PS: L=ri(rng,3,4); m=ri(rng,0,12-L); return chainCards(m,L,2);
    case T_PL: L=2; m=ri(rng,0,10); return chainCards(m,L,3);
    case T_PL1: m=ri(rng,0,10); return chainCards(m,2,3).concat(others(rng,[m,m+1],2));
    case T_PL2: m=ri(rng,0,10); o=others(rng,[m,m+1],2); return chainCards(m,2,3).concat([o[0],o[0],o[1],o[1]]);
    case T_41: m=ri(rng,0,12); return rep(m,4).concat(others(rng,[m],2));
    case T_42: m=ri(rng,0,12); o=others(rng,[m],2); return rep(m,4).concat([o[0],o[0],o[1],o[1]]);
    case T_B: m=ri(rng,0,12); return rep(m,4);
    case T_R: return [13,14];
  }
  return [0];
}
var TEXP=['','單張：一張牌。大小 3<4<…<K<A<2<小王<大王。','對子：兩張同點數。兩張王不是對子，是王炸。','三張：三張同點數，不帶牌。',
 '三帶一：三張同點數＋任意一張單張。比大小只看三張。','三帶二：三張同點數＋一個對子。比大小只看三張。','順子：五張以上點數相連的單張，最大到 A；2 和王不能放進去。',
 '連對：三對以上點數相連的對子，最大到 A。','飛機：兩組以上點數相連的三張，不帶牌。','飛機帶單：飛機＋跟三張組數一樣多的單張（兩組帶兩張）。',
 '飛機帶對：飛機＋跟三張組數一樣多的對子。','四帶二：四張同點數＋兩張單張。它不是炸彈，不翻倍，也壓不過炸彈。','四帶兩對：四張同點數＋兩個對子。不是炸彈。',
 '炸彈：四張同點數。能壓王炸以外的所有牌型，倍數 ×2。','王炸：大王＋小王。最大的牌，倍數 ×2。'];
var BADSETS=[['JQKA2','順子最大只能到 A，2 不能放進順子。'],['3344','連對至少要 3 對，例如 334455。'],['3456','順子至少要 5 張。'],
 ['33345','三張只能帶 1 張，或帶 1 個對子，不能帶 2 張不一樣的單張。'],['KKAA22','連對不能包含 2。'],['AAA222','飛機的三張不能用 2。'],
 ['3X','小王配別的牌不是對子。'],['334455667','多了一張 7：連對裡每個點數都要剛好兩張。'],['QKA23','順子不能繞過 2 接回 3。'],['44455','__ok']];
function shuffledOpts(rng,opts,ans){
  var idx=opts.map(function(_,i){return i;}); shuffleArr(idx,rng);
  return {opts:idx.map(function(i){return opts[i];}),ans:idx.indexOf(ans)};
}
function qType(rng){
  var rs,name,exp,BAD='不是合法牌型';
  if(rng()<0.3){
    var b=pickR(rng,BADSETS); rs=listOf(parseCode(b[0]));
    var ints=classify(rs);
    if(ints.length){ name=TNAME[ints[0].t]; exp=TEXP[ints[0].t]; } else { name=BAD; exp=b[1]; }
  } else {
    var t=pickR(rng,[T_T1,T_T2,T_ST,T_PS,T_PL,T_PL1,T_PL2,T_41,T_42,T_B,T_R,T_P,T_T]);
    rs=mkRand(t,rng); name=TNAME[t]; exp=TEXP[t];
  }
  var pool=['三帶一','三帶二','順子','連對','飛機','飛機帶單','飛機帶對','四帶二','四帶兩對','炸彈','對子','三張'].filter(function(x){ return x!==name; });
  shuffleArr(pool,rng);
  var o=shuffledOpts(rng,[name,pool[0],pool[1],name===BAD?pool[2]:BAD],0);
  return {q:'這幾張是什麼牌型？<div class="qcards">'+rowH(rs)+'</div>',opts:o.opts,ans:o.ans,exp:exp};
}
function qBeat(rng){
  var t=pickR(rng,[T_S,T_P,T_T1,T_T2,T_ST,T_ST,T_PS,T_PL1,T_B,T_41]), last=mkRand(t,rng), cand, g=0, r=rng();
  do {
    if(r<0.55) cand=mkRand(t,rng);
    else if(r<0.75) cand=mkRand(T_B,rng);
    else if(r<0.85) cand=mkRand(T_R,rng);
    else cand=mkRand(t===T_ST?T_ST:pickR(rng,[T_T1,T_T2,T_P,T_41]),rng);
    r=rng()*0.999;
  } while(g++<20&&cntOf(last.concat(cand)).some(function(x,i){ return x>(i>=13?1:4); }));
  var L=classify(last)[0], ci=classify(cand), ok=ci.some(function(x){ return canBeat(x,L); });
  var exp;
  if(ok){
    var c0=ci.filter(function(x){ return canBeat(x,L); })[0];
    exp=c0.t===T_R?'王炸最大，什麼都壓得過。':c0.t===T_B&&L.t!==T_B?'炸彈可以壓王炸以外的任何牌型（'+TNAME[L.t]+'不是炸彈）。':'牌型相同、張數相同，而且主體 '+RN[c0.m]+' 比 '+RN[L.m]+' 大。';
  } else exp=(whyNot(cand,L)||'壓不過')+'。'+(L.t===T_41?'注意：四帶二不是炸彈。':'');
  return {q:'對手出了<div class="qcards">'+rowH(last)+'</div>你想出<div class="qcards">'+rowH(cand)+'</div>壓得過嗎？',opts:['壓得過','壓不過'],ans:ok?0:1,exp:exp};
}
function minHandsExact(c,memo){
  var key=c.join(''), v=memo.get(key);
  if(v) return v;
  var n=cntN(c);
  if(!n){ v={n:0,mv:null}; memo.set(key,v); return v; }
  var mvs=genAll(c,null), best={n:99,mv:null}, i, r;
  for(i=0;i<mvs.length;i++){
    r=minHandsExact(sub(c,mvs[i]),memo);
    if(r.n+1<best.n||(r.n+1===best.n&&best.mv&&mvs[i].c.length>best.mv.c.length)) best={n:r.n+1,mv:mvs[i]};
  }
  memo.set(key,best); return best;
}
function minHandsLine(c){
  var memo=new Map(), out=[], r=minHandsExact(c,memo);
  while(r.mv){ out.push(r.mv); c=sub(c,r.mv); r=minHandsExact(c,memo); }
  return out;
}
function qHands(rng){
  var c,line,g=0;
  do { var d=randDeck(rng).filter(function(x){ return x<12; }); c=cntOf(d.slice(0,ri(rng,8,11))); line=minHandsLine(c); }
  while(g++<60&&(line.length<2||line.length>4));
  var n=line.length, lo=Math.max(1,n-ri(rng,0,2)), opts=[lo,lo+1,lo+2,lo+3];
  return {q:'這手牌如果都沒人壓，最少幾手可以出完？<div class="qcards">'+rowH(listOf(c))+'</div>',
    opts:opts.map(function(x){ return x+' 手'; }),ans:opts.indexOf(n),
    exp:'最少 '+n+' 手：'+line.map(mvName).join('、')+'。先找順子、連對、飛機，再讓三張把落單的小牌帶走。'};
}
function qScore(rng){
  var b=ri(rng,1,3), k=ri(rng,0,2), sp=rng()<0.3, lw=rng()<0.5, anti=sp&&!lw;
  var per=b*Math.pow(2,k)*(sp?2:1), ans=per*2;
  var set=[ans,per,ans*2,b*2,per*3,ans+2,ans*4].filter(function(x,i,a){ return a.indexOf(x)===i; }).slice(0,4);
  var o=shuffledOpts(rng,set.map(function(x){ return x+' 分'; }),0);
  return {q:'叫分制：地主叫 '+b+' 分，這一局一共出了 '+k+' 個炸彈（含王炸）'+(sp?(anti?'，而且地主只出過第一手牌就輸了（反春天）':'，而且兩個農民一張牌都沒出（春天）'):'')+
      '。地主'+(lw?'贏':'輸')+'了，地主一共'+(lw?'贏':'輸')+'多少分？',opts:o.opts,ans:o.ans,
    exp:'每個農民：叫分 '+b+' × 炸彈 2<sup>'+k+'</sup>'+(sp?' × '+(anti?'反春天':'春天')+' 2':'')+' = '+per+' 分；地主一個人對兩個農民，所以是 '+per+' × 2 = '+ans+' 分。'};
}
function qCount(rng){
  var d=randDeck(rng), mine=cntOf(d.slice(0,ri(rng,6,12))), pl=cntOf(d.slice(20,20+ri(rng,10,24))), U=zero15(), i;
  for(i=0;i<15;i++) U[i]=(i>=13?1:4)-mine[i]-pl[i];
  var hi=function(c){ var o=[]; for(var j=14;j>=11;j--) for(var k=0;k<c[j];k++) o.push(j); return o; };
  var show='<div class="qcards">已經出過的大牌：'+(hi(pl).length?rowH(hi(pl),true):'（還沒有）')+'</div><div class="qcards">你的手牌：'+rowH(listOf(mine),true)+'</div>';
  if(rng()<0.5){
    var n=U[12], opts=[0,1,2,3,4];
    return {q:'還沒出現、在別人手上的 2 有幾張？'+show,opts:opts.map(function(x){ return x+' 張'; }),ans:n,
      exp:'2 一共 4 張：已出 '+pl[12]+' 張、你手上 '+mine[12]+' 張，所以外面還有 '+n+' 張。'};
  }
  var ts=topSingle(U), set=[14,13,12,11].map(function(x){ return RN[x]; });
  return {q:'外面（別人手上）可能出現的最大單張是什麼？'+show,opts:set,ans:[14,13,12,11].indexOf(Math.max(ts,11)),
    exp:'大王'+(U[14]?'還在外面':'已經'+(pl[14]?'出過':'在你手上'))+'、小王'+(U[13]?'還在外面':'已經'+(pl[13]?'出過':'在你手上'))+
      '、2 外面還有 '+U[12]+' 張'+(U[12]||U[13]||U[14]?'':'、A 外面還有 '+U[11]+' 張')+'。所以外面最大的是 '+RN[Math.max(ts,11)]+'。知道這個，你就知道自己哪張牌出去沒人壓得住。'};
}
function qBombP(rng){
  var a=ri(rng,4,17), b=ri(rng,4,20), joker=rng()<0.4, p=sameHandProb(a,b,joker?2:4), pc=Math.round(p*100);
  var set=[pc], cands=[1,3,6,10,15,22,30,40,50,60,75], i;
  shuffleArr(cands,rng);
  for(i=0;i<cands.length&&set.length<4;i++) if(set.every(function(x){ return Math.abs(x-cands[i])>=Math.max(5,x*0.45); })) set.push(cands[i]);
  set.sort(function(x,y){ return x-y; });
  return {q:'你看得出外面'+(joker?'兩張王都':'某個點數的 4 張牌全都')+'還沒出現。兩個對手一個剩 '+a+' 張、一個剩 '+b+' 張。這'+(joker?'兩張王在同一家（王炸）':' 4 張在同一家（炸彈）')+'的機率大約多少？',
    opts:set.map(function(x){ return '約 '+x+'%'; }),ans:set.indexOf(pc),
    exp:'把外面 '+(a+b)+' 張牌想成隨機分成 '+a+' 張和 '+b+' 張兩堆，'+(joker?'2':'4')+' 張指定的牌全部落在同一堆的機率是 '+pc+'%。'+
      (joker?'兩張王湊在一起並不少見（兩家各 17 張時約 48%）。':'四張湊在一起難得多（兩家各 17 張時約 10%）；但一家很多張、一家很少時反而會變高，因為牌幾乎都在多的那家。')};
}
function qBid(rng){
  var c,p,g=0;
  do { c=cntOf(randDeck(rng).slice(0,17)); p=bidEst(c); } while(g++<600&&p>0.30&&p<0.68);
  var f=bidFeatures(c), strong=p>=0.68;
  return {q:'叫分制，輪到你第一個叫。這手牌怎麼叫？<div class="qcards">'+rowH(listOf(c),true)+'</div>',
    opts:['不叫','叫 1 分試試','直接叫 3 分'],ans:strong?2:0,
    exp:'大王 '+f.dw+'、小王 '+f.xw+'、2 有 '+f.two+' 張、炸彈 '+f.bomb+' 個，拆牌 '+f.n+' 手；估計當地主勝率約 '+Math.round(p*100)+'%。'+
      (strong?'控制牌夠多，勝率過半就該把分叫滿——叫 1 分只會讓別人用 2 分、3 分把地主搶走。':'大牌太少，當地主一個人打兩個，領不回出牌權；叫 1 分也是輸，只是輸少一點。')};
}
function genEndgame(rng,na0,na1,nb0,nb1){
  for(var g=0;g<4000;g++){
    var d=randDeck(rng), na=ri(rng,na0,na1), nb=ri(rng,nb0,nb1), a=cntOf(d.slice(0,na)), b=cntOf(d.slice(na,na+nb));
    if(classify(listOf(a)).length) continue;
    var sv=new Solver(60000);
    if(!sv.win(a,b,null)||sv.over) continue;
    var leads=distinctLeads(a); if(leads.length<3) continue;
    var w=sv.winning(a,b,null); if(sv.over||w.length!==1) continue;
    return {a:a,b:b,win:w[0],leads:leads,sv:sv};
  }
  return null;
}
function qEnd(rng){
  var E=genEndgame(rng,3,5,2,5), i;
  var wrong=E.leads.filter(function(m){ return mvKey(m)!==mvKey(E.win); });
  shuffleArr(wrong,rng); wrong=wrong.slice(0,3);
  var o=shuffledOpts(rng,[E.win].concat(wrong).map(mvName),0);
  var w0=wrong[0], rep2=E.sv.reply(E.b,sub(E.a,w0),w0);
  return {q:'殘局（兩邊的牌都看得到），輪到你領出，只有一種出法必勝。<div class="qcards">對手：'+rowH(listOf(E.b),true)+'</div><div class="qcards">你：'+rowH(listOf(E.a),true)+'</div>',
    opts:o.opts,ans:o.ans,
    exp:'只有「'+mvName(E.win)+'」必勝。例如你改出「'+mvName(w0)+'」，對手'+(rep2.t?'出「'+mvName(rep2)+'」':'不出')+'之後你就沒有必勝的走法了。殘局要先看對手剩什麼、哪一手他接不了。'};
}
var Q_TEAM_F=[
 {q:'你是農民，坐在地主的上家（你出完就輪到地主）。隊友領出一張 5，地主還沒出。你手上有落單的 9 和 K，該怎麼做？',opts:['出 K 墊高，逼地主用大牌','不出，留牌','出 9 就好'],ans:0,exp:'這叫頂牌。你不墊，地主用一張 6、7 就能順走小牌；你出 K，他要嘛用 A、2，要嘛不出。上家的工作就是不讓地主便宜過牌。'},
 {q:'你是農民，隊友出了一對 A，地主不出。輪到你，你有一對 2。',opts:['不出，讓隊友繼續領出','用一對 2 壓過去'],ans:0,exp:'地主已經放棄這一輪，出牌權在隊友手上。你壓他，只是把自己的大牌和隊友的出牌權一起浪費掉。'},
 {q:'你是農民，隊友只剩 1 張牌。輪到你領出，你有 3、對 7、順子 8–Q。',opts:['出順子，先減張數','出對 7','出 3'],ans:2,exp:'隊友只剩一張，你出最小的單張，只要他那張比 3 大、地主壓不住或不想壓，農民就贏了。農民是一起贏的，誰先出完都算。'},
 {q:'你是農民，地主只剩 1 張牌。輪到你領出，你有 4、6、對 9、K。',opts:['出 4','出對 9','出 K'],ans:1,exp:'地主剩一張時，任何單張都可能放他走。先出對子（他接不了），之後非出單張不可時從最大的出。'},
 {q:'你是農民，坐在地主的下家（地主出完就輪到你）。地主領出一張 4，你有落單的 6，也有 2。',opts:['出 6 順掉小牌','出 2 搶出牌權','不出'],ans:0,exp:'下家順牌：用剛好夠大的牌跟過去，把自己的小牌送走，大牌留著。真正擋地主的工作交給後面的隊友（上家）。'},
 {q:'農民甲手上有炸彈。地主剛出完一手、還剩 12 張，農民乙還有 15 張。現在炸嗎？',opts:['不急，留著','馬上炸，倍數越高越好'],ans:0,exp:'炸彈會讓這一局輸贏翻倍，也是農民最後的煞車。地主離出完還遠、自己炸完也跑不掉時，先留著，等地主快出完或自己能一路出完再用。'},
 {q:'你是農民，手上有炸彈。地主出了一手牌之後只剩 2 張，隊友不出，輪到你。你沒有同牌型的牌可以壓。',opts:['不出，炸彈留著','現在就炸'],ans:1,exp:'你不壓，下一輪就是地主領出，他剩 2 張很可能直接出完。炸彈就是留到這種時候用的；倍數翻倍也比直接輸掉好。'}
];
var Q_TEAM_L=[
 {q:'你是地主，手上有順子 3–7、對 9、K、2、大王。領出時先出什麼通常比較好？',opts:['順子 3–7','大王','2'],ans:0,exp:'長牌型（順子、連對、飛機）只有在你領出時才出得掉，而且別人很難剛好有同樣長度來壓。大王和 2 是用來把出牌權搶回來的，留在後面。'},
 {q:'你是地主，剩下：大王、3。現在輪到你領出，外面的小王和 2 都還在。',opts:['先出大王，再出 3','先出 3，再出大王'],ans:0,exp:'大王沒人壓得住，出完還是你領出，接著出 3 就贏了。先出 3 會被壓過去，之後農民只要不出單張（改出對子、順子），你的大王就一直出不去。先出大王是必勝，先出 3 不是。'},
 {q:'你是地主，剩下：A、3（兩張單張）。外面還有 2 和大王。輪到你領出。',opts:['先出 3','先出 A'],ans:0,exp:'A 不是最大的牌，先出 A 多半被 2 壓掉，你手上只剩 3，什麼都壓不過。先出 3：之後只要農民出任何比 A 小的單張，你出 A 就直接出完。控制牌不夠大時，先出小的。'},
 {q:'你是地主，一個農民只剩 1 張牌。輪到你領出，你有 4、8、對 J、對 K。',opts:['出 4','出對 J','出 8'],ans:1,exp:'農民剩一張，你出任何單張他都可能直接走。出對子他接不了。'},
 {q:'你是地主，手上有 4 個 7，也可以拆成順子 3–7 加三張 7。一般來說？',opts:['看牌：拆了能讓手數少很多才拆','一定要留炸彈','一定要拆'],ans:0,exp:'炸彈是控制牌，也是翻倍的機會；但如果拆一張出來能讓一堆落單的小牌連成順子、手數少兩三手，拆掉反而更快出完。拆牌器會把兩種拆法的成本算給你看。'},
 {q:'你是地主，農民出了一張 K。你有 A、2、小王，都落單。要用哪一張壓？',opts:['A','2','小王'],ans:0,exp:'用剛好夠大的牌。A 就壓得過 K，2 和小王留著對付更大的牌。'},
 {q:'你是地主，牌很好，兩個農民一張都還沒出過，你再兩手就出完。這時農民出牌的機會越少越好，因為？',opts:['農民一張都沒出就是春天，分數再 ×2','沒有差別'],ans:0,exp:'春天：地主贏，而且兩個農民從頭到尾沒出過牌，結算 ×2。反過來，地主只出過第一手就輸，是反春天，也 ×2。'}
];
function qFrom(pool){ return function(rng,used){ var i,g=0; do { i=Math.floor(rng()*pool.length); } while(used&&used[i]&&g++<50); if(used) used[i]=1; var p=pool[i]; return {q:p.q,opts:p.opts,ans:p.ans,exp:p.exp}; }; }
var QGEN={type:qType,beat:qBeat,hands:qHands,score:qScore,count:qCount,bombp:qBombP,bid:qBid,end:qEnd,teamF:qFrom(Q_TEAM_F),teamL:qFrom(Q_TEAM_L)};
function makeQuiz(kinds,n,seed){
  var rng=mulberry(seed), out=[], used={}, i;
  for(i=0;i<n;i++){ var k=kinds[i%kinds.length]; used[k]=used[k]||{}; var q=QGEN[k](rng,used[k]); q.kind=k; out.push(q); }
  return out;
}

var STAGES=[
 {t:'第 1 階　新手村',ls:[
  {id:'1-1',t:'發牌、地主與出牌順序',q:['beat','score'],html:
   '<p>一副 54 張牌，三個人各拿 17 張，剩下 3 張是<b>底牌</b>。叫到地主的人拿走底牌（共 20 張），一個人對抗另外兩個<b>農民</b>。</p>'+
   '<p>牌的大小：3 最小，然後 4、5…K、A、<b>2</b>、小王、<b>大王</b>最大。花色沒有大小。</p>'+
   '<p>地主先出牌，之後照順序輪流：你 → 下家（右邊）→ 上家（左邊）。後面的人要嘛出<b>同樣牌型而且更大</b>的牌，要嘛不出。另外兩家都不出時，最後出牌的人可以隨便領出新的牌型。</p>'+
   '<p>誰先把牌出完，他那一邊就贏：地主出完地主贏；任何一個農民出完，兩個農民一起贏。</p>'},
  {id:'1-2',t:'十四種牌型',q:['type'],html:
   '<p>能出的牌型只有這些。記不住沒關係，牌局裡選好牌會直接告訴你是什麼牌型。</p><div class="tw"><table>'+
   '<tr><th>牌型</th><th>例子</th></tr>'+
   '<tr><td>單張、對子、三張</td><td>'+H('7')+' '+H('99')+' '+H('QQQ')+'</td></tr>'+
   '<tr><td>三帶一、三帶二</td><td>'+H('8885')+' '+H('88844')+'</td></tr>'+
   '<tr><td>順子（5 張以上）</td><td>'+H('34567')+'</td></tr>'+
   '<tr><td>連對（3 對以上）</td><td>'+H('667788')+'</td></tr>'+
   '<tr><td>飛機（連續的三張）</td><td>'+H('444555')+'</td></tr>'+
   '<tr><td>飛機帶單／帶對</td><td>'+H('44455538')+'</td></tr>'+
   '<tr><td>四帶二／四帶兩對</td><td>'+H('999936')+'</td></tr>'+
   '<tr><td>炸彈</td><td>'+H('JJJJ')+'</td></tr>'+
   '<tr><td>王炸</td><td>'+H('XD')+'</td></tr></table></div>'+
   '<p>順子、連對、飛機最大只能到 A，<b>2 和王不能放進去</b>。帶的牌不比大小，只看主體。</p>'},
  {id:'1-3',t:'誰能壓誰',q:['beat'],html:
   '<p>三條規則：</p><ul class="why"><li>一般牌型：要<b>牌型一樣、張數一樣</b>，主體點數更大。5 張的順子只能用 5 張的順子壓。</li>'+
   '<li><b>炸彈</b>可以壓任何不是炸彈的牌型；炸彈之間比點數。</li><li><b>王炸</b>最大。</li></ul>'+
   '<p>常見的誤會：四帶二不是炸彈，它只能被更大的四帶二或炸彈壓；三帶一和三帶二是不同牌型，不能互壓。</p>'},
  {id:'1-4',t:'叫分、倍數、春天',q:['score'],html:
   '<p><b>叫分制</b>：三個人輪流叫 1、2、3 分或不叫，叫最高的人當地主；叫 3 分直接當。沒人叫就重發。</p>'+
   '<p><b>搶地主制</b>：第一個想當的人「叫地主」，後面的人可以「搶地主」，每搶一次倍數 ×2；最後搶的人當地主。之後每個人還可以選擇「加倍」。</p>'+
   '<p>結算：每個農民的輸贏 ＝ 叫分（或搶出來的倍數）× 2<sup>炸彈數</sup>（王炸也算）× 春天 2。地主一個人對兩個農民，所以輸贏是<b>兩倍</b>。</p>'+
   '<p><b>春天</b>：地主贏而且農民一張都沒出。<b>反春天</b>：地主只出了第一手就輸了。兩種都再 ×2。</p>'}]},
 {t:'第 2 階　拆牌',ls:[
  {id:'2-1',t:'手數：幾手才出得完',q:['hands'],html:
   '<p>鬥地主比的是誰先出完，所以看一手牌的第一件事是：<b>最少要出幾手</b>。同樣 17 張，拆成 5 手比拆成 9 手好打得多。</p>'+
   '<p>拆牌的順序：</p><ul class="why"><li>先找長的：順子、連對、飛機，一手就少 5 張以上。</li><li>三張可以把一張落單的小牌（或一個小對子）帶走，等於少一手。</li><li>最後剩下的才是單張和對子。</li></ul>'+
   '<p>例：'+H('3456789JJJQ')+' 拆成順子 3–9、三帶一 JJJ+Q，兩手出完；如果讓三張 J 空手出、Q 留著單出，就變成三手。</p>'+
   '<p>牌局裡的教練每一步都會列出「你的牌最省可以拆成幾手」。</p>'},
  {id:'2-2',t:'控制牌：誰拿得回出牌權',q:['count','hands'],html:
   '<p>手數少還不夠，你得<b>輪得到自己領出</b>。能把出牌權搶回來的牌叫控制牌：大王、小王、2、炸彈，還有外面已經沒有牌壓得住的任何一手。</p>'+
   '<p>簡單的算法：手數 − 控制牌數 ≤ 1，這手牌多半出得完。例如 5 手牌裡有大王、2、一手沒人壓得住的長順，等於只剩 2 手要靠別人放行。</p>'+
   '<p>所以小牌要趁有出牌權時先送走，控制牌留到最後；也所以要<b>記牌</b>——外面的大王、2 出完之後，你的 A 就變成控制牌。</p>'}]},
 {t:'第 3 階　叫地主',ls:[
  {id:'3-1',t:'什麼牌可以叫',q:['bid'],html:
   '<p>當地主多 3 張底牌、先出牌，但要一個打兩個。用這個遊戲的引擎模擬 500 手隨機的 17 張牌，每手各打 140 局（三家都照規則式打法），結果：</p>'+
   '<div class="tw"><table><tr><th>手上多一個</th><th class="n">當地主勝率</th></tr><tr><td>大王</td><td class="n">+25%</td></tr><tr><td>小王</td><td class="n">+16%</td></tr>'+
   '<tr><td>炸彈</td><td class="n">+10%</td></tr><tr><td>一張 2</td><td class="n">+8%</td></tr><tr><td>一張 A</td><td class="n">+4%</td></tr><tr><td>拆牌成本少 1</td><td class="n">+4%</td></tr></table></div>'+
   '<p>隨機一手牌硬當地主，平均只有約 44%：一個打兩個本來就吃虧，所以要挑牌。判斷很簡單：<b>數王和 2，再看手數</b>。王和 2 合計三張以上、手數不多，就叫；沒有王、2 只有一張，別叫。</p>'+
   '<p>叫分制裡，勝率過半就把分叫滿（分數越高賺越多，也不會被別人用更高分搶走）；沒把握就不叫，當農民。輪到你叫的時候，教練會用你這手牌實際模擬當地主和當農民的勝率。</p>'+
   '<p class="mute">提醒：這些數字是對規則式打法的電腦算的。對手越會配合，地主越難打，門檻要再高一點。</p>'}]},
 {t:'第 4 階　記牌',ls:[
  {id:'4-1',t:'記大牌',q:['count'],html:
   '<p>不用記全部。先記三樣：<b>兩張王出了沒、2 出了幾張、A 出了幾張</b>。這決定了你手上哪一張是「現在最大的」。</p>'+
   '<p>牌桌下面那一排就是記牌器：每個點數在別人手上還有幾張。數字是 4 的點數有可能是炸彈。</p>'+
   '<p>地主拿的 3 張底牌是公開的，農民要記得：那 3 張沒出現之前一定還在地主手上。</p>'+
   '<p>再進一步是<b>讀牌</b>：對手「不出」也是線索。他連一張小單張都不壓，多半沒有落單的中間牌；他肯用 2 壓一張 9，手上的 2 多半不只一張。教練的「讀牌：對手手上有什麼」會把這些線索換成機率給你看。</p>'},
  {id:'4-2',t:'炸彈機率',q:['bombp'],html:
   '<p>外面某個點數 4 張都沒出現，不代表有炸彈——要 4 張都在同一個人手上才算。</p>'+
   '<p>兩個對手各 17 張時：4 張在同一家的機率約 <b>10%</b>；兩張王在同一家（王炸）約 <b>48%</b>。要看兩家的張數：兩家都少才會低；一家很多、一家很少時反而高（17 張對 4 張約 40%），因為牌幾乎都在多的那家。一個人剩不到 4 張就不可能有炸彈。</p>'+
   '<p>教練的說明裡會列出「外面可能的炸彈」和機率，讓你決定要不要留一手。</p>'}]},
 {t:'第 5 階　地主與農民的打法',ls:[
  {id:'5-1',t:'地主：控場與出牌順序',q:['teamL'],html:
   '<p>地主的節奏：<b>領出 → 送小牌或長牌 → 用控制牌搶回來 → 再領出</b>。</p>'+
   '<ul class="why"><li>先出長牌型和小牌，控制牌留後面。</li><li>壓牌用剛好夠大的那張。</li><li>有農民剩 1 張：不出單張；剩 2 張：小心對子。</li><li>手上只剩「一手沒人壓得住的＋最後一手」，先出沒人壓得住的。</li></ul>'},
  {id:'5-2',t:'農民：上家頂、下家順',q:['teamF'],html:
   '<p>兩個農民是一隊，任何一個先出完就贏。位置決定工作：</p>'+
   '<ul class="why"><li><b>地主的上家</b>（你出完輪到地主）：頂牌。隊友出小牌時你墊高，不讓地主便宜過牌。</li>'+
   '<li><b>地主的下家</b>（地主出完輪到你）：順牌。用剛好夠大的牌跟，把小牌送走。</li>'+
   '<li>隊友出的牌地主不要了，就別壓隊友。</li><li>隊友快出完時，出他接得了的小牌送他走。</li><li>地主快出完時，不計代價擋，炸彈該用就用。</li></ul>'}]},
 {t:'第 6 階　殘局',ls:[
  {id:'6-1',t:'殘局：先算對手',q:['end'],html:
   '<p>牌剩不多時，靠感覺不如靠算。順序：</p><ul class="why"><li>對手剩什麼牌型？哪一手他<b>接不了</b>？</li><li>我哪一手出去<b>沒人壓得住</b>？那一手可以把出牌權留在手上。</li>'+
   '<li>最後一手之前的每一手，都要嘛沒人壓得住，要嘛對手壓了之後我能搶回來。</li></ul>'+
   '<p>常見的陷阱是習慣先出最小的牌。「挑戰」分頁有 300 關殘局，還有求解器可以擺任何兩人殘局，直接算出有沒有必勝走法。</p>'}]}
];
