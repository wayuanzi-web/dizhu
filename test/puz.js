require('./load.js');
// generate endgame puzzles: you (A) lead, must win; unique winning lead; naive lead loses
const want=+process.argv[2]||40; let rng=mulberry(+process.argv[3]||2026), out=[], tries=0;
function naive(a,b){ const S={h:[a,b,zero15()],n:[cntN(a),cntN(b),99],land:1,turn:0,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]};
  // 2-player view: unseen for me = b
  const sp=split(a); const U=b; const cb=sp.combos; let tops=[],non=[]; for(const x of cb){ if(beatable(x,U,cntN(b))) non.push(x); else tops.push(x); }
  if(non.length<=1&&tops.length) return tops[0]; const cand=cb.filter(x=>x.t<T_B); return cand.length?pickLow(cand):cb[0]; }
while(out.length<want&&tries<400000){ tries++;
  const na=5+Math.floor(rng()*6), nb=4+Math.floor(rng()*6);
  let d=[]; for(let i=0;i<13;i++) for(let j=0;j<4;j++) d.push(i); d.push(13,14); shuffleArr(d,rng);
  const a=cntOf(d.slice(0,na)), b=cntOf(d.slice(na,na+nb));
  if(classify(listOf(a)).length) continue;
  const sv=new Solver(300000); if(!sv.win(a,b,null)||sv.over) continue;
  const leads=distinctLeads(a); if(leads.length<6) continue;
  const w=sv.winning(a,b,null); if(sv.over||w.length!==1) continue;
  const nv=naive(a,b); if(mvKey(nv)===mvKey(w[0])) continue;
  // require the opponent to have at least one real reply somewhere: skip if A's winning move is unbeatable and A then has trivial run
  out.push({a:codeOf(a),b:codeOf(b),nodes:sv.nodes,win:mvName(w[0]),naive:mvName(nv),leads:leads.length});
}
out.sort((x,y)=>x.nodes-y.nodes);
console.log('tries',tries,'found',out.length);
for(const o of out) console.log(JSON.stringify(o));
