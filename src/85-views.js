'use strict';
/* ===== 85-views：課程、殘局、統計、設定、啟動 ===== */
var LP=load('dizhu-learn-1',{done:{},puz:{},wrong:[],ex:null,exHand:null,exam:0,day:{},dayHand:null});
var LV={mode:'list'}, PZ={mode:'list',side:0,ea:zero15(),eb:zero15()};
function allLessons(){ var o=[]; STAGES.forEach(function(s){ s.ls.forEach(function(l){ o.push(l); }); }); return o; }
function lessonById(id){ return allLessons().filter(function(l){ return l.id===id; })[0]; }

/* 錯題本：答錯就收，複習答對兩次才拿掉，最多 60 題 */
function wrongAdd(q){
  if(LP.wrong.some(function(x){ return x.q===q.q; })) return;
  LP.wrong.push({q:q.q,opts:q.opts,ans:q.ans,exp:q.exp,ok:0}); if(LP.wrong.length>60) LP.wrong.shift();
}
function answered(q,a){
  var w=LP.wrong.filter(function(x){ return x.q===q.q; })[0];
  if(a!==q.ans){ if(w) w.ok=0; else wrongAdd(q); }
  else if(w&&LV.rev){ w.ok++; LP.wrong.splice(LP.wrong.indexOf(w),1); if(w.ok<2) LP.wrong.push(w); }
  save('dizhu-learn-1',LP);
}

