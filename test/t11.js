/* 癩子：genFollowW 有沒有漏／多，對照暴力列舉；再跑整局 */
var G0=require('./load.js'); with(G0){
var seed=7; function rnd(){ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; }
function deal(n){ var d=[],i,j,t; for(i=0;i<54;i++) d.push(i<52?Math.floor(i/4):i-39); for(i=53;i>0;i--){ j=Math.floor(rnd()*(i+1)); t=d[i]; d[i]=d[j]; d[j]=t; } return d.slice(0,n); }
var bad=0, N=+process.argv[2]||1500, chk=0, i, miss={};
for(i=0;i<N;i++){
  var W=Math.floor(rnd()*13), rs=deal(9); if(rnd()<.8){ var q=1+Math.floor(rnd()*3), k0=rs.filter(function(r){return r===W;}).length; for(var z=0;z<9&&k0<q;z++) if(rs[z]!==W){ rs[z]=W; k0++; } }
  /* 目標：另抽一手的某個拆法 */
  if(i%2){ var ty=[T_T1,T_T2,T_PL,T_PL1,T_PL2,T_41,T_42,T_PS,T_ST][Math.floor(rnd()*9)], ln=ty===T_ST?5:ty===T_PS?3:(ty===T_PL||ty===T_PL1||ty===T_PL2)?2:1, last=mk(ty,ln-1+Math.floor(rnd()*4),ln,[]); /* 手牌也偏向成對成三張 */ var b0=Math.floor(rnd()*6); rs=rs.map(function(r){ return r===W||r>12?r:(b0+Math.floor(rnd()*4))%13; }); var cc=cntOf(rs); if(cc.some(function(x,j){ return x>(j<13?4:1); })) continue; }
  else { var o=deal(17), cs=split(cntOf(o)).combos, last=cs[Math.floor(rnd()*cs.length)]; if(last.t===T_R) continue; last=mk(last.t,last.m,last.l,last.c); if(last.t===T_B) last.s=rnd()<.5?0:1; else if(rnd()<.5) last.m=Math.max(last.l-1,last.m-3); }
  var h=cntOf(rs), got=genFollowW(h,W,last), brute=0, seen={}, s, w;
  for(s=1;s<512;s++){ var x=[]; for(w=0;w<9;w++) if(s>>w&1) x.push(rs[w]); var kk=sortR(x).join(); if(seen[kk]) continue; seen[kk]=1; if(classifyW(x,W).some(function(m){ return canBeat(m,last); })){ brute=1; if(!got.length){ miss[last.t]=(miss[last.t]||0)+1; if(bad<8) console.log('漏',W,sortR(rs).join(),'壓',last.t,last.m,last.l,'可用',kk); } break; } }
  if(!!got.length!==!!brute) bad++;
  got.forEach(function(m){ var hc=cntOf(m.c),ok=hc.every(function(v,j){return v<=h[j];})&&classifyW(m.c,W).some(function(y){return y.t===m.t&&y.m===m.m&&y.l===m.l&&(y.s||0)===(m.s||0);}); if(!ok){ bad++; if(bad<12) console.log('多',W,sortR(rs).join(),JSON.stringify(m),'壓',JSON.stringify(last)); } });
  chk++;
}
console.log('genFollowW 檢查',chk,'錯',bad,JSON.stringify(miss));
var g, wins=0, err=0, n=+process.argv[3]||300, t0=Date.now(), bombs=0, mis=0;
for(i=0;i<n;i++){
  g=newGame({seed:i*7919+3,mode:'score',lv:[2,2,2],first:i%3,lz:true}); if(dealGame) try{ dealGame(g); }catch(e){}
  var guard=0;
  while(g.phase!=='over'&&guard++<400){
    var who=g.turn;
    if(g.phase==='bid'){ gBid(g,bidEst(cntOf(ranksOf(g.cards[who])))>0.45?3:0); continue; }
    if(g.phase==='double'){ for(var p=0;p<3;p++) gDouble(g,p,1); continue; }
    if(g.phase!=='play'){ err++; console.log('phase',g.phase); break; }
    var S=simS(g), mv=policy(S,who,2), r=gPlay(g,who,idsForMove(g,who,mv),mv);
    if(!r.ok){ err++; if(err<6) console.log('非法',r.err,JSON.stringify(mv),g.wild); break; }
    if(mv.t&&(r.mv.t!==mv.t||r.mv.m!==mv.m)) mis++;
  }
  if(g.phase==='over'){ bombs+=g.bombs; if(!g.cards[g.land].length) wins++; } else err++;
}
console.log('整局',n,'地主勝',(100*wins/n).toFixed(1)+'%','每局炸彈',(bombs/n).toFixed(2),'錯',err,'解讀不符',mis,Date.now()-t0+'ms');
if(bad||err||mis) process.exit(1);
}
