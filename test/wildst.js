/* 癩子玩法各級電腦實力（同樣的牌，換位置）：node test/wildst.js 地主級 農民級 局數 */
require('./load.js'); var A=+process.argv[2],B=+process.argv[3],N=+process.argv[4]||200,w=0,mx=0;
for(var i=0;i<N;i++){ var g=newGame({seed:i*31+5,mode:'score',lv:[2,2,2],first:i%3,lz:true}); if(!g.cards) dealGame(g);
 while(g.phase==='bid') gBid(g,bidEst(cntOf(ranksOf(g.cards[g.turn])))>0.45?3:0);
 while(g.phase==='play'){ var p=g.turn,l=p===g.land?A:B,S=simS(g),t=Date.now(),mv=l>=3?mcChoose(S,p,p===g.land?null:g.botLeft,90,i*131+g.hist.length,g.hist,[l,l,l]):policy(S,p,l); mx=Math.max(mx,Date.now()-t); var r=gPlay(g,p,idsForMove(g,p,mv),mv); if(!r.ok) throw r.err; }
 if(!g.cards[g.land].length) w++; }
console.log('地主',A,'農民',B,'地主勝',(100*w/N).toFixed(1)+'% ±'+(100*Math.sqrt(w/N*(1-w/N)/N)).toFixed(1),'最慢一手',mx+'ms');
