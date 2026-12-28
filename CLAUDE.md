# 地主軍師 開發說明

- 原始碼在 `src/`，`NN-*.js` 依檔名串接；`src/web/` 是網頁 App 專用（分享、安裝、離線）。
- 根目錄的 `index.html`、`sw.js`、`manifest.webmanifest` 是建置產物，不要直接改。
- 改完：`python3 build.py`，再 `sh test/run-all.sh`（需要 node、playwright、Google Chrome）。
- 首次上線之後走 PR：開分支 → 推 → CI 的 `test` 通過 → 合併；GitHub Pages 從 `main` 根目錄發布。
- 改打法（`30-policy.js`）要用同樣的牌配對比較（`test/t8.js`），確定變強才採用。
- 存檔鍵：`dizhu-set-1`、`dizhu-stats-1`、`dizhu-learn-1`、`dizhu-hand-1`；改格式要能讀舊存檔。
- 大師（DouZero-WP）：`src/55-net.js`（編碼＋推論）、`model/*.bin`（12 位元權重，`tools/export_model.py` 產生，Apache-2.0，授權在 `model/`）。改編碼要過 `test/t10.js`；勝率校正表 `NET_CAL` 用 `test/netcal.js` 檢查。
- 實力比較：`node test/arena.js 地主 農民 種子 秒數`（novice policy high champ net），同樣的種子是同樣的牌。
- 癩子（`src/35-wild.js`）：出法多 `v`（當成的牌）、`s`（炸彈等級）；沒有 `S.wild` 時行為不變。改出牌產生要過 `test/t11.js`（對照暴力列舉），強度用 `test/wildst.js`。癩子局不用大師、不讀牌。
- 殘局精算（`src/46-exact.js`）：三家明牌精確求解，只給打完後的檢討用；結果存 `G.exact`。改它要過 `test/t12.js`（對照另寫的笨方法）。不支援癩子。
- 小農民腦（`src/56-farm.js`，權重 `src/57-farmw.js` 是產物）：高手當農民時用，由 DouZero-WP 蒸餾。重訓：`tools/farm_data.js` 產教材 → `tools/farm_train.py` → `tools/farm_pack.py`；改編碼要兩邊一起改並過 `test/t13.js`，強度用 `node test/arena.js net farm`。
- 教練勝率：`COACH_CAL`（`40-sim.js`）把模擬勝率校正成實際會贏的比例，資料由 `test/coachcal.js` 打整局產生；評分用原始差距。改了電腦打法、`rollout` 或讀牌，要重跑它重訂。叫牌線索是 `bidClue`→`bidFit`。
- iPhone 檢查：`sh test/webkit.sh` 用 Safari 核心跑畫面測試（不在 CI）；`node test/perf.js 5` 把 CPU 調慢 5 倍量卡頓。