/* ---------- 課程 ---------- */
function renderLearn(){
  var el=$('v-learn'), h='', L=LV.lesson, i;
  if(LV.mode==='list'){
    var all=allLessons(), dn=all.filter(function(l){ return LP.done[l.id]; }).length, nxt=all.filter(function(l){ return !LP.done[l.id]; })[0];
    h+='<h2>大師之路</h2><p class="mute">六階 '+all.length+' 課，從規則到殘局。每課先講解，再考 6 題（答對 5 題過關）；題目每次重新產生，答案由引擎算。已通過 '+dn+'／'+all.length+' 課。</p>';
    if(nxt) h+='<button class="btn pri" data-lesson="'+nxt.id+'" style="width:100%">繼續：'+nxt.id+' '+nxt.t+'</button>';
    var X=LP.ex, run=X&&X.n<EX_NEED;
    h+='<h3>練習與考核</h3><button class="lesson" data-lv="rev"'+(LP.wrong.length?'':' disabled style="opacity:.5"')+'><span class="no">錯題</span><span>錯題本：答錯的題目再考，答對兩次才拿掉</span><span class="st">'+LP.wrong.length+' 題</span></button>'+
       '<button class="lesson'+(LP.exam>=EX_PASS?' done':'')+'" data-lv="exam"><span class="no">考核</span><span>實戰考核：對高手電腦，教練全關，評 '+EX_NEED+' 個決定</span><span class="st">'+(run&&X.n?'進行中 '+X.n+'／'+EX_NEED:LP.exam?'最好 '+pct(LP.exam):'還沒考')+'</span></button>';
    STAGES.forEach(function(s){
      h+='<h3>'+s.t+'</h3>';
      s.ls.forEach(function(l){ var d=LP.done[l.id]; h+='<button class="lesson'+(d?' done':'')+'" data-lesson="'+l.id+'"><span class="no">'+l.id+'</span><span>'+l.t+'</span><span class="st">'+(d?'已通過 '+d+'／6':'還沒通過')+'</span></button>'; });
    });
  } else if(LV.mode==='read'){
    h+='<button class="btn sm" data-lv="list">← 課程表</button><h2>'+L.id+'　'+L.t+'</h2><div class="box">'+glossify(L.html)+'</div>'+
       '<button class="btn pri" data-lv="quiz" style="width:100%">開始測驗（6 題，答對 5 題過關）</button>';
  } else if(LV.mode==='quiz'){
    var q=LV.quiz[LV.qi], a=LV.ans[LV.qi];
    h+='<button class="btn sm" data-lv="'+(LV.rev?'list">← 課程表':'read">← 回講解')+'</button><p class="mute">'+L.id+' '+L.t+'　第 '+(LV.qi+1)+'／'+LV.quiz.length+' 題</p><div class="box">'+q.q+'</div>';
    q.opts.forEach(function(o,j){ h+='<button class="opt'+(a!==undefined?(j===q.ans?' right':(j===a?' wrong':'')):'')+'" data-ans="'+j+'"'+(a!==undefined?' disabled':'')+'>'+o+'</button>'; });
    if(a!==undefined){
      h+='<div class="box"><b class="'+(a===q.ans?'goodc':'badc')+'">'+(a===q.ans?'答對了。':'答錯了。')+'</b> '+q.exp+'</div>';
      h+='<div id="ctrlq" style="display:flex;gap:8px">'+(LV.qi>0?'<button class="btn" data-lv="prev">上一題</button>':'')+'<button class="btn pri" data-lv="next">'+(LV.qi<LV.quiz.length-1?'下一題':'看成績')+'</button></div>';
    } else if(LV.qi>0) h+='<button class="btn sm" data-lv="prev">上一題</button>';
  } else if(LV.mode==='result'){
    var right=0; LV.quiz.forEach(function(q,j){ if(LV.ans[j]===q.ans) right++; });
    var pass=LV.rev||right>=5, all2=allLessons(), k=all2.indexOf(L), nx=all2[k+1];
    h+='<h2>'+L.id+'　'+L.t+'</h2><div class="box"><div class="big '+(pass?'goodc':'badc')+'" style="font-family:var(--disp);font-size:22px">'+right+'／'+LV.quiz.length+'　'+(LV.rev?'錯題本還有 '+LP.wrong.length+' 題':pass?'過關':'還差一點')+'</div></div>';
    h+='<div style="display:flex;gap:8px;flex-wrap:wrap">'+(pass&&nx&&!LV.rev?'<button class="btn pri" data-lesson="'+nx.id+'">下一課：'+nx.id+'</button>':'')+
       (LV.rev?(LP.wrong.length?'<button class="btn pri" data-lv="rev">再複習一輪</button>':''):'<button class="btn" data-lv="quiz">再考一次</button>')+'<button class="btn" data-lv="list">課程表</button></div><h3>逐題看解釋</h3>';
    LV.quiz.forEach(function(q,j){
      h+='<div class="dcard"><div class="hd"><span class="pill '+(LV.ans[j]===q.ans?'ok':'bad')+'">'+(LV.ans[j]===q.ans?'✓':'✗')+'</span><span>第 '+(j+1)+' 題</span></div><div>'+q.q+'</div>'+
         '<div>你答：<b>'+q.opts[LV.ans[j]]+'</b>　正解：<b>'+q.opts[q.ans]+'</b></div><div class="mute">'+q.exp+'</div></div>';
    });
  }
  el.innerHTML=h;
}
function learnClick(e){
  var b=e.target.closest('button'); if(!b||b.classList.contains('g')) return;
  if(b.dataset.lesson){ LV={mode:'read',lesson:lessonById(b.dataset.lesson)}; }
  else if(b.dataset.ans!==undefined){ if(LV.ans[LV.qi]===undefined){ LV.ans[LV.qi]=+b.dataset.ans; answered(LV.quiz[LV.qi],+b.dataset.ans); } }
  else if(b.dataset.lv){
    var k=b.dataset.lv;
    if(k==='exam'){ startExam(false); showView('game'); return; }
    if(k==='rev'){ LV={mode:'quiz',rev:1,lesson:{id:'錯題本',t:'複習'},quiz:LP.wrong.slice(0,10),qi:0,ans:[]}; }
    else if(k==='list'||k==='read') LV.mode=k;
    else if(k==='quiz'){ LV.mode='quiz'; LV.quiz=makeQuiz(LV.lesson.q,6,(Date.now()^(Math.random()*1e9))>>>0); LV.qi=0; LV.ans=[]; }
    else if(k==='prev') LV.qi--;
    else if(k==='next'){
      if(LV.qi<LV.quiz.length-1) LV.qi++;
      else {
        var right=0; LV.quiz.forEach(function(q,j){ if(LV.ans[j]===q.ans) right++; });
        if(!LV.rev&&right>=5){ LP.done[LV.lesson.id]=Math.max(LP.done[LV.lesson.id]||0,right); save('dizhu-learn-1',LP); }
        LV.mode='result';
      }
    }
  } else return;
  renderLearn(); window.scrollTo(0,0);
}

