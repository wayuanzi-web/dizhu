'use strict';
/* ===== 55-net：DouZero-WP 類神經網路（權重 Apache-2.0，kwai/DouZero）。特徵編碼照原論文，推論自己寫，不用外部函式庫 =====
   三個模型：地主、地主下家（down）、地主上家（up）。輸出約 −1～1，(q+1)/2 當作模型估的勝率。 */
var NETS=[null,null,null], NET_FILES=['landlord','landlord_down','landlord_up'];
function netParse(buf,seat){
  var nx=seat?484:373, dims=[[512,162],[512,128],[512,nx+128],[512,512],[512,512],[512,512],[512,512],[1,512]];
  var bl=[512,512,512,512,512,512,1], fp=0, i, r, c, N={b:[],m:[],nx:nx}, nf=0;
  bl.forEach(function(x){ nf+=x; }); dims.forEach(function(d){ nf+=d[0]; });
  var ni=0; dims.forEach(function(d){ ni+=d[0]*d[1]; });
  if(buf.byteLength!==nf*4+ni*1.5) throw new Error('模型檔大小不對');
  var F=new Float32Array(buf,0,nf), U=new Uint8Array(buf,nf*4), qp=0;
  var Q=function(k){ var o=(k>>1)*3; return (k&1?(U[o+1]>>4)|(U[o+2]<<4):U[o]|((U[o+1]&15)<<8))-2048; };
  bl.forEach(function(x){ N.b.push(F.slice(fp,fp+x)); fp+=x; });
  dims.forEach(function(d){          /* 存成「每個輸入一段」，輸入是 0 就整段跳過 */
    var R=d[0], C=d[1], m=new Float32Array(R*C);
    for(r=0;r<R;r++){ var s=F[fp+r]; for(c=0;c<C;c++) m[c*R+r]=Q(qp+r*C+c)*s; }
    fp+=R; qp+=R*C; N.m.push(m);
  });
  return N;
}
function netReady(){ return !!(NETS[0]&&NETS[1]&&NETS[2]); }
function addCol(y,m,j,v,n){ var o=j*n, i; if(v===1) for(i=0;i<n;i++) y[i]+=m[o+i]; else for(i=0;i<n;i++) y[i]+=m[o+i]*v; }
function putCards(x,o,c){ for(var i=0;i<13;i++) for(var k=0;k<c[i];k++) x[o+i*4+k]=1; if(c[13]) x[o+52]=1; if(c[14]) x[o+53]=1; }
/* 看得到的資訊 → 特徵。hist：[{who,mv}]；hand：自己的牌計數 */
function netState(land,me,hand,hist){
  var seat=(me-land+3)%3, p=[zero15(),zero15(),zero15()], lastBy=[null,null,null], bombs=0, n=[20,17,17], i, j, s, mv;
  for(i=0;i<hist.length;i++){
    s=(hist[i].who-land+3)%3; mv=hist[i].mv; lastBy[s]=mv;
    for(j=0;j<mv.c.length;j++) p[s][mv.c[j]]++; n[s]-=mv.c.length; if(mv.t>=T_B) bombs++;
  }
  var oth=zero15(), last=null, L=hist.length;
  for(i=0;i<15;i++) oth[i]=(i<13?4:1)-hand[i]-p[0][i]-p[1][i]-p[2][i];
  if(L){ last=hist[L-1].mv; if(!last.t&&L>1) last=hist[L-2].mv; }
  var C=function(m){ return m?cntOf(m.c):zero15(); }, x=new Float32Array(seat?484:373), o=0;
  var put=function(c){ putCards(x,o,c); o+=54; }, one=function(k,mx){ x[o+(k-1+mx)%mx]=1; o+=mx; };
  put(hand); put(oth);
  if(seat===0){ put(C(last)); put(p[2]); put(p[1]); one(n[2],17); one(n[1],17); }
  else { var mt=3-seat; put(p[0]); put(p[mt]); put(C(last)); put(C(lastBy[0])); put(C(lastBy[mt])); one(n[0],20); one(n[mt],17); }
  x[o+Math.min(14,bombs)]=1; o+=15;
  var z=new Float32Array(810), h=hist.slice(-15), k0=15-h.length;
  for(i=0;i<h.length;i++) putCards(z,(k0+i)*54,cntOf(h[i].mv.c));
  return {seat:seat,x:x,z:z,ao:o};
}
/* 每個出法一個分數 */
function netEval(F,moves){
  var N=NETS[F.seat], M=N.m, B=N.b, t, i, j, k, g=new Float32Array(512), h=new Float32Array(128), c=new Float32Array(128);
  for(t=0;t<5;t++){
    g.set(B[0]);
    for(j=0;j<162;j++) if(F.z[t*162+j]) addCol(g,M[0],j,1,512);
    for(j=0;j<128;j++) if(h[j]) addCol(g,M[1],j,h[j],512);
    for(i=0;i<128;i++){                                       /* 閘的順序：輸入、輸出、遺忘、內容 */
      var it=1/(1+Math.exp(-g[i])), ot=1/(1+Math.exp(-g[128+i])), ft=1/(1+Math.exp(-g[256+i]));
      c[i]=ft*c[i]+it*Math.tanh(g[384+i]); h[i]=ot*Math.tanh(c[i]);
    }
  }
  var base=new Float32Array(B[1]); for(j=0;j<128;j++) addCol(base,M[2],j,h[j],512);
  for(j=0;j<F.x.length;j++) if(F.x[j]) addCol(base,M[2],128+j,F.x[j],512);
  var out=[], a=new Float32Array(512), b=new Float32Array(512), ax=new Float32Array(54), q, tmp;
  for(k=0;k<moves.length;k++){
    a.set(base); ax.fill(0); putCards(ax,0,cntOf(moves[k].c));
    for(j=0;j<54;j++) if(ax[j]) addCol(a,M[2],128+F.ao+j,1,512);
    for(t=3;t<=6;t++){ b.set(B[t-1]); for(j=0;j<512;j++) if(a[j]>0) addCol(b,M[t],j,a[j],512); tmp=a; a=b; b=tmp; }
    q=B[6][0]; for(j=0;j<512;j++) if(a[j]>0) q+=M[7][j]*a[j];
    out.push(q);
  }
  return out;
}
/* 模型學過的所有合法出法（我們多允許的「飛機帶主體第 4 張」它沒學過，不列） */
function netMoves(hand,last){
  var seen={}, out=[];
  genAll(hand,last&&last.t?last:null).forEach(function(m){
    if(m.t===T_PL1){ var c=cntOf(m.c); for(var i=m.m-m.l+1;i<=m.m;i++) if(c[i]>3) return; }
    var k=m.c.slice().sort(function(a,b){ return a-b; }).join('.'); if(!seen[k]){ seen[k]=1; out.push(m); }
  });
  if(last&&last.t) out.push(PASS);
  return out;
}
/* 出牌：回傳 {moves, q, best}；last 為 null 表示自由出牌 */
function netPlay(land,me,hand,hist,last){
  var mv=netMoves(hand,last), q=mv.length>1?netEval(netState(land,me,hand,hist),mv):[0], b=0, i;
  for(i=1;i<q.length;i++) if(q[i]>q[b]) b=i;
  return {moves:mv,q:q,best:b};
}

