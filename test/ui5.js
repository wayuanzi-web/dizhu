// 審查回報的回歸測試：存檔、考核防刷、壞存檔、託管、連點、滑動、必輸殘局、檢討花色、版面
const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  const U='file://'+__dirname+'/../dist/index.html', bad=[], ok=(n,c,x)=>{ console.log(c?'ok  ':'FAIL',n,x===undefined?'':JSON.stringify(x)); if(!c) bad.push(n); };
  const mk=async(w,h,init)=>{ const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,deviceScaleFactor:2}); if(init) await c.addInitScript(init); const p=await c.newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); return p; };
  const W=(p,f,ms)=>p.waitForFunction(f,null,{timeout:ms||20000,polling:20});
  // 1 壞存檔
  for(const [k,v] of [['dizhu-hand-1','{"G":{"cards":[[1],[2],[3]],"phase":"play"},"dec":[]}'],['dizhu-learn-1','{"done":null,"puz":null,"wrong":null,"ex":3}'],['dizhu-set-1','{"lv":"x","speed":99,"coach":null}'],['dizhu-stats-1','{"hands":null}']]){
    const p=await mk(390,844,`if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('${k}',${JSON.stringify(v)});}`); await p.goto(U); await p.waitForTimeout(300); let n=0;
    for(const t of ['learn','puz','stats','set','game']){ await p.click('#nav [data-v="'+t+'"]'); if((await p.textContent('#v-'+t)).length>30) n++; }
    ok('壞存檔 '+k,n===5&&!p.errs.length,p.errs); await p.context().close();
  }
  // 2 重新整理不悔棋、考核不能刷、不能換牌
  let p=await mk(390,844); await p.goto(U+'?seed=5'); await p.evaluate(()=>{ SET.speed=1; SET.snd=0; save('dizhu-set-1',SET); startExam(true); });
  await W(p,()=>G.phase==='bid'&&G.turn===0||G.phase==='play'); 
  let a=await p.evaluate(()=>{ if(G.phase==='bid') humanBid(0); return {seed:G.seed,log:G.bid.log.length,n:LP.ex.n}; });
  await p.goto(U); await p.waitForTimeout(200);
  let c=await p.evaluate(()=>({seed:G.seed,log:G.bid.log.length,n:LP.ex.n,exam:G.exam})); ok('重整後接同一局、不重複計分',c.seed===a.seed&&c.log>=a.log&&c.n===a.n&&c.exam===1,[a,c]);
  await p.evaluate(()=>startHand()); await p.evaluate(()=>startExam(false)); ok('離開考核再回來是同一局',await p.evaluate(s=>G.seed===s&&G.exam===1,a.seed));
  await p.evaluate(()=>{ startExam(false); }); ok('考核中不能換牌',await p.evaluate(s=>G.seed===s,a.seed));
  // 3 出牌後立刻重整
  await p.goto(U+'?seed=5'); await p.evaluate(()=>{ SET.speed=1; SET.autopass=false; save('dizhu-set-1',SET); });
  for(let i=0;i<40&&await p.evaluate(()=>!(G.phase==='play'&&G.turn===0));i++){ await p.evaluate(()=>{ if(G.phase==='bid'&&G.turn===0) humanBid(3>G.bid.hi?3:0); }); await p.waitForTimeout(300); }
  const h1=await p.evaluate(()=>{ humanPlay(idsForMove(G,0,UI.coach.cands[0])); return G.hist.length; }); await p.goto(U); ok('出牌後重整不悔棋',await p.evaluate(()=>G.hist.length)>=h1);
  // 4 搶地主：託管會自己加倍並打完；關掉託管不再代打
  await p.evaluate(()=>{ SET.speed=4; SET.mode='rob'; SET.auto=true; SET.autopass=true; startHand(3); }); let done=true; try{ await W(p,()=>G.phase==='over',60000); }catch(e){ done=false; } ok('託管打完搶地主局（含加倍）',done,await p.evaluate(()=>[G.phase,UI.dec.map(d=>d.kind).join()]));
  await p.evaluate(()=>{ SET.auto=false; SET.autopass=false; SET.mode='score'; startHand(5); }); await W(p,()=>G.turn===0&&UI.coach&&UI.coach.done); const l0=await p.evaluate(()=>{ const t=()=>document.querySelector('[data-tog="auto"]').click(); t(); t(); return G.bid.log.length+G.hist.length; }); await p.waitForTimeout(900); ok('託管開了又關不代打',await p.evaluate(()=>G.bid.log.length+G.hist.length)===l0);
  // 5 從設定頁開託管
  await p.click('#nav [data-v="set"]'); await p.click('[data-set="auto"][data-val="true"]'); await p.click('#nav [data-v="game"]'); await p.waitForTimeout(900); ok('設定頁開託管會動',await p.evaluate(()=>G.bid.log.length+G.hist.length)>l0); await p.evaluate(()=>{ SET.auto=false; });
  // 6 快速滑動選牌（只給 4 個點）
  await p.evaluate(()=>startHand(5)); await W(p,()=>G.phase!=='bid'||G.turn===0); await p.waitForTimeout(700);
  const box=await p.evaluate(()=>{ const r=document.querySelector('#hand .row').children, a=r[0].getBoundingClientRect(), z=r[r.length-1].getBoundingClientRect(); return {x0:a.left+6,x1:z.left+10,y:a.top+30,n:r.length}; });
  await p.mouse.move(box.x0,box.y); await p.mouse.down(); await p.mouse.move(box.x1,box.y,{steps:3}); await p.mouse.up(); const got=await p.evaluate(()=>document.querySelectorAll('#hand .cd.sel').length); ok('快速滑動不漏牌',got===box.n,[got,box.n]);
  await p.evaluate(()=>{ UI.sel={}; renderHand(); document.querySelector('#hand .cd').focus(); }); await p.keyboard.press('Enter'); ok('鍵盤可選牌',await p.evaluate(()=>document.querySelectorAll('#hand .cd[aria-pressed="true"]').length)===1);
  // 7 必輸殘局不亂說
  for(const code of ['p-34677789JQKKAA-3344566678QKXD','p-345689TTTJKK22-44677889TJQQAX']){ await p.evaluate(x=>{ const q=parsePz(x); pzLoad(q.a,q.b,-1); showView('puz'); },code); const t=await p.textContent('#v-puz'); ok('算不完就說算不完',/不能判斷/.test(t)&&!/你有必勝走法/.test(t)); }
  ok('代碼尾巴亂打會擋',await p.evaluate(()=>parsePz('p-345-678zzz')===null&&!!parsePz('p-345-678')));
  // 8 檢討花色 = 真的牌；Esc 關閉
  await p.evaluate(()=>{ showView('game'); SET.auto=true; SET.speed=4; startHand(9); }); await W(p,()=>G.phase==='over',60000); await p.evaluate(()=>{ SET.auto=false; openModal(reviewHTML()); });
  ok('檢討用真的花色',await p.evaluate(()=>{ const x=[...document.querySelectorAll('.dcard')][0].querySelectorAll('.qcards .cd'); return [...x].map(e=>+e.dataset.id).sort().join()===G.deal0[0].slice().sort().join(); }));
  await p.keyboard.press('Escape'); ok('Esc 關檢討',await p.evaluate(()=>!document.getElementById('modal').classList.contains('on')));
  // 9 版面
  for(const [w,h] of [[390,844],[375,667],[320,568]]){ const q=await mk(w,h); await q.goto(U+'?seed=5'); await q.evaluate(()=>{ SET.speed=4; SET.snd=0; SET.mode='rob'; startHand(3); });
    for(let i=0;i<80&&await q.evaluate(()=>!(G.phase==='play'&&G.turn===0&&UI.coach&&UI.coach.done));i++){ await q.evaluate(()=>{ if(G.phase==='bid'&&G.turn===0) humanBid(1); else if(G.phase==='double') humanDouble(1); }); await q.waitForTimeout(150); }
    const r=await q.evaluate(()=>{ const y=s=>Math.round(document.querySelector(s).getBoundingClientRect().bottom); return {ctrl:y('#ctrl'),coach:y('#cline'),togs:y('#togs'),sw:document.documentElement.scrollWidth,who:[...document.querySelectorAll('.who')].map(e=>Math.round(e.getBoundingClientRect().height))}; });
    ok('版面 '+w,r.ctrl<=h&&r.sw<=w&&r.who.every(x=>x<34)&&!q.errs.length,r); await q.screenshot({path:'/tmp/l'+w+'.png'}); await q.context().close(); }
  ok('沒有頁面錯誤',!p.errs.length,p.errs); console.log(bad.length?'失敗 '+bad.join('、'):'全部通過'); await b.close(); process.exit(bad.length?1:0);
})();
