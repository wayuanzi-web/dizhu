'use strict';
/* ===== 56-farm：小農民腦 =====
   用 DouZero-WP（Apache-2.0）當老師教出來的小網路，給「高手」電腦農民選牌；權重在 57-farmw.js，直接放在頁面裡，不用下載。
   只看自己看得到的東西：自己的牌、已出的牌、張數、要壓的牌。編碼要跟 tools/farm_train.py 一致（test/t13.js 會核對）。 */
var FARM_W=null, FARM=null;
function farmState(S,me,by){
  var L=S.land, mate=3-me-L, last=S.last&&S.lw!==me?S.last:null;
  return S.h[me].concat(unseenOf(S,me),last?cntOf(last.c):zero15(),by[L],by[mate],[last?(S.lw===L?1:2):0,S.n[L],S.n[mate],Math.min(5,S.bombs),nextP(me)===L?1:0,last?last.t:0,last?last.m:0]);
}
function farmBy(hist){ var by=[zero15(),zero15(),zero15()]; hist.forEach(function(e){ e.mv.c.forEach(function(r){ by[e.who][r]++; }); }); return by; }
/* 權重：每層一個 {n 列, m 行, 每列一個倍率, 8 位元數字}；文字是 base64 */
function farmLoad(){
  if(FARM||!FARM_W) return FARM;
  var o={};
  FARM_W.forEach(function(w){
    var s=atob(w.d), sc=new Float32Array(w.s), out=new Float32Array(w.n*w.m), i, j, k=0, v;
    for(i=0;i<w.n;i++) for(j=0;j<w.m;j++){ v=s.charCodeAt(k++); out[i*w.m+j]=(v>127?v-256:v)*sc[i]; }
    o[w.k]=out; if(w.b) o[w.k+'b']=new Float32Array(w.b);
  });
  o.H=o.ab.length; return FARM=o;
}
/* a、b 存成「輸入 × 隱藏」，輸入幾乎都是 0/1，只加有值的那幾列 */
function farmQ(S,me,by,mvs){
  var F=farmLoad(), H=F.H, st=farmState(S,me,by), base=F.ab.slice(), i, j, k, out=[];
  function add(x,W,row,v){ var p=row*H; for(var q=0;q<H;q++) x[q]+=W[p+q]*v; }
  function th(x,W,o,c,at){ var r, t; for(r=0;r<13;r++) for(t=0;t<c[at+r];t++) add(x,W,o+r*4+t,1); if(c[at+13]) add(x,W,o+52,1); if(c[at+14]) add(x,W,o+53,1); }
  for(i=0;i<5;i++) th(base,F.a,i*54,st,i*15);
  var o=270; [[75,3],[76,21],[77,18],[78,6],[79,2],[80,15]].forEach(function(z){ add(base,F.a,o+Math.max(0,Math.min(z[1]-1,st[z[0]])),1); o+=z[1]; });
  for(i=0;i<mvs.length;i++){
    var m=mvs[i], c=cntOf(m.c), h=sub(S.h[me],m), sp=split(h), x=base.slice(), y=0;
    th(x,F.b,0,c,0); th(x,F.b,54,h,0); add(x,F.b,108+Math.min(14,sp.n),1);
    add(x,F.b,123,(Math.max(0,Math.min(255,Math.round((sp.cost+6)*8)))/8-6)/8); if(!m.t) add(x,F.b,124,1);
    for(j=0;j<48;j++){ var s=F.cb[j], p=j*H; for(k=0;k<H;k++) if(x[k]>0) s+=F.c[p+k]*x[k]; if(s>0) y+=F.d[j]*s; }
    out.push(y+F.db[0]);
  }
  return out;
}
function farmMoves(S,me){
  var free=!S.last||S.lw===me, seen={}, out=genAll(S.h[me],free?null:S.last).filter(function(m){ var k=mvKey(m); if(seen[k]) return false; return seen[k]=1; });
  if(!free) out.push(PASS); return out;
}
function farmPick(S,me,by){
  var mvs=farmMoves(S,me), i, b=0; if(mvs.length===1) return mvs[0];
  for(i=0;i<mvs.length;i++) if(mvs[i].c.length===S.n[me]) return mvs[i];
  var q=farmQ(S,me,by,mvs); for(i=1;i<q.length;i++) if(q[i]>q[b]) b=i;
  return mvs[b];
}
