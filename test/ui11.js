// 各種手機尺寸：出牌鈕不用捲動就按得到、不左右溢出；檢討不等精算就打開，算好自動補上
const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}), bad=[], ok=(n,x,d)=>{ console.log(x?'ok  ':'FAIL',n,d===undefined?'':JSON.stringify(d)); if(!x) bad.push(n); };
  for(const [w,h] of [[320,568],[375,667],[430,932],[844,340],[667,331]]){ const p=await (await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage(); p.on('pageerror',e=>{ console.log(e.stack); bad.push(e.message); }); await p.goto('file://'+__dirname+'/../dist/index.html');
    await p.evaluate(()=>{ Object.assign(SET,{snd:0,speed:4,lv:2,mode:'score',open:false,lz:false}); startHand(3); }); await p.waitForFunction(()=>G.phase==='bid'&&G.turn===0,null,{timeout:30000}); await p.evaluate(()=>humanBid(3)); await p.waitForFunction(()=>G.phase==='play'&&G.turn===0,null,{timeout:30000});
    const r=await p.evaluate(()=>({bottom:Math.round(document.getElementById('bPlay').getBoundingClientRect().bottom),wide:document.documentElement.scrollWidth-innerWidth})); ok(w+'×'+h,r.bottom<=h&&r.wide<=0,r); await p.close(); }
  const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); p.on('pageerror',e=>{ console.log(e.stack); bad.push(e.message); }); await p.goto('file://'+__dirname+'/../dist/index.html');
  await p.evaluate(()=>{ Object.assign(SET,{snd:0,speed:4,lv:2,mode:'score',open:false,lz:false,auto:true,coach:'solid'}); startHand(21); scheduleAuto(); }); await p.waitForFunction(()=>G.phase==='over',null,{timeout:60000});
  ok('精算沒好也先開檢討',await p.evaluate(()=>{ delete G.exact; delete G.exBusy; document.getElementById('bReview').click(); return document.getElementById('modal').classList.contains('on')&&!!document.getElementById('exwait'); }));
  await p.waitForFunction(()=>!!G.exact&&!document.getElementById('exwait'),null,{timeout:30000}); ok('算好自動補上',await p.evaluate(()=>G.exact.val.length<2||/從第 \d+ 手起/.test(document.getElementById('sheet').textContent)));
  console.log(bad.length?'失敗 '+bad.join('、'):'ui11 全部通過'); await b.close(); process.exit(bad.length?1:0); })();
