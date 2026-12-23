// 大師（下載、離線、換教練、對局）與檢討（曲線、關鍵手、重打、回原局、統計不動）
const { chromium } = require('playwright'), http=require('http'), fs=require('fs'), path=require('path'), root=path.join(__dirname,'..');
const T={'.html':'text/html','.js':'text/javascript','.png':'image/png'}; let hits=0, block=false;
const srv=http.createServer((q,r)=>{ let f=path.join(root,q.url.split('?')[0]); if(f.endsWith('/')) f+='index.html'; if(f.endsWith('.bin')){ hits++; if(block){ r.writeHead(500); return r.end(); } } fs.readFile(f,(e,d)=>{ r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'}); r.end(d); }); }).listen(8124,async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}), c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}), p=await c.newPage(), bad=[], ok=(n,x,d)=>{ console.log(x?'ok  ':'FAIL',n,d===undefined?'':JSON.stringify(d)); if(!x) bad.push(n); }; p.on('pageerror',e=>bad.push(e.message));
  const W=(f,ms)=>p.waitForFunction(f,null,{timeout:ms||60000,polling:30}), U='http://localhost:8124/';
  await p.goto(U); await p.waitForTimeout(500); ok('沒選大師就不下載',hits===0,hits);
  await p.click('#nav [data-v="set"]'); await p.evaluate(()=>{ SET.snd=0; SET.speed=4; });
  block=true; await p.click('[data-set="lv"][data-val="4"]'); await W(()=>NETL.state==='err'); await p.click('#setNew'); await W(()=>G.phase==='over'||G.turn===0); ok('下載失敗仍能玩（用高手頂）',await p.evaluate(()=>G.lv[1]===4&&!netReady())); block=false;
  await p.click('#nav [data-v="set"]'); await p.click('[data-set="coach"][data-val="master"]'); await W(()=>netReady()&&NETL.state==='ok'); ok('下載完成',(await p.textContent('#v-set .netp')).includes('離線'));
  await p.evaluate(()=>{ startHand(9); showView('game'); });
  await W(()=>G.phase==='bid'&&G.turn===0||G.phase==='play'); await p.evaluate(()=>{ if(G.phase==='bid') humanBid(0); }); await W(()=>G.turn===0&&G.phase==='play'&&UI.coach&&UI.coach.ev||G.phase==='bid'&&G.turn===0,30000);
  await p.evaluate(()=>{ if(G.phase==='bid') humanBid(3); }); await W(()=>G.turn===0&&G.phase==='play'&&UI.coach&&UI.coach.ev&&UI.coach.ev.net);
  ok('教練框是大師',/大師教練/.test(await p.textContent('#cline'))); await p.evaluate(()=>document.querySelectorAll('#cmore details').forEach(d=>d.open=true)); await p.waitForTimeout(300); await p.screenshot({path:'/tmp/m1.png',fullPage:true});
  const st0=await p.evaluate(()=>ST.hands);
  // 故意偶爾亂出，製造失誤
  let k=0; while(await p.evaluate(()=>G.phase!=='over')&&k++<400){ await p.evaluate(()=>{ if(G.turn===0&&G.phase==='play'&&UI.coach&&UI.coach.done&&!UI.cant){ const C=UI.coach; let m=coachPickMove(); if(C.ev&&UI.dec.length%2===1){ const w=C.cands.slice().sort((a,b)=>C.ev.rate(C.cands.indexOf(a))-C.ev.rate(C.cands.indexOf(b))); m=w[0]; } humanPlay(idsForMove(G,0,m)); } }); await p.waitForTimeout(60); }
  const st1=await p.evaluate(()=>JSON.stringify(ST)); ok('正常一局計入統計',await p.evaluate(()=>ST.hands)===st0+1);
  await p.waitForTimeout(500); await p.click('#bReview'); const rv=await p.evaluate(()=>({c:!!document.querySelector('#curve'),key:keyMoves(UI.dec).length,re:document.querySelectorAll('[data-re]').length,sw:document.getElementById('sheet').scrollWidth<=document.getElementById('sheet').clientWidth})); ok('檢討有曲線與關鍵手',rv.c&&rv.key>0&&rv.key<=3&&rv.sw,rv); await p.screenshot({path:'/tmp/m2.png'});
  await p.click('#curve circle >> nth=1'); const no=await p.evaluate(()=>UI.dec[keyMoves(UI.dec)[0]].no), h0=await p.evaluate(n=>JSON.stringify([handAt(n),G.hist.slice(0,n).map(e=>e.ids)]),no);
  await p.evaluate(n=>startReplay(n,false),no); ok('重打接到正確局面',await p.evaluate(()=>JSON.stringify([G.cards,G.hist.map(e=>e.ids)]))===h0&&await p.evaluate(()=>G.turn===0&&G.phase==='play'));
  await p.evaluate(()=>{ SET.auto=true; scheduleAuto(); }); await W(()=>G.phase==='over'); await p.evaluate(()=>{ SET.auto=false; }); ok('重打不動統計',await p.evaluate(()=>JSON.stringify(ST))===st1); await p.waitForTimeout(500); await p.screenshot({path:'/tmp/m3.png'});
  await p.reload(); await W(()=>netReady()&&G); await p.waitForTimeout(500); await p.click('#bOrig'); ok('重新整理後仍能回原局檢討',await p.evaluate(()=>!G.replay&&document.getElementById('modal').classList.contains('on')&&UI.dec.length>0));
  await p.click('[data-re="c"]'); await W(()=>G.phase==='over'&&G.replay===2); ok('教練代打完同一副牌',await p.evaluate(()=>JSON.stringify(ST))===st1);
  ok('重新整理不重抓模型',hits<=7,hits);
  await p.evaluate(()=>{ SET.auto=true; for(const k of ['rob']) SET.mode=k; startHand(21); }); let n=0; while(n<3){ await W(()=>G.phase==='over',90000); n++; await p.evaluate(()=>startHand()); } ok('大師對局連打三局',true);
  console.log(bad.length?'失敗 '+bad.join('、'):'ui6 全部通過'); await b.close(); process.exit(bad.length?1:0); });