/* 模型分數 → 勝率。它是用「隨機指定地主」練的，實際地主都是牌好的人，所以原始數字對農民太樂觀；
   用大師對打的實際輸贏校正（test/netcal.js） */
var NET_CAL=[[[0,0],[4,4.5],[15,17],[25,29],[35,40],[45,51],[55,59],[65,71],[75,79],[85,88],[96,98],[100,100]],
             [[0,0],[2,2],[15,11],[25,16],[35,21],[45,28],[55,36],[65,45],[75,55],[85,70],[97,93],[100,100]]];
function netRate(q,isL){
  var t=NET_CAL[isL?0:1], p=Math.max(0,Math.min(100,(q+1)*50)), i=1;
  while(i<t.length-1&&t[i][0]<p) i++;
  return (t[i-1][1]+(t[i][1]-t[i-1][1])*(p-t[i-1][0])/(t[i][0]-t[i-1][0]))/100;
}
/* 跟 Evaluator 同樣的介面，教練畫面與檢討共用 */
function NetEval(o,isL){ this.net=1; this.cands=o.moves; this.q=o.q; this.b=o.best; this.isL=isL; this.k=this.maxK=1; this.pt=null; this.read=null; }
NetEval.prototype.step=function(){ return true; };
NetEval.prototype.disp=function(i){ return this.rate(i); };
NetEval.prototype.rate=function(i){ return netRate(this.q[i],this.isL); };
NetEval.prototype.bestIdx=function(){ return this.b; };

/* 模型檔：第一次用到才下載，存在瀏覽器自己的快取，之後離線也能用 */
var NETL={state:'',got:0,cbs:[]}, NET_SIZE=6793752, NET_CACHE='dzmodel-1';
function netLoad(cb,cacheOnly){
  if(netReady()){ if(cb) cb(true); return; }
  if(cb) NETL.cbs.push(cb);
  if(NETL.state==='load') return;
  NETL.state='load'; NETL.got=0;
  var fin=function(ok){ NETL.state=ok?'ok':(cacheOnly?'':'err'); var c=NETL.cbs; NETL.cbs=[]; c.forEach(function(f){ f(ok); }); };
  var store=(typeof caches!=='undefined')?caches.open(NET_CACHE).catch(function(){ return null; }):Promise.resolve(null);
  var one=function(ch,i){
    var u='model/'+NET_FILES[i]+'.bin';
    return (ch?ch.match(u):Promise.resolve(null)).then(function(r){
      if(r) return r.arrayBuffer();
      if(cacheOnly) throw new Error('還沒下載');
      return fetch(u).then(function(r2){
        if(!r2.ok||!r2.body) throw new Error('下載失敗');
        var rd=r2.body.getReader(), parts=[], n=0;
        return (function next(){ return rd.read().then(function(x){ if(x.done) return; parts.push(x.value); n+=x.value.length; NETL.got+=x.value.length; if(typeof netProgress==='function') netProgress(); return next(); }); })().then(function(){
          var a=new Uint8Array(n), o=0; parts.forEach(function(q){ a.set(q,o); o+=q.length; });
          netParse(a.buffer,i);                     /* 大小不對會丟錯，不存壞檔 */
          return (ch?ch.put(u,new Response(a.buffer.slice(0))):Promise.resolve()).catch(function(){}).then(function(){ return a.buffer; });
        });
      });
    }).then(function(buf){ NETS[i]=netParse(buf,i); });
  };
  store.then(function(ch){ return one(ch,0).then(function(){ return one(ch,1); }).then(function(){ return one(ch,2); }); }).then(function(){ fin(true); },function(){ fin(false); });
}
