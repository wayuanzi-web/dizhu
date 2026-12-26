// 殘局精算：檢討裡看得到、背景算完、換邊的那幾手對得上、重打與舊存檔、癩子局不出現
const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}), p=await (await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage(), bad=[], ok=(n,x,d)=>{ console.log(x?'ok  ':'FAIL',n,d===undefined?'':JSON.stringify(d)); if(!x) bad.push(n); }; p.on('pageerror',e=>{ console.log(e.stack); bad.push(e.message); });
  const W=(f,a,ms)=>p.waitForFunction(f,a,{timeout:ms||90000,polling:30});
  await p.goto('file://'+__dirname+'/../dist/index.html'); await p.evaluate(()=>{ SET.snd=0; SET.speed=4; SET.lv=1; SET.coach='solid'; SET.auto=false; });
  // 你每手亂出（提示的最後一種）→ 找一局你自己失手的
  let hit=false; for(let s=1;s<=25&&!hit;s++){
    await p.evaluate(s=>{ closeModal(); startHand(s*37); },s);
    while(await p.evaluate(()=>G.phase)!=='over'){ await W(()=>G.phase==='over'||(G.turn===0&&(G.phase==='bid'||(G.phase==='play'&&UI.coach&&UI.coach.S&&!UI.cant)))); await p.evaluate(()=>{ if(G.phase==='bid') humanBid(3); else if(G.phase==='play'&&G.turn===0){ const S=simS(G), c=isFree(G)?genAll(S.h[0],null):genFollow(S.h[0],G.last); if(c.length) humanPlay(idsForMove(G,0,c[G.hist.length%c.length])); } }); }
    await W(()=>!!G.exact); hit=await p.evaluate(()=>G.exact.turns.some(t=>t.who===0)); }
  ok('背景算完、有自己失手的一局',hit,await p.evaluate(()=>[G.hist.length,G.exact.from,G.exact.turns.length]));
  await p.click('#bReview'); const t=await p.textContent('#sheet'); ok('檢討有殘局精算',/殘局精算/.test(t)&&/守得住的出法/.test(t)&&!/NaN|undefined/.test(t));
  ok('單手也有精算',await p.evaluate(()=>UI.dec.some(D=>/放掉了/.test(exactLine(D)))));
  await p.evaluate(()=>[...document.querySelectorAll('#sheet h3')].find(x=>x.textContent==='殘局精算').scrollIntoView()); await p.waitForTimeout(400); await p.screenshot({path:'/tmp/e1.png'}); ok('不左右溢出',await p.evaluate(()=>document.documentElement.scrollWidth<=390&&document.getElementById('sheet').scrollWidth<=390));
  await p.evaluate(()=>{ delete G.exact; persist(); }); await p.reload(); await p.click('#bReview'); ok('舊存檔補算',/殘局精算/.test(await p.textContent('#sheet')));
  await p.evaluate(()=>{ SET.speed=4; closeModal(); startReplay(0,true); }); ok('重打不帶舊結果',await p.evaluate(()=>!G.exact)); await W(()=>G.phase==='over'&&!!G.exact);
  await p.evaluate(()=>{ SET.lz=true; SET.auto=true; startHand(5); scheduleAuto(); }); await W(()=>G.phase==='over'); await p.waitForTimeout(700); await p.click('#bReview'); ok('癩子局不顯示',!/殘局精算/.test(await p.textContent('#sheet')));
  console.log(bad.length?'失敗 '+bad.join('、'):'ui9 全部通過'); await b.close(); process.exit(bad.length?1:0); })();
