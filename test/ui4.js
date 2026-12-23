// 錯題本流程；實戰考核：照教練／規則式／新手 三種打法各考一次，看分數分不分得開，並檢查不洩題
const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})).newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+__dirname+'/../dist/index.html?seed=5');
  await p.click('#nav [data-v="learn"]'); await p.click('[data-lesson="1-1"]'); await p.click('[data-lv="quiz"]');
  for(let i=0;i<6;i++){ const a=await p.evaluate(()=>LV.quiz[LV.qi].ans); await p.click('[data-ans="'+(i<2?(a?0:1):a)+'"]'); await p.click('[data-lv="next"]'); }
  const w=[await p.evaluate(()=>LP.wrong.length)];
  await p.click('[data-lv="list"]'); await p.screenshot({path:'/tmp/learn4.png'});
  for(let r=0;r<2;r++){ await p.click('[data-lv="rev"]'); const n=await p.evaluate(()=>LV.quiz.length); for(let i=0;i<n;i++){ const a=await p.evaluate(()=>LV.quiz[LV.qi].ans); await p.click('[data-ans="'+a+'"]'); await p.click('[data-lv="next"]'); } w.push(await p.evaluate(()=>LP.wrong.length)); await p.click('[data-lv="list"]'); }
  if(w.join()!=='2,2,0') errs.push('錯題本 '+w);
  const st0=await p.evaluate(()=>{ SET.speed=4; SET.peek=true; SET.auto=true; SET.snd=0; return JSON.stringify(ST); });
  await p.click('[data-lv="exam"]'); let first=true;
  for(const mode of (process.argv[2]||'coach,policy,novice').split(',')){
    if(!first) await p.evaluate(()=>startExam(true)); let hands=0;
    for(let i=0;i<9000;i++){
      const s=await p.evaluate(()=>({ph:G.phase,t:G.turn,done:UI.coach&&UI.coach.done,cant:UI.cant,n:LP.ex.n,arm:document.getElementById('ctrl').classList.contains('arm')}));
      if(s.ph==='over'){ hands++; if(s.n>=20) break; await p.evaluate(()=>startExam(false)); continue; }
      if(s.t===0&&(s.ph==='bid'||!s.cant)&&s.done){
        if(first&&s.ph==='play'){ first=false; await p.screenshot({path:'/tmp/exam4.png'}); const leak=await p.evaluate(()=>[document.querySelectorAll('.peek,.btn.rec,#bCoach').length,document.getElementById('bHint').disabled]); if(leak[0]||!leak[1]) errs.push('洩題 '+leak); }
        await p.evaluate(m=>{ if(G.phase==='bid'||m==='coach') coachDo(); else { let mv=policy(UI.coach.S,0,m==='policy'?2:1); humanPlay(idsForMove(G,0,mv)); } },mode);
      }
      await p.waitForTimeout(25);
    }
    console.log(mode,hands+' 局',await p.evaluate(()=>JSON.stringify(LP.ex)));
    if(mode==='coach') await p.screenshot({path:'/tmp/examover4.png'});
  }
  if(await p.evaluate(()=>JSON.stringify(ST))!==st0) errs.push('考核混進統計');
  console.log('errs',errs); await b.close(); process.exit(errs.length?1:0);
})();
