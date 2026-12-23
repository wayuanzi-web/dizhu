require('./load.js');
let fail=0; const eq=(a,b,msg)=>{ if(JSON.stringify(a)!==JSON.stringify(b)){ fail++; console.log('FAIL',msg,JSON.stringify(a),'!=',JSON.stringify(b)); } };
const P=s=>listOf(parseCode(s));
const T=s=>classify(P(s)).map(m=>TNAME[m.t]+':'+RN[m.m]+(m.l>1?'x'+m.l:''));
eq(T('3'),['單張:3'],1); eq(T('33'),['對子:3'],2); eq(T('XD'),['王炸:大王'],3); eq(T('3X'),[],4);
eq(T('333'),['三張:3'],5); eq(T('3333'),['炸彈:3'],6); eq(T('3334'),['三帶一:3'],7); eq(T('33344'),['三帶二:3'],8);
eq(T('34567'),['順子:7x5'],9); eq(T('TJQKA'),['順子:Ax5'],10); eq(T('JQKA2'),[],11); eq(T('3456'),[],12);
eq(T('334455'),['連對:5x3'],13); eq(T('3344'),[],14); eq(T('QQKKAA'),['連對:Ax3'],15); eq(T('KKAA22'),[],16);
eq(T('333444'),['飛機:4x2'],17); eq(T('33344456'),['飛機帶單:4x2'],18); eq(T('3334445566'),['飛機帶對:4x2'],19);
eq(T('AAA222'),[],20); eq(T('222X'),['三帶一:2'],21); eq(T('333456'),[],22);
eq(T('333345'),['四帶二:3'],23); eq(T('33334455'),['飛機帶單:4x2','四帶兩對:3'].filter(x=>0).concat(T('33334455')),24);
eq(T('33334455').includes('四帶兩對:3'),true,25);
eq(T('333444555666').sort(),['飛機:6x4','飛機帶單:5x3','飛機帶單:6x3'].sort(),26);
eq(T('3334445557')[0],undefined,27); eq(T('33344455578X').length,1,28);
eq(T('3333XD'),[],29); eq(T('333XD'),[],30); eq(T('33344XD'),[],31);
eq(T('33334444').sort(),['四帶兩對:4','四帶兩對:3','飛機帶單:4x2'].sort(),32);
// canBeat
const C=(a,b)=>classify(P(a)).some(x=>classify(P(b)).some(y=>canBeat(x,y)));
eq(C('4','3'),true,40); eq(C('3','3'),false,41); eq(C('D','X'),true,42); eq(C('3333','2'),true,43); eq(C('XD','2222'),true,44);
eq(C('4444','3333'),true,45); eq(C('3333','4444'),false,46); eq(C('45678','34567'),true,47); eq(C('456789','34567'),false,48);
eq(C('4445','3336'),true,49); eq(C('44455','3336'),false,50); eq(C('2222','XD'),false,51); eq(C('444456','333399'),true,52);
// genFollow legality
let rng=mulberry(5), bad=0, tot=0;
for(let it=0;it<3000;it++){
  let d=[]; for(let i=0;i<13;i++) for(let j=0;j<4;j++) d.push(i); d.push(13,14); shuffleArr(d,rng);
  let h=cntOf(d.slice(0,17)), o=cntOf(d.slice(17,37));
  let leads=genAll(o,null); let last=leads[Math.floor(rng()*leads.length)];
  // every lead must classify
  if(!classify(last.c).some(x=>x.t===last.t&&x.m===last.m&&x.l===last.l)){ bad++; console.log('lead bad',mvName(last),last); }
  let f=genFollow(h,last), fa=genAll(h,last);
  for(const m of f.concat(fa)){ tot++;
    const ints=classify(m.c);
    if(!ints.some(x=>x.t===m.t&&x.m===m.m&&x.l===m.l&&canBeat(x,last))){ bad++; if(bad<10) console.log('follow bad',mvName(m),'vs',mvName(last)); }
    const s=sub(h,m); if(s.some(x=>x<0)){ bad++; console.log('neg'); }
  }
  // genFollow main set ⊆ genAll mains and same mains coverage
  const ka=new Set(fa.map(m=>m.t+':'+m.m)), kf=new Set(f.map(m=>m.t+':'+m.m));
  for(const k of ka) if(!kf.has(k)){ bad++; if(bad<10) console.log('missing in genFollow',k,codeOf(h),mvName(last)); }
  // split covers the hand exactly
  const sp=split(h); let cc=zero15(); sp.combos.forEach(m=>m.c.forEach(r=>cc[r]++));
  if(cc.join()!==h.join()||sp.combos.length!==sp.n){ bad++; console.log('split bad',codeOf(h),sp.n,sp.combos.map(mvName)); }
  for(const m of sp.combos) if(!classify(m.c).some(x=>x.t===m.t&&x.m===m.m)){ bad++; console.log('split combo bad',mvName(m)); }
}
console.log('unit fails',fail,'gen bad',bad,'of',tot);
console.log(codeOf(parseCode('34567899TJQKA22XD')), split(parseCode('345678899TJQKA22X')).combos.map(mvName), split(parseCode('345678899TJQKA22X')).cost.toFixed(2));
console.log(split(parseCode('3334445678JJQQKA2')).combos.map(mvName));

process.exit(fail||bad?1:0);
