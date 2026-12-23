/* ===== 網頁 App 專用：分享、安裝、離線（Artifact 版不含這段） ===== */
(function(){
  var URL0='__URL__', evt=null, standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); evt=e; });
  var old=renderSet;
  renderSet=function(){
    old();
    var d=document.createElement('div'); d.style.cssText='display:flex;gap:8px;margin:8px 0';
    d.innerHTML='<button class="btn" id="webShare">分享給朋友</button>'+(standalone?'':'<button class="btn" id="webInst">加到主畫面</button>');
    $('v-set').querySelector('h2').after(d);
  };
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('#webShare,#webInst'); if(!b) return;
    if(b.id==='webShare'){
      var u=URL0+'?openExternalBrowser=1';                 /* LINE 會改用手機瀏覽器開，才能裝到主畫面 */
      if(navigator.share) navigator.share({title:'地主軍師',text:'鬥地主，旁邊有教練',url:u}).catch(function(){}); else copyText(u);
    } else if(evt){ evt.prompt(); evt=null; }
    else toast(/iPhone|iPad/.test(navigator.userAgent)?'按 Safari 的分享鈕，選「加入主畫面」':'從瀏覽器選單選「安裝」或「加到主畫面」');
  });
  if('serviceWorker' in navigator&&window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(function(){});
})();