/* ---------- 殘局 ---------- */
function pzCode(a,b){ return 'p-'+codeOf(a)+'-'+codeOf(b); }
function pzLoad(a,b,idx){
  PZ.mode='play'; PZ.idx=idx; PZ.a0=a.slice(); PZ.b0=b.slice();
  PZ.sv=new Solver(900000); PZ.sel={}; pzReset();
}
/* 上一個局面算不完時，換一個新的再試（牌少了多半就算得完）；算不完的結果一律不採用 */
function pzFresh(){ if(PZ.sv.over) PZ.sv=new Solver(250000); return PZ.sv; }
function pzLoses(mv){ var r=pzFresh().win(PZ.b,PZ.a,mv); return r&&!PZ.sv.over; }
function pzReset(){ PZ.a=PZ.a0.slice(); PZ.b=PZ.b0.slice(); PZ.last=null; PZ.log=[]; PZ.undo=[]; PZ.over=''; PZ.sel={}; PZ.lost=false; PZ.verdict=pzFresh().win(PZ.a,PZ.b,null); if(PZ.sv.over) PZ.verdict=null; }
function pzMine(){ return idsOfRanks(listOf(PZ.a).sort(function(x,y){ return y-x; })); }
function pzOppMove(){
  /* 對手回應，直到輪回你 */
  var mv=pzFresh().reply(PZ.b,PZ.a,PZ.last);
  PZ.log.push('對手：'+mvName(mv));
  if(mv.t){
    PZ.b=sub(PZ.b,mv); PZ.last=mv;
    if(!cntN(PZ.b)){ PZ.over='lose'; return; }
  } else PZ.last=null;
}
function pzPlay(mv){
  PZ.undo.push({a:PZ.a.slice(),b:PZ.b.slice(),last:PZ.last,log:PZ.log.slice(),lost:PZ.lost});
  PZ.log.push('你：'+mvName(mv)); PZ.sel={};
  if(mv.t){
    PZ.a=sub(PZ.a,mv);
    if(!cntN(PZ.a)){ PZ.over='win'; if(PZ.idx>=0&&PZ.undo.every(function(){return true;})){ LP.puz[PZ.idx]=1; save('dizhu-learn-1',LP); } return; }
    if(pzLoses(mv)) PZ.lost=true;
    PZ.last=mv; pzOppMove();
  } else {
    if(pzLoses(null)) PZ.lost=true;
    PZ.last=null; pzOppMove();
  }
}
function chipsH(c,side){
  var l=listOf(c).sort(function(x,y){ return y-x; });
  return l.length?l.map(function(r){ return '<button class="chip" data-rm="'+side+':'+r+'">'+RN[r]+' ✕</button>'; }).join(' '):'<span class="mute">（還沒放牌）</span>';
}
function pzLevel(i){ return +PUZZLES[i].split('|')[2]; }
function pzTitle(i){ var k=0, j; for(j=0;j<=i;j++) if(pzLevel(j)===pzLevel(i)) k++; return ['初級','中級','高級'][pzLevel(i)]+' 第 '+k+' 關'; }
function pzNext(i){ var j; for(j=i+1;j<PUZZLES.length;j++) if(pzLevel(j)===pzLevel(i)&&!LP.puz[j]) return j; for(j=0;j<PUZZLES.length;j++) if(!LP.puz[j]) return j; return -1; }
function renderPuz(){
  var el=$('v-puz'), h='', i;
  if(PZ.mode==='list'){
    var dn=Object.keys(LP.puz).length;
    var tk=dayKey(), td=LP.day[tk], dk=Object.keys(LP.day).sort(), run=0, t=new Date(); t.setHours(12,0,0,0);
    if(td===undefined) t.setDate(t.getDate()-1);
    while(LP.day[t.getFullYear()+'-'+('0'+(t.getMonth()+1)).slice(-2)+'-'+('0'+t.getDate()).slice(-2)]!==undefined){ run++; t.setDate(t.getDate()-1); }
    h+='<h2>每日一局</h2><div class="box"><p style="margin-top:0">同一天，每個人拿到同一副牌、對手都是高手電腦。一天只記第一次的結果。</p>'+
       (td===undefined?'<button class="btn pri" id="dayGo" style="width:100%">打今天的牌（'+tk.slice(5).replace('-','/')+'）</button>':'<p>今天（'+tk.slice(5).replace('-','/')+'）：<b class="'+(td>0?'goodc':'badc')+'">'+(td>0?'贏 ':'輸 ')+Math.abs(td)+' 分</b>，明天再來。</p>')+
       (dk.length?'<p class="mute">連續 '+run+' 天・最近：'+dk.slice(-7).map(function(k){ return k.slice(5).replace('-','/')+' '+(LP.day[k]>0?'+':'')+LP.day[k]; }).join('、')+'</p>':'')+'</div>';
    h+='<h2>殘局闖關</h2><p class="mute">兩邊的牌都攤開，你先出，對手用求解器的最佳應法防守。每一關都只有一種領出必勝，而且照習慣先出最小的牌會輸。已過 '+dn+'／'+PUZZLES.length+' 關。</p>';
    ['初級','中級','高級'].forEach(function(nm,l){
      var ix=[], dl=0; for(i=0;i<PUZZLES.length;i++) if(pzLevel(i)===l){ ix.push(i); if(LP.puz[i]) dl++; }
      h+=det('pzl'+l,nm+'　'+dl+'／'+ix.length,'<div class="grid">'+ix.map(function(i,k){ return '<button class="lv'+(LP.puz[i]?' done':'')+'" data-pz="'+i+'">'+(k+1)+'</button>'; }).join('')+'</div>',l===0);
    });
    h+='<h2>殘局工作室</h2><p class="mute">自己擺兩人殘局（你先出），求解器直接算有沒有必勝走法，也可以打打看。每邊建議 10 張以內。</p>';
    h+='<div class="box"><div class="seg" style="display:inline-flex"><button data-side="0" class="'+(PZ.side===0?'on':'')+'">放到你這邊</button><button data-side="1" class="'+(PZ.side===1?'on':'')+'">放到對手那邊</button></div>'+
       '<div class="pick">'+RN.map(function(n,r){ return '<button data-add="'+r+'">'+(r>=13?n[0]+'王':n)+'</button>'; }).join('')+'</div>'+
       '<div>你：'+chipsH(PZ.ea,0)+'</div><div style="margin-top:6px">對手：'+chipsH(PZ.eb,1)+'</div>'+
       '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn pri" id="pzSolve">求解並開打</button><button class="btn" id="pzClear">清空</button></div></div>';
    h+='<div class="box"><label for="pzCodeIn">殘局代碼（貼上別人給的，或複製這一局分享）</label><input type="text" id="pzCodeIn" value="'+(cntN(PZ.ea)||cntN(PZ.eb)?pzCode(PZ.ea,PZ.eb):'')+'" placeholder="例：p-499TQQ-8TTX" autocomplete="off">'+
       '<div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" id="pzCodeLoad">載入代碼</button><button class="btn sm" id="pzCodeCopy">複製代碼</button></div>'+
       '<p class="mute" style="font-size:12px">代碼寫法：p-你的牌-對手的牌；T＝10、X＝小王、D＝大王。</p></div>';
  } else {
    var mine=pzMine(), title=PZ.idx>=0?pzTitle(PZ.idx):'自訂殘局';
    h+='<button class="btn sm" id="pzBack">← 殘局列表</button><h2>'+title+'</h2>';
    h+='<div class="box"><div class="mute">對手（'+cntN(PZ.b)+' 張）</div><div class="qcards">'+(cntN(PZ.b)?rowH(listOf(PZ.b),true):'出完了')+'</div>'+
       '<div class="mute">'+(PZ.last?'對手出了 <b style="color:var(--ink)">'+mvName(PZ.last)+'</b>，你要壓過或不出':'輪到你領出')+'</div></div>';
    h+='<div id="pzHand" class="row wrap" style="gap:4px;margin:14px 0 6px">'+mine.map(function(id,j){ return cardHTML(id,PZ.sel[j]?'sel':'','button').replace('data-id=','data-j="'+j+'" data-id='); }).join('')+'</div>';
    if(PZ.over) h+='<div class="box"><b class="'+(PZ.over==='win'?'goodc':'badc')+'" style="font-family:var(--disp);font-size:20px">'+(PZ.over==='win'?'過關':'對手先出完了')+'</b></div>';
    else if(PZ.lost) h+='<p class="warnc">剛才那一步之後，對手已經有必勝的應法。可以悔一步再想，或繼續打看看他怎麼贏。</p>';
    else if(PZ.sv.over||PZ.verdict===null&&!PZ.undo.length) h+='<p class="warnc">牌太多，算不完，不能判斷誰有必勝走法。可以照打，牌少一點後會再算；想要確定的答案，請把每邊減到 10 張以內。</p>';
    else h+='<p class="mute">'+(PZ.undo.length?'目前你有必勝走法。':(PZ.verdict?'求解結果：你有必勝走法。':'求解結果：對手防守正確的話你沒有必勝走法。'))+'</p>';
    h+='<div style="display:flex;gap:8px;flex-wrap:wrap">';
    if(!PZ.over) h+='<button class="btn" id="pzPass"'+(PZ.last?'':' disabled')+'>不出</button><button class="btn pri" id="pzGo">出牌</button>';
    if(PZ.over==='win'&&PZ.idx>=0&&pzNext(PZ.idx)>=0) h+='<button class="btn pri" data-pz="'+pzNext(PZ.idx)+'">下一關</button>';
    h+='</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn sm" id="pzUndo"'+(PZ.undo.length?'':' disabled')+'>悔一步</button><button class="btn sm" id="pzRe">重來</button>'+
       (PZ.over?'':'<button class="btn sm" id="pzAns">看正解</button>')+'<button class="btn sm" id="pzShare">複製這一關的代碼</button></div>';
    if(PZ.log.length) h+='<div class="box" id="log">'+PZ.log.map(esc).join('　→　')+'</div>';
  }
  el.innerHTML=h;
}
function copyText(t){ try{ navigator.clipboard.writeText(t).then(function(){ toast('已複製：'+t); },function(){ toast('複製失敗，請手動選取：'+t); }); }catch(e){ toast('請手動複製：'+t); } }
function parsePz(s){
  var m=/p-([0-9TJQKAXDtjqkaxd]+)-([0-9TJQKAXDtjqkaxd]+)(?![0-9A-Za-z])/.exec(String(s).replace(/10/g,'T'));
  if(!m) return null;
  var a=parseCode(m[1]), b=parseCode(m[2]), i;
  for(i=0;i<15;i++) if(a[i]+b[i]>(i>=13?1:4)) return null;
  return {a:a,b:b};
}
function puzClick(e){
  var b=e.target.closest('button'); if(!b) return;
  var d=b.dataset, i;
  if(b.id==='dayGo'){ if(startDaily()) showView('game'); return; }
  if(d.pz!==undefined){ i=+d.pz; var p=PUZZLES[i].split('|'); pzLoad(parseCode(p[0]),parseCode(p[1]),i); }
  else if(d.side!==undefined) PZ.side=+d.side;
  else if(d.add!==undefined){
    var r=+d.add, c=PZ.side?PZ.eb:PZ.ea;
    if(PZ.ea[r]+PZ.eb[r]>=(r>=13?1:4)){ toast(RN[r]+' 已經放滿了'); return; }
    if(cntN(c)>=14){ toast('一邊最多 14 張'); return; }
    c[r]++;
  }
  else if(d.rm){ var x=d.rm.split(':'); (x[0]==='1'?PZ.eb:PZ.ea)[+x[1]]--; }
  else if(d.j!==undefined){ if(PZ.over) return; i=+d.j; if(PZ.sel[i]) delete PZ.sel[i]; else PZ.sel[i]=1; }
  else switch(b.id){
    case 'pzSolve':
      if(!cntN(PZ.ea)||!cntN(PZ.eb)){ toast('兩邊都要放牌'); return; }
      pzLoad(PZ.ea,PZ.eb,-1); break;
    case 'pzClear': PZ.ea=zero15(); PZ.eb=zero15(); break;
    case 'pzCodeLoad': var q=parsePz($('pzCodeIn').value); if(!q){ toast('代碼看不懂，或同一點數超過張數'); return; } PZ.ea=q.a; PZ.eb=q.b; pzLoad(q.a,q.b,-1); break;
    case 'pzCodeCopy': if(!cntN(PZ.ea)){ toast('先擺牌'); return; } copyText(pzCode(PZ.ea,PZ.eb)); return;
    case 'pzShare': copyText(pzCode(PZ.a0,PZ.b0)); return;
    case 'pzBack': PZ.mode='list'; break;
    case 'pzRe': pzReset(); break;
    case 'pzUndo': var u=PZ.undo.pop(); if(u){ PZ.a=u.a; PZ.b=u.b; PZ.last=u.last; PZ.log=u.log; PZ.lost=u.lost; PZ.over=''; PZ.sel={}; } break;
    case 'pzPass': pzPlay(PASS); break;
    case 'pzAns':
      var w=pzFresh().winning(PZ.a,PZ.b,PZ.last);
      if(PZ.sv.over){ toast('牌太多，這個局面算不出正解'); return; }
      if(!w.length){ toast('這個局面已經沒有必勝走法，悔一步或重來'); return; }
      w.sort(function(x,y){ return (y.t?1:0)-(x.t?1:0); });
      if(!w[0].t){ toast('正解：不出（按「不出」）'); PZ.sel={}; PZ.hintPass=1; break; }
      toast('正解：'+mvName(w[0]));
      var rs=listOf(PZ.a).sort(function(x,y){ return y-x; }), need=w[0].c.slice(); PZ.sel={};
      rs.forEach(function(r,j){ var k=need.indexOf(r); if(k>=0){ need.splice(k,1); PZ.sel[j]=1; } });
      break;
    case 'pzGo':
      var rs2=listOf(PZ.a).sort(function(x,y){ return y-x; }).filter(function(_,j){ return PZ.sel[j]; });
      if(!rs2.length){ toast('先選牌'); return; }
      var ints=classify(rs2), mv=null;
      if(!ints.length){ toast('這幾張不是合法牌型'); return; }
      if(!PZ.last) mv=ints[0]; else for(i=0;i<ints.length;i++) if(canBeat(ints[i],PZ.last)){ mv=ints[i]; break; }
      if(!mv){ toast(whyNot(rs2,PZ.last)); return; }
      pzPlay(mv); break;
    default: return;
  }
  renderPuz();
}

