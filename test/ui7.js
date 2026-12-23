// 明牌、每日一局、分級殘局
const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}), p=await (await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage(), bad=[], ok=(n,x,d)=>{ console.log(x?'ok  ':'FAIL',n,d===undefined?'':JSON.stringify(d)); if(!x) bad.push(n); }; p.on('pageerror',e=>bad.push(e.message));
  const W=(f,a,ms)=>p.waitForFunction(f,a,{timeout:ms||60000,polling:30}), U='file://'+__dirname+'/../dist/index.html';
  await p.goto(U); await p.evaluate(()=>{ SET.snd=0; SET.speed=4; SET.lv=3; save('dizhu-set-1',SET); });
  // 明牌：我當地主
  await p.evaluate(()=>{ SET.open=true; for(let s=1;s<999;s++){ const g=newGame({seed:s,mode:'score',lv:[0,3,3],first:0}); if(bidEst(cntOf(ranksOf(g.cards[0])))>0.85){ ST.hands=0; startHand(s); break; } } }); await W(()=>G.turn===0&&G.phase==='bid'); await p.evaluate(()=>humanBid(3));
  ok('叫到地主後問要不要明牌',await p.evaluate(()=>G.phase==='open'&&G.land===0)); await p.waitForTimeout(500); await p.screenshot({path:'/tmp/o1.png'}); await p.reload(); ok('重新整理還在問',await p.evaluate(()=>G.phase==='open'&&UI.coach.kind==='open'));
  await p.waitForTimeout(500); await p.click('[data-open="1"]'); ok('倍數 ×2',await p.evaluate(()=>G.open===1&&stakeBase(G)===6&&G.phase==='play'));
  await p.evaluate(()=>{ SET.auto=true; scheduleAuto(); }); await W(()=>G.phase==='over'); ok('結算',await p.evaluate(()=>{ const d=G.result.delta; return d[0]+d[1]+d[2]===0&&Math.abs(d[0])%12===0&&/明牌 2/.test(document.getElementById('ctrl').textContent); }));
  // 電腦地主明牌：我看得到牌、教練用得上
  await p.evaluate(()=>{ SET.auto=false; startHand(77); clearTimeout(UI.timer); stopCoach(); G.phase='bid'; setLandlord(G,1); gOpen(G,1); advance(); }); await W(()=>G.turn===0&&G.phase==='play'&&UI.coach&&UI.coach.done); ok('看得到地主的牌',/明牌：/.test(await p.textContent('#table')));
  ok('教練知道地主的牌',await p.evaluate(()=>!UI.coach.ev||!!UI.coach.ev.K.open)); await p.screenshot({path:'/tmp/o2.png'}); await p.evaluate(()=>{ SET.auto=true; scheduleAuto(); }); await W(()=>G.phase==='over'); await p.click('#bReview'); ok('明牌局可檢討',await p.evaluate(()=>UI.dec.length>0)); await p.evaluate(()=>{ closeModal(); SET.auto=false; });
  // 每日一局
  await p.click('#nav [data-v="puz"]'); await p.screenshot({path:'/tmp/o3.png'}); await p.click('#dayGo'); const s1=await p.evaluate(()=>[G.seed,JSON.stringify(G.deal0),G.lv.join(),G.mode]); await p.evaluate(()=>startHand()); await p.evaluate(()=>startDaily()); ok('中途離開回來是同一局',await p.evaluate(s=>G.seed===s&&!!G.daily,s1[0]));
  await p.evaluate(()=>{ SET.auto=true; scheduleAuto(); }); await W(()=>G.phase==='over'); const d=await p.evaluate(()=>[LP.day[dayKey()],G.result.delta[0],dayText()]); ok('記下成績',d[0]===d[1],d[2]); await p.waitForTimeout(500);
  await p.evaluate(()=>startReplay(0,true)); await W(()=>G.phase==='over'); ok('重打不改今天成績',await p.evaluate(()=>LP.day[dayKey()])===d[0]); await p.evaluate(()=>{ SET.auto=false; });
  await p.click('#nav [data-v="puz"]'); ok('一天一次',!await p.$('#dayGo')&&/明天再來/.test(await p.textContent('#v-puz')));
  const q=await (await b.newContext()).newPage(); await q.goto(U); await q.evaluate(()=>startDaily()); ok('別台裝置同一副牌',await q.evaluate(()=>JSON.stringify(G.deal0))===s1[1]);
  // 殘局
  ok('300 關三級',await p.evaluate(()=>PUZZLES.length===300&&new Set(PUZZLES.map(x=>x.split('|').slice(0,2).join('|'))).size===300&&[0,1,2].every(l=>PUZZLES.filter((_,i)=>pzLevel(i)===l).length===100)));
  await p.evaluate(()=>document.querySelectorAll('#v-puz details').forEach(d=>d.open=true)); await p.click('[data-k="pzl2"] [data-pz]'); let n=0; while(n++<40&&!await p.evaluate(()=>PZ.over)){ await p.click('#pzAns'); const h=await p.evaluate(()=>{ const v=PZ.hintPass; PZ.hintPass=0; return v; }); await p.click(h?'#pzPass':'#pzGo'); } ok('高級第 1 關可過、有下一關',await p.evaluate(()=>PZ.over==='win')&&!!await p.$('[data-pz]'),await p.textContent('#v-puz h2'));
  ok('不左右溢出',await p.evaluate(()=>document.documentElement.scrollWidth<=390));
  console.log(bad.length?'失敗 '+bad.join('、'):'ui7 全部通過'); await b.close(); process.exit(bad.length?1:0); })();
