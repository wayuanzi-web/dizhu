const { chromium } = require('playwright');
(async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  const W=+process.argv[2]||390;
  const ctx=await b.newContext({viewport:{width:W,height:844},deviceScaleFactor:W<500?2:1,hasTouch:W<500,isMobile:W<500});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('pageerror '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('console '+m.text()); });
  const ov=async tag=>{ const sw=await p.evaluate(()=>document.documentElement.scrollWidth); if(sw>W) errs.push('overflow '+sw+' @'+tag); };
  await p.goto('file://'+__dirname+'/../dist/index.html?seed=77'); await p.waitForTimeout(400);
  // settings: rob mode + no shuffle + level 3, new hand
  await p.click('#nav [data-v="set"]'); await ov('set'); await p.screenshot({path:'/tmp/ddz-set.png',fullPage:true});
  await p.click('[data-set="mode"][data-val="rob"]'); await p.click('[data-set="ns"][data-val="true"]'); await p.click('[data-set="lv"][data-val="3"]'); await p.click('[data-set="speed"][data-val="4"]');
  await p.click('#setNew'); await p.waitForTimeout(300);
  // manual play using hint/pass, verify rob flow reaches play and finishes
  let steps=0, over=false, tapped=false;
  while(steps++<900){
    const st=await p.evaluate(()=>({phase:G.phase,turn:G.turn,arm:document.getElementById('ctrl').classList.contains('arm'),free:G.phase==='play'&&isFree(G),cant:UI.cant,mode:G.mode,ns:G.ns,lv:G.lv}));
    if(st.mode!=='rob'||!st.ns||st.lv[1]!==3){ errs.push('settings not applied '+JSON.stringify(st)); break; }
    if(st.phase==='over'){ over=true; break; }
    if(st.arm){ await p.waitForTimeout(80); continue; }
    if(st.phase==='bid'&&st.turn===0){ await p.click('[data-bid="1"]'); continue; }
    if(st.phase==='double'){ await p.screenshot({path:'/tmp/ddz-dbl.png',fullPage:true}); await p.click('[data-dbl="1"]'); continue; }
    if(st.phase==='play'&&st.turn===0&&!st.cant){
      if(!tapped){ // tap a card manually and check selection + invalid msg
        const c=await p.$('#hand .cd'); if(W<500) await c.tap(); else await c.click(); await p.waitForTimeout(50);
        const sel=await p.evaluate(()=>document.querySelectorAll('#hand .cd.sel').length); if(sel!==1) errs.push('tap select failed '+sel);
        tapped=true; await p.evaluate(()=>{ UI.sel={}; renderHand(); renderCtrl(); });
      }
      await p.click('#bHint'); await p.waitForTimeout(30);
      const can=await p.$('#bPlay:not([disabled])');
      if(can){ if(steps<40) await p.screenshot({path:'/tmp/ddz-hint.png'}); await can.click(); } else { errs.push('hint produced unplayable selection'); break; }
      continue;
    }
    await p.waitForTimeout(60);
  }
  if(!over) errs.push('rob hand did not finish');
  await p.screenshot({path:'/tmp/ddz-over-rob.png',fullPage:true}); await ov('over');
  // learn: go through every lesson's reading + answer a quiz
  await p.click('#nav [data-v="learn"]'); await ov('learn'); await p.screenshot({path:'/tmp/ddz-learn.png',fullPage:true});
  const ids=await p.evaluate(()=>allLessons().map(l=>l.id));
  for(const id of ids){
    await p.evaluate(()=>{ LV={mode:'list'}; renderLearn(); });
    await p.click('[data-lesson="'+id+'"]'); await ov('read '+id); if(id==='1-2'||id==='3-1') await p.screenshot({path:'/tmp/ddz-read'+id+'.png',fullPage:true});
    await p.click('[data-lv="quiz"]');
    for(let q=0;q<6;q++){ await ov('quiz '+id+' '+q); const ans=await p.evaluate(()=>LV.quiz[LV.qi].ans); if(id==='6-1'&&q===0) await p.screenshot({path:'/tmp/ddz-quiz.png',fullPage:true});
      await p.click('[data-ans="'+(q===5?(ans+1)%2:ans)+'"]'); await ov('quiz ans '+id); await p.click('[data-lv="next"]'); }
    const r=await p.evaluate(()=>({mode:LV.mode,done:LP.done[LV.lesson.id]})); if(r.mode!=='result'||r.done!==5) errs.push('lesson '+id+' result '+JSON.stringify(r));
    await ov('result '+id);
  }
  // puzzles: solve level 1 with the answer button; wrong move then undo
  await p.click('#nav [data-v="puz"]'); await ov('puz'); await p.screenshot({path:'/tmp/ddz-puz.png',fullPage:true});
  await p.click('[data-pz="0"]'); await p.screenshot({path:'/tmp/ddz-pz1.png',fullPage:true});
  let g=0; while(g++<30){ const o=await p.evaluate(()=>PZ.over); if(o) break; await p.click('#pzAns'); const hp=await p.evaluate(()=>{ const v=PZ.hintPass; PZ.hintPass=0; return v; }); await p.click(hp?'#pzPass':'#pzGo'); }
  const pr=await p.evaluate(()=>({over:PZ.over,done:LP.puz[0]})); if(pr.over!=='win'||!pr.done) errs.push('puzzle 1 '+JSON.stringify(pr));
  await p.click('#pzRe'); await p.click('#pzHand .cd'); await p.click('#pzGo'); const lost=await p.evaluate(()=>PZ.lost||PZ.over); await p.click('#pzUndo'); await ov('pz');
  await p.click('#pzBack'); await p.click('[data-add="5"]'); await p.click('[data-add="5"]'); await p.click('[data-add="12"]'); await p.click('[data-side="1"]'); await p.click('[data-add="7"]'); await p.click('[data-add="14"]');
  await p.click('#pzSolve'); await p.screenshot({path:'/tmp/ddz-pz-custom.png',fullPage:true}); const cv=await p.evaluate(()=>({v:PZ.verdict,a:codeOf(PZ.a),b:codeOf(PZ.b)}));
  await p.click('#nav [data-v="stats"]'); await ov('stats'); await p.screenshot({path:'/tmp/ddz-stats.png',fullPage:true});
  // hash puzzle + resume saved hand
  await p.goto('file://'+__dirname+'/../dist/index.html#p-499TQQ-8TTX'); await p.waitForTimeout(300);
  const hv=await p.evaluate(()=>({view:UI.view,a:codeOf(PZ.a),phase:G.phase}));
  console.log('W',W,'errors',errs.length,errs.slice(0,8),'wrongMoveFlag',lost,'custom',cv,'hash',hv);
  await b.close(); process.exit(errs.length?1:0);
})();