/* ---------- 統計 ---------- */
function renderStats(){
  var r=function(a,b){ return b?pct(a/b):'–'; }, dn=ST.ok+ST.warn+ST.bad;
  var h='<h2>統計</h2><div class="tiles">'+
    '<div class="tile"><b>'+ST.hands+'</b><span>局數</span></div><div class="tile"><b>'+r(ST.win,ST.hands)+'</b><span>勝率</span></div>'+
    '<div class="tile"><b>'+(ST.score>0?'+':'')+ST.score+'</b><span>總分</span></div><div class="tile"><b>'+ST.best+'</b><span>最長連勝</span></div>'+
    '<div class="tile"><b>'+r(ST.landW,ST.landN)+'</b><span>當地主勝率（'+ST.landN+' 局）</span></div><div class="tile"><b>'+r(ST.farmW,ST.farmN)+'</b><span>當農民勝率（'+ST.farmN+' 局）</span></div>'+
    '<div class="tile"><b>'+ST.bombs+'</b><span>炸彈、王炸</span></div><div class="tile"><b>'+ST.spring+'</b><span>春天、反春天</span></div></div>';
  h+='<h3>教練評分</h3><div class="tiles"><div class="tile"><b class="goodc">'+r(ST.ok,dn)+'</b><span>✓ 好（'+ST.ok+'）</span></div><div class="tile"><b class="warnc">'+r(ST.warn,dn)+'</b><span>△ 小失誤（'+ST.warn+'）</span></div>'+
     '<div class="tile"><b class="badc">'+r(ST.bad,dn)+'</b><span>✗ 失誤（'+ST.bad+'）</span></div><div class="tile"><b>'+r(ST.bidOk,ST.bidN)+'</b><span>叫地主跟教練一樣</span></div></div>';
  h+='<h3>學習</h3><p>課程通過 '+Object.keys(LP.done).length+'／'+allLessons().length+' 課；殘局過 '+Object.keys(LP.puz).length+'／'+PUZZLES.length+' 關；錯題本 '+LP.wrong.length+' 題；實戰考核'+(LP.exam?'最好 '+pct(LP.exam):'還沒考')+'。</p>';
  h+='<p class="mute">紀錄只存在這台裝置的瀏覽器裡。</p><button class="btn sm" id="stClear">清除牌局統計</button>';
  $('v-stats').innerHTML=h;
}

