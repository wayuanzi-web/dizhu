require('./load.js');
// farmer tuning: landlord = best of 3 by bidEst; lower landlord win = stronger farmers. Paired on same deals.
const N=+process.argv[2]||3000;
function run(over,seed){ const sv=Object.assign({},PP); Object.assign(PP,over); SPLIT_CACHE.clear();
  let rng=mulberry(seed||11), lw=0;
  for(let g=0;g<N;g++){ let d=[]; for(let i=0;i<13;i++) for(let j=0;j<4;j++) d.push(i); d.push(13,14); shuffleArr(d,rng);
    let hs=[cntOf(d.slice(0,17)),cntOf(d.slice(17,34)),cntOf(d.slice(34,51))], bot=cntOf(d.slice(51));
    let L=0; for(let i=1;i<3;i++) if(bidEst(hs[i])>bidEst(hs[L])) L=i; for(let i=0;i<15;i++) hs[L][i]+=bot[i];
    let S={h:hs,n:[17,17,17],land:L,turn:L,last:null,lw:-1,pl:zero15(),bombs:0,np:[0,0,0]}; S.n[L]=20;
    if(rollout(S,null)===L) lw++; }
  Object.assign(PP,sv); return (100*lw/N).toFixed(1); }
const tests=JSON.parse(process.argv[3]||'[{}]');
for(const t of tests) console.log(JSON.stringify(t), run(t,11), run(t,12));
