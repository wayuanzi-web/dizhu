// 網頁 App 版：manifest、圖示、分享鈕、離線開啟
const { chromium } = require('playwright'), http=require('http'), fs=require('fs'), path=require('path'), root=path.join(__dirname,'..');
const T={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
const s=http.createServer((q,r)=>{ let f=path.join(root,decodeURIComponent(q.url.split('?')[0])); if(f.endsWith('/')) f+='index.html'; fs.readFile(f,(e,d)=>{ r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'}); r.end(d); }); }).listen(8123,async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}), c=await b.newContext({viewport:{width:390,height:844}}), p=await c.newPage(), bad=[]; p.on('pageerror',e=>bad.push(e.message));
  await p.goto('http://localhost:8123/'); await p.evaluate(()=>navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(500);
  const m=await p.evaluate(async()=>{ const j=await (await fetch('manifest.webmanifest')).json(); return (await Promise.all(j.icons.map(i=>fetch(i.src)))).every(r=>r.ok)&&(await fetch('icons/og.png')).ok; }); if(!m) bad.push('manifest 或圖示');
  await p.click('#nav [data-v="set"]'); if(!await p.$('#webShare')||!await p.$('#webInst')) bad.push('沒有分享或安裝鈕'); await p.click('#webInst'); await p.screenshot({path:'/tmp/webset.png'});
  s.closeAllConnections(); await new Promise(r=>s.close(r)); await p.reload(); await p.waitForTimeout(500); if(!await p.evaluate(()=>typeof G==='object'&&!!G&&G.cards.length===3)) bad.push('離線打不開');
  console.log(bad.length?'失敗 '+bad.join('、'):'網頁 App 測試通過'); await b.close(); process.exit(bad.length?1:0); });