/* ---------- 設定 ---------- */
function segH(key,opts){ return '<div class="seg">'+opts.map(function(o){ return '<button data-set="'+key+'" data-val="'+o[0]+'" class="'+(String(SET[key])===String(o[0])?'on':'')+'">'+o[1]+'</button>'; }).join('')+'</div>'; }
function renderSet(){
  var row=function(lab,sm,ctl){ return '<div class="setrow"><div class="lab">'+lab+(sm?'<small>'+sm+'</small>':'')+'</div>'+ctl+'</div>'; };
  var oo=[[true,'開'],[false,'關']];
  $('v-set').innerHTML='<h2>設定</h2>'+
    row('玩法','下一局生效。叫分制：1–3 分；搶地主制：每搶一次 ×2，另可加倍。',segH('mode',[['score','叫分制'],['rob','搶地主制']]))+
    row('不洗牌','牌只切不洗、一疊一疊發，炸彈和長順變多。下一局生效。',segH('ns',oo))+
    row('癩子','翻底牌後隨機定一個點數，那四張可以當任何非王的牌。大小：王炸、純癩子炸、硬炸、軟炸，都是 ×2。大師沒學過，會改用模擬。下一局生效。',segH('lz',oo))+
    row('明牌','地主出第一張牌前可以攤牌：這一局 ×2，但農民看得到牌。普通以上的電腦農民會利用這個資訊。下一局生效。',segH('open',oo))+
    row('對手等級','新手不拆牌不配合；普通照規則式打法；高手當地主時用模擬選牌，當農民時用大師教出來的小網路；大師是公開的強 AI（DouZero）。下一局生效。',segH('lv',[[1,'新手'],[2,'普通'],[3,'高手'],[4,'大師']]))+
    '<p class="mute netp" style="font-size:12px">'+netText()+'</p>'+
    row('聲音','報牌用手機內建的語音念出牌型。',segH('snd',[[0,'靜音'],[1,'音效'],[2,'音效＋報牌']]))+
    row('速度','',segH('speed',[[1,'慢'],[2,'中'],[3,'快'],[4,'超快']]))+
    row('教練','大師：DouZero 估的勝率，最強。冠軍：用模擬算每種出法的勝率。穩健：只照規則式打法建議。關掉後仍會在背景評分，打完可以檢討。',segH('coach',[['master','大師'],['champ','冠軍'],['solid','穩健'],['off','關']]))+
    row('偷看對手的牌','練習用。',segH('peek',oo))+
    row('記牌器','每個點數別人手上還有幾張。',segH('counter',oo))+
    row('壓不過時自動不出','',segH('autopass',oo))+
    row('託管','輪到你時自動照教練出。',segH('auto',oo))+
    '<div style="margin-top:12px"><button class="btn pri" id="setNew" style="width:100%">用現在的設定開新的一局</button></div>'+
    '<p class="mute" style="margin-top:14px">地主軍師 1.2。規則：一副牌三人、順子最大到 A、四帶二不算炸彈、炸彈與王炸各 ×2、春天與反春天 ×2。全部在你的瀏覽器裡計算，不會把牌局傳出去；只會下載標題字型，和選「大師」時的模型。大師使用 DouZero（kwai/DouZero，Apache-2.0 授權）的官方權重。</p>';
}
function setClick(e){
  var b=e.target.closest('button'); if(!b) return;
  if(b.dataset.set){
    var k=b.dataset.set, v=b.dataset.val;
    SET[k]=v==='true'?true:v==='false'?false:(/^\d+$/.test(v)?+v:v);
    save('dizhu-set-1',SET); if((k==='lv'||k==='coach')&&wantNet()&&!netReady()){ needNet(); } renderSet();
  } else if(b.id==='setNew'){ startHand(); showView('game'); }
}

