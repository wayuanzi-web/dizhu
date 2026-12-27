// 小農民腦的教材：大師（DouZero-WP）對每個合法出法的估值。args: 輸出檔 seed 秒數 [學生參與:1]
require('../test/load.js'); require('../test/net.js');
const fs=require('fs'), [,,out,seed,sec,stu]=process.argv, rng=mulberry(+seed), t0=Date.now(), fd=fs.openSync(out,'w'); let n=0,dec=0,buf=[],sz=0;
function deal(){ const d=randDeck(rng), hs=[0,17,34].map(o=>cntOf(d.slice(o,o+17))), bot=cntOf(d.slice(51)); let L=0; if(rng()<.75){ for(let i=1;i<3;i++) if(bidEst(hs[i])>bidEst(hs[L])) L=i; } else L=Math.floor(rng()*3); for(let i=0;i<15;i++) hs[L][i]+=bot[i]; const S={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0],by:[zero15(),zero15(),zero15()]}; S.n[L]=20; return S; }
while(Date.now()-t0<+sec*1000){ const S=deal(), hist=[], L=S.land, by=[zero15(),zero15(),zero15()], lk=rng(), fk=rng(); n++;
  while(true){ const me=S.turn, last=S.last&&S.lw!==me?S.last:null; let mv;
    if(me===L&&lk<.35) mv=policy(S,me,2);
    else { const o=netPlay(L,me,S.h[me],hist,last); mv=o.moves[o.best];
      if(me!==L){ const mate=3-me-L;
        if(o.moves.length>1){ const st=farmState(S,me,by), r=Buffer.alloc(st.length+1+o.moves.length*21); Buffer.from(st).copy(r,0); r[st.length]=Math.min(255,o.moves.length); let p=st.length+1; o.moves.slice(0,255).forEach((m,i)=>{ const c=cntOf(m.c); for(let j=0;j<15;j++) r[p++]=c[j]; const x=split(sub(S.h[me],m)); r[p++]=Math.min(20,x.n); r[p++]=Math.max(0,Math.min(255,Math.round((x.cost+6)*8))); r.writeFloatLE(o.q[i],p); p+=4; });
          buf.push(r.subarray(0,p)); sz+=p; dec++; if(sz>4e6){ fs.writeSync(fd,Buffer.concat(buf)); buf=[]; sz=0; } }
        if(rng()<fk*.6) mv=(stu&&rng()<.7)?farmPick(S,me,by):policy(S,me,2); } }
    hist.push({who:me,mv}); mv.c.forEach(r=>by[me][r]++); applyMove(S,me,mv); if(!S.n[me]) break; } }
fs.writeSync(fd,Buffer.concat(buf)); console.log('局',n,'決定',dec);
