global.MAXF=80; require('./load.js');
// full games through the game module (bidding + play), both modes; quizzes sanity
let bad=0, n=0, lw=0, redeal=0, robs=0;
for(const mode of ['score','rob']) for(let s=1;s<=400;s++){
  const G=newGame({seed:s*7+3,mode,ns:s%5===0,lv:[2,s%3+1,2],first:s%3});
  let guard=0;
  while(G.phase==='bid'&&guard++<50){ const w=G.turn,c=cntOf(ranksOf(G.cards[w])),r=gRnd(G);
    const v=mode==='score'?botBidScore(c,G.bid.hi,2,r):(botBidRob(c,G.bid.stage==='rob',2,r)?1:0); if(gBid(G,v)==='redeal') redeal++; }
  if(G.phase==='double'){ for(let w=0;w<3;w++) gDouble(G,w,botDouble(G,w)); }
  if(G.phase!=='play'){ bad++; console.log('phase',G.phase); continue; }
  if(G.cards[G.land].length!==20||G.cards.reduce((a,c)=>a+c.length,0)!==54){ bad++; console.log('deal count'); }
  robs+=G.bid.robs;
  guard=0;
  while(G.phase==='play'&&guard++<400){ const w=G.turn,S=simS(G); const mv=policy(S,w,G.lv[w]||2); const r=gPlay(G,w,idsForMove(G,w,mv)); if(!r.ok){ bad++; console.log('play err',r.err,mvName(mv)); break; } }
  if(G.phase!=='over'){ bad++; continue; }
  n++; if(G.result.landWin) lw++;
  const d=G.result.delta; if(d[0]+d[1]+d[2]!==0){ bad++; console.log('delta sum'); }
}
console.log('games',n,'landlord win',(100*lw/n).toFixed(1)+'%','redeals',redeal,'robs/game',(robs/n).toFixed(2),'bad',bad);
// quizzes
let qbad=0, cnt=0; const t0=Date.now();
for(const k of Object.keys(QGEN)) for(let s=1;s<=150;s++){ const q=makeQuiz([k],1,s*13+7)[0]; cnt++;
  if(!(q.ans>=0&&q.ans<q.opts.length)||new Set(q.opts).size!==q.opts.length||!q.exp){ qbad++; if(qbad<8) console.log('quiz bad',k,s,q.opts,q.ans); } }
console.log('quizzes',cnt,'bad',qbad,(Date.now()-t0)+'ms');
// puzzles verify
let pbad=0; for(const p of PUZZLES){ const [a,b]=p.split('|').slice(0,2).map(parseCode); const sv=new Solver(900000); if(!sv.win(a,b,null)||sv.winning(a,b,null).length!==1) pbad++; }
console.log('puzzles',PUZZLES.length,'bad',pbad);

process.exit(bad||qbad||pbad?1:0);
