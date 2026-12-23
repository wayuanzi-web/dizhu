// 合併殘局：原有關卡的順序不能動（過關紀錄用編號存），新關卡接在後面，依求解步數分三級。用法：node tools/make_puzzles.js 候選檔...
require('../test/load.js'); const fs=require('fs'), have=PUZZLES.map(p=>p.split('|').slice(0,2).join('|')), seen=new Set(have), nw=[];
for(const f of process.argv.slice(2)) for(const l of fs.readFileSync(f,'utf8').split('\n')) if(l[0]==='{'){ const o=JSON.parse(l), k=o.a+'|'+o.b; if(!seen.has(k)){ seen.add(k); nw.push([k,o.nodes]); } }
const need=300-have.length; nw.sort((a,b)=>a[1]-b[1]); const pick=[]; for(let i=0;i<need;i++) pick.push(nw[Math.floor(i*nw.length/need)]);
const all=have.map(k=>{ const [a,b]=k.split('|').map(parseCode), s=new Solver(900000); s.win(a,b,null); s.winning(a,b,null); return [k,s.nodes]; }).concat(pick);
const ord=all.map((x,i)=>[x[1],i]).sort((a,b)=>a[0]-b[0]), lv=[]; ord.forEach((x,r)=>lv[x[1]]=Math.floor(r*3/all.length));
fs.writeFileSync(__dirname+'/../src/72-puzzles.js',"'use strict';\n/* ===== 72-puzzles：殘局「你|對手|難度」（tools/make_puzzles.js 產生：只有一種領出必勝、照習慣出最小的會輸）。順序不能動 ===== */\nvar PUZZLES="+JSON.stringify(all.map((x,i)=>x[0]+'|'+lv[i]))+";\n");
console.log(all.length,[0,1,2].map(l=>lv.filter(x=>x===l).length),'原 60 關難度',lv.slice(0,60).join(''));
