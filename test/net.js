// 載入模型（node 用）
const fs=require('fs'),path=require('path');
NET_FILES.forEach((n,i)=>{ const b=fs.readFileSync(path.join(__dirname,'..','model',n+'.bin')); NETS[i]=netParse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),i); });
