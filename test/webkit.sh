#!/bin/sh
# 用 WebKit（iPhone Safari 的核心）跑畫面測試；要先 npx playwright install webkit。用法：sh test/webkit.sh [ui1 ui7 …]
cd "$(dirname "$0")"; mkdir -p _wk; r=0
for f in ${@:-ui1 ui2 ui3 ui4 ui5 ui6 ui7 ui8 ui9 ui10 ui11 web}; do
  sed "s/{ *chromium *}/{ webkit: chromium }/; s/executablePath:[^,}]*,\?//; s/args:\[[^]]*\],\?//; s#__dirname+'/\.\./#__dirname+'/../../#g; s#__dirname,'\.\.'#__dirname,'../..'#g; s#'\./load#'../load#g" $f.js > _wk/$f.js
  if node _wk/$f.js > _wk/$f.log 2>&1; then echo "ok   $f"; else echo "FAIL $f"; tail -3 _wk/$f.log; r=1; fi
done; exit $r
