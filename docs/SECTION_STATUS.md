# Section 開發及驗收狀態

更新：2026-11-24。此表採用新版教材轉譯規範；歷史「已上線」不代表已通過新標準。

| Section | 正式網站 | 新規範下的狀態 | 下一步 |
|---|---|---|---|
| S1 5.1 | 保留原版 | 已來源審計，待模型改造 | 輸入／圖像同源，分割填補及定義探索 |
| S1 5.2 | 保留原版 | 已來源審計，待針對改善 | 截面比較量、一般底形、高標記及實測 |
| S1 5.3 | 保留原版 | 深度改造本地審查版；數學及指定瀏覽器檢查通過 | 教師審查、實體iPad觸控／課堂觀察；未獲准部署 |
| S1 5.4 | 保留原版 | 已來源審計，待模型改造 | 同源立體／展開／側面條及合法生成題 |

永久規範：[NOTES_TO_INTERACTIVE](NOTES_TO_INTERACTIVE.md)。
四節基線：[Chapter 5 audit](audits/S1_CH05_TEACHING_QUALITY_AUDIT.md)。
5.3：[Blueprint](blueprints/S1_5_3_VOLUME_OF_PRISMS.md)、[驗證與限制](audits/S1_5_3_REDESIGN_VERIFICATION.md)。

5.3使用既有路徑，故正式課程導航無須改連結；本次沒有更動既有導向正式網站的課程資料。先前S1 Chapter 1–4的未提交檔案和導航修改未納入本次提交，也沒有批量續作新章節。

5.1、5.2 及 5.4 深度改造已有本地審查版。見[操作及數學驗證紀錄](audits/S1_CH05_DEEP_REDESIGN_QA.md)。正式站版本以 GitHub Pages 部署狀態為準。

Chapter 5 整合版已完成跨節模型接線及代表性瀏覽器回歸，待人工驗收。見[整合 QA 紀錄](audits/S1_CH05_INTEGRATION_QA.md)。

- S1 6.1 Polynomials — teacher review. See [design blueprint](blueprints/S1_6_1_POLYNOMIALS.md) and [QA evidence](audits/S1_6_1_QA.md).

- S1 Chapter 6 classroom upgrade — 6.1–6.3 and chapter review available locally for teacher acceptance. See [mathematics and classroom QA](audits/S1_6_DIRECT_QA.md).

## 中一第 7–14 章

第 7–14 章的 28 小節及 8 個全章複習頁納入中一全年發布版本。公開複習頁直接開啟原創全章模擬；校本題庫由本機審閱伺服器提供。逐章課堂操作、數學測試及題庫覆蓋見[整合驗證報告](audits/S1_CH07_14_REVIEW_QA.md)。第 1–14 章的漸進揭示改動見[教學展示驗證](audits/S1_PROGRESSIVE_REVEAL_QA.md)。

| 章 | 核心操作 |
|---|---|
| 7 一元一次方程（二） | 方程同乘同除、拖移及分配代數項、比較建模及年齡時間線 |
| 8 統計（一） | 編輯同源數據、操作圖表、分類及還原莖葉圖 |
| 9 百分法（一） | 切換比較基準、反求原值、比較盈虧及折扣 |
| 10 坐標簡介 | 移動坐標點、量度距離、分割面積及作坐標變換 |
| 11 與直線和三角形相關的角 | 操作交線、截線、平行條件及拼合內角 |
| 12 全等三角形 | 疊合、對應頂點、建構全等條件及找反例 |
| 13 數值估算 | 定位有效數字、數線取近似值、比較購物估算的界限 |
| 14 率、比和比例 | 單位轉換、等值比、連比、比例尺及正反比例 |

## 中一協作審查候選版

第 11.2 節完成四角色協作的首批驗證。第 1–14 章之後完成跨章審查並保留本機候選版本。改動、測試證據及待驗收項目見 [中一全年教學品質審查](audits/S1_MULTI_AGENT_TEACHING_QA.md)。

## 面積和體積主題

中一第 5 章現有正式版。中二第 13 章的五節及中三第 4 章的四節接續校本課程，各設全章原創複習。課程範圍及本機候選版的驗證紀錄見[中二及中三面積和體積 QA](audits/S2_S3_AREAS_AND_VOLUMES_QA.md)。

2026-12-02 的本機試用版新增中三 4.1 拆分正方體、4.2 圓錐量杯、中四 12.1 三角形面積、中五 29.2C 直線與平面的交角、中六 31.1B 三角形面積比。中五及中六按當屆進度表和書商課本定位。各活動、實測環境、修正和待課堂驗證的問題見[本批試教記錄](audits/S3_S6_MEASUREMENT_TRIAL.md)。

各年級陸續補完的教材及其獨立審查記錄在[中三全年進度](audits/S3_YEAR_PROGRESS.md)。所有年級教材完成之後的 UI 改版參考及實測基線見[全站介面研究](audits/FULL_SITE_UI_REFERENCE.md)。

## 2026-12-04 · S1–S6 章節本機覆蓋

六級共 259 個小節及 69 個全章複習入口均已接上課程目錄。高中本輪補上 104 個小節。本機可試用狀態、實際瀏覽器檢查範圍、獨立數學覆核及待教師試教項目見[高中整合驗收紀錄](audits/SENIOR_LOCAL_COVERAGE.md)。
