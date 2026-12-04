# Roadmap

1. Review Chapter 5 locally with a teacher. Prioritise unresolved device, net, practice and slicing checks in the integration QA report.
2. After manual approval, publish the approved commit and verify deployed Pages assets and navigation.
3. Use the verified Chapter 5 patterns to plan the next section. Delay bulk S1–S6 generation until the chapter passes review.

## S1 Chapters 7–14

1. 審閱 28 個實驗室、8 個 Chapter Review，以及中一全年導航。按[整合驗證報告](audits/S1_CH07_14_REVIEW_QA.md)覆核優先項目。
2. 使用實體 iPad 及手機檢查觸控和課堂投影。以實際課堂觀察確認互動是否有助學生解釋及遷移。
3. 按現有來源清單增補書面題及尚未覆蓋的小節。保留題圖、原有分數、評分準則及逐題核對。維持本機審閱。

## 跨年級主題開發

面積和體積由中一第 5 章延伸至中二第 13 章及中三第 4 章。兩章本機候選版使用同一套正交投影、分階段揭示及原創圖題，保留校本章節順序。核對當屆進度表後，把三角形面積留在高中的解三角形主題。面積和體積的審查證據與覆核範圍見[主題 QA 紀錄](audits/S2_S3_AREAS_AND_VOLUMES_QA.md)。

目前的批次狀態、優先原則及早期章節改善入口見[項目管理與教學品質標準](PROJECT_MANAGEMENT_STANDARD.md)。

## 按年級補完章節（2026-11-30）

中一的 47 個小節及 14 個複習入口均能開啟。其逐節教學證據仍見中一審查紀錄。接下來按中二校本筆記的章、節次序開發，本機入口和實際驗收狀態見[中二進度表](audits/S2_YEAR_PROGRESS.md)。

## 中一、中二課堂操作改進（2026-12-01）

逐章分析記錄在中一及中二的機會矩陣，已經合入舊入口的功能、數學驗算及課堂試用問題見[本機試用紀錄](audits/S1_S2_INTEGRATED_REFINEMENTS_2026_12_01.md)。

## 中三至中六量度主題（2026-12-02）

已核對中三至中六全年校本進度表及書冊章號。中五和中六缺少學生版筆記時，按教師指示使用相應書商教材。中三稜錐與圓錐、中四三角形面積、中五直線與平面交角及中六面積比的[課堂試用與驗證](audits/S3_S6_MEASUREMENT_TRIAL.md)可與[課程來源交接](audits/S3_S6_CURRICULUM_HANDOFF.md)一併閱讀。

## 全年級教材及其後的全站前端工作

教師於 2026-12-02 指定先補齊各級互動教材，然後整合全站視覺及操作。章節開發依校本教學次序從中三第一章繼續。每批留下可單獨試教的網址、學生活動、數學驗算和獨立瀏覽器結果，後續章節可接續開發。正式站的發布授權另行記錄。

| 年級 | 本輪開始時已連到本機教學頁 | 續作位置 |
|---|---:|---|
| S1 | 47 節，14 個全章複習 | 依[中一品質紀錄](audits/S1_MULTI_AGENT_TEACHING_QA.md)覆查既有互動與課堂回饋 |
| S2 | 45 節，13 個全章複習 | 已有[逐章來源及操作範圍](audits/S2_YEAR_PROGRESS.md)，保留既有可操作教材 |
| S3 | 4 節，1 個全章複習 | 從第 1 章基本因式分解、一元及二元十字相乘法開始，按章核實校本小節 |
| S4 | 1 節 | 12.1 三角形面積可試教，其他章節按 4A、4B 及校本進度補齊 |
| S5 | 1 處主題入口 | 已開發 29.2C；依中五的校本書冊次序補齊 |
| S6 | 1 處主題入口 | 已開發 31.1B；依中六的校本書冊次序補齊 |

以 `node scripts/audit-lesson-coverage.cjs --pending --assets` 查目前目錄連結、缺少的入口、複習頁及本機樣式與程式依賴。中三 11 章合共 47 個真實小節，校本來源和逐批結果見[中三全年進度](audits/S3_YEAR_PROGRESS.md)。表中數字是可定位的入口數；覆蓋整節的程度及是否通過驗收須查對應藍圖和實測紀錄。早期目錄的小節名稱在讀完當章 Notes 後再校正。

全站改版安排在教材完成後。設計參考和首頁、年級頁、課堂工作區、Chapter Review 的檢查記錄見[全站介面參考](audits/FULL_SITE_UI_REFERENCE.md)。設計樣板需在教室投影、平板橫向及手機上保留看圖、操作和閱讀題目的空間。

2026-12-02 續作時，中三 47 個小節與 11 個全章複習已接入年級試用版，獨立數學、瀏覽器驗證和修正見[中三逐章紀錄](audits/S3_YEAR_PROGRESS.md)。中四第 1 章教材來源、增潤範圍和試用進度見[中四逐章紀錄](audits/S4_YEAR_PROGRESS.md)。

## 高中全年試用版

2026-12-04 已接通當屆校本目錄所有高中小節及章末複習。教師可從中四、中五及中六的年級頁逐章試用。課堂驗收及後續全站視覺改善依[本機驗收紀錄](audits/SENIOR_LOCAL_COVERAGE.md)追蹤。
