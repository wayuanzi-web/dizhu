#!/usr/bin/env python3
"""src/ → dist/index.html（Artifact 版、測試用）與根目錄的網頁 App（index.html、sw.js、manifest.webmanifest）"""
import os, glob, json, hashlib
here=os.path.dirname(os.path.abspath(__file__)); src=os.path.join(here,'src'); URL='https://wayuanzi-web.github.io/dizhu/'
rd=lambda *p: open(os.path.join(src,*p),encoding='utf8').read()
def wr(p,t):
    p=os.path.join(here,p); os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'w',encoding='utf8').write(t)
js=''.join(rd(os.path.basename(f))+'\n' for f in sorted(glob.glob(os.path.join(src,'[0-9][0-9]-*.js'))))
assert '</script' not in js
head,foot=rd('00-head.html'),rd('99-foot.html')
wr('dist/index.html',head+js+foot)
assert head.count('<style>')==1
page=head.replace('<style>',rd('web','head.html')+'<style>')+js+rd('web','web.js')+foot
page=page.replace('__URL__',URL)
wr('index.html',page)
wr('sw.js',rd('web','sw.js').replace('__VER__',hashlib.sha1((page+rd('web','sw.js')).encode()).hexdigest()[:10]))
wr('manifest.webmanifest',json.dumps({"name":"地主軍師","short_name":"地主軍師","lang":"zh-Hant","start_url":"./","scope":"./","display":"standalone","orientation":"portrait","background_color":"#0f3b38","theme_color":"#0a2a29","icons":[{"src":"icons/icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},ensure_ascii=False,indent=1)+'\n')
print('dist/index.html',len((head+js+foot).encode()),'bytes；index.html',len(page.encode()),'bytes')