/* ---------- 導覽與啟動 ---------- */
function showView(v){
  UI.view=v;
  ['game','learn','puz','stats','set'].forEach(function(x){ $('v-'+x).classList.toggle('on',x===v); });
  Array.prototype.forEach.call($('nav').children,function(b){ b.classList.toggle('on',b.dataset.v===v); });
  if(v==='learn') renderLearn(); else if(v==='puz') renderPuz(); else if(v==='stats') renderStats(); else if(v==='set') renderSet(); else if(G){ render(); scheduleAuto(); }
  window.scrollTo(0,0);
}
function boot(saved){
  bindGame();
  $('nav').addEventListener('click',function(e){ var b=e.target.closest('button'); if(b) showView(b.dataset.v); });
  $('v-learn').addEventListener('click',learnClick);
  $('v-puz').addEventListener('click',puzClick);
  $('v-set').addEventListener('click',setClick);
  $('v-stats').addEventListener('click',function(e){
    var b=e.target.closest('#stClear'); if(!b) return;
    if(b.dataset.sure){ ['hands','win','landN','landW','farmN','farmW','score','bombs','spring','streak','best','ok','warn','bad','bidOk','bidN'].forEach(function(k){ ST[k]=0; }); save('dizhu-stats-1',ST); renderStats(); }
    else { b.dataset.sure=1; b.textContent='再按一次確定清除'; }
  });
  needNet(true);
  var hp=parsePz(location.hash);
  var sv=(saved&&saved.G)?saved:load('dizhu-hand-1',{G:null,dec:[]});
  var m=/[?&]seed=(\d+)/.exec(location.search);
  if(m||!sv.G||!sv.G.cards||!sv.G.phase||!resumeHand(sv)) { G=null; startHand(m?+m[1]:0); }
  if(hp){ PZ.ea=hp.a; PZ.eb=hp.b; pzLoad(hp.a,hp.b,-1); showView('puz'); }
}
(function(){
  var hot=window.claude&&window.claude.hot;
  if(hot&&hot.snapshot) try{ hot.snapshot(function(){ return {G:G,dec:UI.dec}; }); }catch(e){}
  if(hot&&hot.ready) hot.ready(function(d){ boot(d||{}); }); else boot((hot&&hot.data)||{});
})();
