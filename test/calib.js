require('./load.js');
// regress landlord win rate (policy rollouts) on hand features
const N=+process.argv[2]||500, R=+process.argv[3]||160;
let rng=mulberry(99), X=[], Y=[];
for(let g=0;g<N;g++){
  let d=[]; for(let i=0;i<13;i++) for(let j=0;j<4;j++) d.push(i); d.push(13,14); shuffleArr(d,rng);
  const h=cntOf(d.slice(0,17)); const ev=new BidEvaluator(h,0,R,g+1); ev.step(1e9);
  const f=bidFeatures(h); X.push([1,f.dw,f.xw,f.two,f.ace,f.bomb,f.rocket,f.cost]); Y.push(ev.wL/ev.k);
}
// normal equations
const p=X[0].length, A=Array.from({length:p},()=>Array(p+1).fill(0));
for(let i=0;i<N;i++) for(let a=0;a<p;a++){ for(let b=0;b<p;b++) A[a][b]+=X[i][a]*X[i][b]; A[a][p]+=X[i][a]*Y[i]; }
for(let a=0;a<p;a++){ let piv=a; for(let r=a+1;r<p;r++) if(Math.abs(A[r][a])>Math.abs(A[piv][a])) piv=r; [A[a],A[piv]]=[A[piv],A[a]];
  for(let r=0;r<p;r++) if(r!==a){ const f=A[r][a]/A[a][a]; for(let c=a;c<=p;c++) A[r][c]-=f*A[a][c]; } }
const beta=A.map((r,i)=>r[p]/r[i]);
const names=['b0','dw','xw','two','ace','bomb','rocket','cost'];
console.log(names.map((n,i)=>n+':'+beta[i].toFixed(4)).join(','));
let sse=0,sst=0,my=Y.reduce((a,b)=>a+b)/N; for(let i=0;i<N;i++){ const e=X[i].reduce((s,x,j)=>s+x*beta[j],0); sse+=(Y[i]-e)**2; sst+=(Y[i]-my)**2; }
console.log('mean pL',my.toFixed(3),'R2',(1-sse/sst).toFixed(3),'rmse',Math.sqrt(sse/N).toFixed(3));
// distribution of fitted
const fit=X.map(x=>x.reduce((s,v,j)=>s+v*beta[j],0)).sort((a,b)=>a-b); console.log('fit pct 10/25/50/75/90', [0.1,0.25,0.5,0.75,0.9].map(q=>fit[Math.floor(q*N)].toFixed(2)).join(' '));
