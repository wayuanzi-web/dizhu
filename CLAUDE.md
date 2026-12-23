# 地主軍師 開發說明

- 原始碼在 `src/`，`NN-*.js` 依檔名串接；`src/web/` 是網頁 App 專用（分享、安裝、離線）。
- 根目錄的 `index.html`、`sw.js`、`manifest.webmanifest` 是建置產物，不要直接改。
- 改完：`python3 build.py`，再 `sh test/run-all.sh`（需要 node、playwright、Google Chrome）。
- 首次上線之後走 PR：開分支 → 推 → CI 的 `test` 通過 → 合併；GitHub Pages 從 `main` 根目錄發布。
- 改打法（`30-policy.js`）要用同樣的牌配對比較（`test/t8.js`），確定變強才採用。
- 存檔鍵：`dizhu-set-1`、`dizhu-stats-1`、`dizhu-learn-1`、`dizhu-hand-1`；改格式要能讀舊存檔。
