// Playwright: play hands on a 390x844 phone viewport following the coach, check errors & layout
const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('pageerror '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('console '+m.text()); });
  await p.goto('file://'+__dirname+'/../dist/index.html?seed='+(process.argv[2]||5));
  await p.waitForTimeout(600);
  await p.evaluate(()=>{ SET.speed=4; });
  const shot=async n=>p.screenshot({path:'/tmp/ddz-'+n+'.png',fullPage:true});
  let hands=0, steps=0, shots=0;
  while(hands<(+process.argv[3]||2)&&steps++<600){
    const st=await p.evaluate(()=>({phase:G.phase,turn:G.turn,done:UI.coach&&UI.coach.done,arm:document.getElementById('ctrl').classList.contains('arm'),sw:document.documentElement.scrollWidth}));
    if(st.sw>390) { errs.push('horizontal overflow '+st.sw+' at '+st.phase); }
    if(st.phase==='over'){ hands++; await shot('over'+hands); await p.click('#bReview'); await p.waitForTimeout(100); await shot('review'+hands); await p.click('#mClose'); await p.waitForTimeout(500); if(hands<(+process.argv[3]||2)) await p.click('#bNext'); continue; }
    if(st.phase==='double'&&!st.arm){ await p.click('[data-dbl="0"]'); continue; }
    if(st.turn===0&&st.done&&!st.arm){
      if(shots<3||(shots<5&&st.phase==='play'&&await p.evaluate(()=>!!(UI.coach.ev&&UI.coach.ev.read&&UI.coach.ev.read.rows.length&&G.hist.length>12)))){ if(st.phase==='play'){ await p.evaluate(()=>document.querySelectorAll('#cmore details').forEach(d=>d.open=true)); } await shot((st.phase)+(shots++)); }
      if(!(await p.evaluate(()=>UI.cant&&G.phase==='play'))){ const ok=await p.$('#bCoach:not([disabled])'); if(ok) await ok.click(); } }
    await p.waitForTimeout(60);
  }
  console.log('hands',hands,'steps',steps,'errors',errs.length,errs.slice(0,6));
  console.log(await p.evaluate(()=>JSON.stringify({ST,dec:UI.dec.map(d=>d.grade).join('')})));
  await b.close(); process.exit(errs.length||hands<(+process.argv[3]||2)?1:0);
})();
