// 癩子：開局、教練、選當法、整局、檢討、重整、重打、每日一局不受影響
const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}), p=await (await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage(), bad=[], ok=(n,x,d)=>{ console.log(x?'ok  ':'FAIL',n,d===undefined?'':JSON.stringify(d)); if(!x) bad.push(n); }; p.on('pageerror',e=>{ console.log(e.stack); bad.push(e.message); });
  const W=(f,a,ms)=>p.waitForFunction(f,a,{timeout:ms||90000,polling:30});
  await p.goto('file://'+__dirname+'/../dist/index.html'); await p.evaluate(()=>{ SET.snd=0; SET.speed=4; SET.lv=3; save('dizhu-set-1',SET); });
  await p.click('#nav [data-v="set"]'); await p.click('[data-set="lz"][data-val="true"]'); ok('設定可開',await p.evaluate(()=>SET.lz===true)); await p.click('#nav [data-v="game"]');
  await p.evaluate(()=>{ for(let s=1;s<9999;s++){ const g=newGame({seed:s,mode:'score',lv:[0,3,3],first:0,lz:true}); gBid(g,3); const c=cntOf(ranksOf(g.cards[0])); if(c[g.wild]>=2&&c[g.wild]<4){ ST.hands=0; startHand(s); break; } } });
  await W(()=>G.phase==='bid'&&G.turn===0); ok('叫牌時還沒定癩子',await p.evaluate(()=>G.lz&&G.wild===-1)); await p.evaluate(()=>humanBid(3)); await W(()=>G.phase==='play'&&UI.coach&&UI.coach.done);
  ok('桌上標出癩子',/癩子/.test(await p.textContent('#table'))); ok('癩子排最前',await p.evaluate(()=>{ const c=[...document.querySelectorAll('#hand .cd')], n=G.cards[0].filter(x=>cardRank(x)===G.wild).length; return n>1&&c.slice(0,n).every(x=>x.classList.contains('wild'))&&document.querySelectorAll('#hand .wild').length===n; }));
  await p.waitForTimeout(900); await p.screenshot({path:'/tmp/w1.png'});
  // 有幾種當法 → 給按鈕
  const amb=await p.evaluate(()=>{ const H=cntOf(ranksOf(G.cards[0])), W=G.wild, ids=G.cards[0], n=ids.length; for(let a=0;a<n;a++) for(let c=a+1;c<n;c++) for(let d=c+1;d<n;d++) for(let e=d+1;e<n;e++) for(let f=e+1;f<n;f++){ const s=[ids[a],ids[c],ids[d],ids[e],ids[f]]; const o=classifyW(ranksOf(s),W); if(o.length>1){ UI.sel={}; s.forEach(x=>UI.sel[x]=1); renderHand(); renderCtrl(); return o.map(mvName); } } return null; });
  ok('多種當法給選',!!amb&&(await p.$$('[data-as]')).length===amb.length,amb); await p.screenshot({path:'/tmp/w2.png'});
  const nm=await p.textContent('[data-as="1"]'); await p.click('[data-as="1"]'); ok('照選的當法出',await p.evaluate(()=>mvName(G.hist[0].mv))===nm,nm);
  await W(()=>G.phase==='over'||(G.turn===0&&UI.coach&&UI.coach.done)); await p.reload(); ok('重新整理還在同一局',await p.evaluate(()=>G.wild>=0&&G.hist.length>0&&mvName(G.hist[0].mv).length>1));
  await p.evaluate(()=>{ SET.auto=true; scheduleAuto(); }); await W(()=>G.phase==='over'); ok('結算零和',await p.evaluate(()=>G.result.delta.reduce((a,c)=>a+c)===0)); await p.waitForTimeout(400); await p.screenshot({path:'/tmp/w3.png'});
  await p.click('#bReview'); await p.waitForTimeout(400); ok('檢討有內容、沒壞字',await p.evaluate(()=>UI.dec.length>0&&!/NaN|undefined/.test(document.body.innerText))); await p.screenshot({path:'/tmp/w4.png'});
  await p.evaluate(()=>{ closeModal(); startReplay(2,true); }); ok('重打癩子不變',await p.evaluate(()=>G.wild===UI.orig.G.wild&&G.hist.length>=2)); await W(()=>G.phase==='over');
  // 多跑幾局：各級、搶地主制、明牌、大師設定
  for(const [lv,mode,open] of [[1,'score',false],[2,'rob',false],[3,'rob',true],[4,'score',true],[2,'score',false],[4,'rob',false]]) for(let k=0;k<3;k++){ await p.evaluate(([lv,mode,open])=>{ SET.lv=lv; SET.mode=mode; SET.open=open; startHand(); scheduleAuto(); },[lv,mode,open]); await W(()=>G.phase==='over'); const x=await p.evaluate(()=>[G.wild>=0,/NaN|undefined/.test(document.body.innerText)]); if(!x[0]||x[1]) bad.push('自動局 '+lv+mode); }
  ok('18 局各種設定跑完',!bad.length);
  await p.evaluate(()=>{ SET.auto=false; startDaily(); }); ok('每日一局沒有癩子',await p.evaluate(()=>!G.lz&&G.wild===-1));
  ok('不左右溢出',await p.evaluate(()=>document.documentElement.scrollWidth<=390));
  console.log(bad.length?'失敗 '+bad.join('、'):'ui8 全部通過'); await b.close(); process.exit(bad.length?1:0); })();
