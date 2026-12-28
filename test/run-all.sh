#!/bin/sh
# 全部測試：牌型與出牌產生、引擎自動對局、整局流程＋題目＋殘局、瀏覽器（390 與 1280 寬）
set -e
cd "$(dirname "$0")/.."
python3 build.py
node test/t1.js
node test/t2.js 1000
node test/t5.js
node test/t9.js
node test/t10.js
node test/t11.js 8000 500
node test/t12.js
node test/t13.js
node test/t14.js
node test/ui1.js 5 2
node test/ui2.js 390
node test/ui2.js 1280
node test/ui3.js
node test/ui4.js coach
node test/ui5.js
node test/ui6.js
node test/ui7.js
node test/ui8.js
node test/ui9.js
node test/ui10.js
node test/ui11.js
node test/web.js
