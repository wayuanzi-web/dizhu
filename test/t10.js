// 自己寫的推論與編碼，對照官方 Python＋ONNX 的分數（test/net-ref.json）
require('./load.js'); require('./net.js'); const r=x=>x===17?12:x===20?13:x===30?14:x-3, K=a=>a.slice().sort((x,y)=>x-y).join('.'); let mx=0,n=0,bad=0;
for(const s of require('./net-ref.json')){ const me={landlord:0,landlord_down:1,landlord_up:2}[s.p], hist=s.hist.map((a,i)=>({who:i%3,mv:a.length?classify(a.map(r))[0]:PASS})), L=hist.length, last=!L?null:hist[L-1].mv.t?hist[L-1].mv:L>1&&hist[L-2].mv.t?hist[L-2].mv:null, o=netPlay(0,me,cntOf(s.hand.map(r)),hist,last), ref=new Map(s.acts.map((a,i)=>[K(a.map(r)),s.q[i]]));
  if(o.moves.length!==ref.size) bad++; o.moves.forEach((m,i)=>{ const v=ref.get(K(m.c)); if(v===undefined) bad++; else { mx=Math.max(mx,Math.abs(v-o.q[i])); n++; } }); }
let p=-1; for(const L of [true,false]) for(let q=-1.1,p=-1;q<=1.1;q+=0.01){ const x=netRate(q,L); if(x<p-1e-9||x<0||x>1) bad++; p=x; }
console.log('t10 分數',n,'最大誤差',mx.toFixed(4),'錯',bad); process.exit(bad||mx>0.06?1:0);
