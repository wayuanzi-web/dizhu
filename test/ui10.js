// 高手農民用小農民腦；電腦地主、普通、明牌、癩子局不用；大師沒下載好時頂著；教練說明
const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}), p=await (await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})).newPage(), bad=[], ok=(n,x,d)=>{ console.log(x?'ok  ':'FAIL',n,d===undefined?'':JSON.stringify(d)); if(!x) bad.push(n); }; p.on('pageerror',e=>{ console.log(e.stack); bad.push(e.message); });
  await p.goto('file://'+__dirname+'/../dist/index.html');
  const run=o=>p.evaluate(async o=>{ Object.assign(SET,{snd:0,speed:4,mode:'score',lv:o.lv,open:false,lz:!!o.lz,auto:true,coach:'solid'}); window._f=window._f||farmPick; let used=[], mx=0; farmPick=function(S,w,by){ const t=performance.now(), m=window._f(S,w,by); mx=Math.max(mx,performance.now()-t); used.push(w); return m; };
    startHand(o.seed); clearTimeout(UI.timer); stopCoach(); G.phase='bid'; setLandlord(G,o.land); if(G.phase!=='play') G.phase='play'; if(o.open) G.open=1; G.turn=o.land; advance(); scheduleAuto(); for(let i=0;i<3000&&G.phase!=='over';i++) await new Promise(r=>setTimeout(r,20)); return {over:G.phase==='over',who:[...new Set(used)].sort().join(''),n:used.length,mx:+mx.toFixed(1)}; },o);
  let r=await run({lv:3,land:0,seed:5}); ok('你當地主，兩個農民都用',r.over&&r.who==='12',r);
  r=await run({lv:3,land:1,seed:6}); ok('電腦當地主，只有你的隊友用',r.over&&r.who==='2',r);
  r=await run({lv:2,land:0,seed:7}); ok('普通不用',r.over&&!r.n); r=await run({lv:3,land:0,seed:8,open:1}); ok('明牌不用',r.over&&!r.n); r=await run({lv:3,land:0,seed:9,lz:1}); ok('癩子不用',r.over&&!r.n);
  r=await run({lv:4,land:0,seed:10}); ok('大師沒下載好時頂著',r.over&&r.who==='12',r);
  ok('教練有說明對手較強',await p.evaluate(()=>{ G.lv=[0,3,3]; G.wild=-1; G.open=0; const S=simS(G); S.land=0; S.wild=-1; return /實際打完的幾百局/.test(deepHTML(S,100)); }));
  console.log(bad.length?'失敗 '+bad.join('、'):'ui10 全部通過'); await b.close(); process.exit(bad.length?1:0); })();
