// 教練勝率：叫牌線索（真的那手牌一定對得上、抽到的牌合法）、校正公式（順序不變、差距不放大、在 0–1）
require('./load.js'); const rng=mulberry(14); let bad=0, n=0, fit=0, raw=0, cal=0, need=(x,m)=>{ if(!x){ bad++; if(bad<8) console.log('錯',m); } };
for(let g=0;g<150;g++){ const G=newGame({seed:g*17+2,mode:g%2?'score':'rob',lv:[2,3,3],first:g%3}); let k=0;
  while(G.phase==='bid'&&k++<40){ const p=G.turn, c=cntOf(ranksOf(G.cards[p])); gBid(G,G.mode==='score'?botBidScore(c,G.bid.hi,2,0.5):botBidRob(c,G.bid.stage==='rob',2,0.5)?1:0); }
  while(G.phase==='double') for(let p=0;p<3;p++) gDouble(G,p,1);
  if(G.phase!=='play'||!G.bid.log.length) continue;
  for(let t=0;t<16&&G.phase==='play';t++){ const p=G.turn, S=simS(G); if(p===0||t%5===0){ const bd=bidClue(G,p), K=knownOf(S,p,p===G.land?null:G.botLeft,G.hist,G.lv,0,bd); need(!K.bid||bidFit(K,S.h)===1,'真的牌對不上叫牌 '+g+' '+t+' '+JSON.stringify(K.bid&&K.bid.lim));
      if(K.bid) for(let i=0;i<6;i++){ const d=drawWorld(K,rng), tot=zero15(); d.hs.forEach((h,q)=>{ need(cntN(h)===S.n[q],'張數'); h.forEach((v,r)=>tot[r]+=v); }); need(tot.every((v,r)=>v+S.pl[r]===(r<13?4:1)),'牌總數'); need(d.f>0&&d.f<=1,'份量'); n++; fit+=bidFit(K,d.hs)>0.5; raw+=bidFit(K,sampleWorld(K,rng))>0.5; } }
    const mv=policy(S,p,2); gPlay(G,p,idsForMove(G,p,mv)); } }
Object.keys(COACH_CAL).forEach(key=>[54,27,6].forEach(tot=>{ for(let a=0;a<=100;a++){ need(coachCal(a/100,key,tot)>=coachCal(Math.max(0,a-1)/100,key,tot)-1e-9,'單調'); const w=[a,Math.max(0,a-3),Math.max(0,a-20),0,Math.min(100,a+1)], ev=new Evaluator({obs:null,n:[9,9,9],me:0},{tot},w.map(()=>mk(T_S,0,1,[0])),100,1); ev.k=100; ev.w=w; ev.pt=w.map(()=>0); ev.cal=key; const d=w.map((x,i)=>ev.disp(i)); d.forEach((x,i)=>{ need(x>=0&&x<=1&&!isNaN(x),'範圍'); d.forEach((y,j)=>{ if(w[i]>w[j]){ need(x>=y-1e-9,'順序 '+key+a); need(x-y<=(w[i]-w[j])/100+1e-9,'放大 '+key+' '+w+' '+d); } }); }); cal++; } }));
console.log('t14 抽牌',n,'跟叫牌對得上：原本',(100*raw/n).toFixed(0)+'%','現在',(100*fit/n).toFixed(0)+'%','校正',cal,'錯',bad); process.exit(bad?1:0);
