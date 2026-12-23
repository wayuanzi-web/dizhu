// 聲音與特效：有沒有發聲、字幕會不會收掉、提示列表含別的拆法
const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})).newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+__dirname+'/../dist/index.html?seed=5'); await p.waitForTimeout(300);
  await p.tap('#status'); await p.waitForTimeout(200);
  const au=await p.evaluate(()=>AU&&AU.state);
  const said=await p.evaluate(()=>{ window.__s=[]; const o=say; say=t=>{__s.push(t);o(t);}; ['card','deal','pass','boom','rocket','run','warn','win','lose'].forEach(sfx); return [mk(T_P,10,1,[]),mk(T_T1,3,1,[]),mk(T_ST,8,5,[]),mk(T_B,1,1,[]),mk(T_R,14,1,[]),PASS].map(sayMove); });
  await p.evaluate(()=>{ clearTimeout(UI.timer); banner('炸彈','boom'); }); await p.waitForTimeout(300); await p.screenshot({path:'/tmp/fx.png'});
  await p.waitForTimeout(1000); const gone=await p.evaluate(()=>getComputedStyle(document.getElementById('fx')).display);
  const chip=[]; for(let i=0;i<3;i++){ await p.click('[data-tog="snd"]'); chip.push(await p.textContent('[data-tog="snd"]')); }
  await p.evaluate(()=>{ SET.speed=4; SET.auto=true; startHand(9); });
  let fly=0; for(let i=0;i<1500;i++){ const s=await p.evaluate(()=>({o:G.phase,f:document.querySelectorAll('.fly').length})); fly+=s.f; if(s.o==='over') break; if(s.o==='double') await p.click('[data-dbl="0"]'); await p.waitForTimeout(40); }
  const r=await p.evaluate(()=>({phase:G.phase,said:__s,hist:G.hist.length})); await p.waitForTimeout(900);
  if(r.phase!=='over') errs.push('託管沒有打完'); console.log({au,said,gone,chip,fly,...r,errs}); await b.close(); process.exit(errs.length?1:0);
})();
