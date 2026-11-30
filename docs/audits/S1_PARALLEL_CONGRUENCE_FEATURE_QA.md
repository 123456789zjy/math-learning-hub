# 中一 11.2 和 12.2 首批操作驗收

2026-11-27 · 本機教師審閱 · 比較起點 `274f1f5`。

[11.2 平行線的角](http://127.0.0.1:4210/labs/s1/chapter-11/11.2-parallel-lines/) · [12.2 三角形全等的條件](http://127.0.0.1:4210/labs/s1/chapter-12/12.2-congruence-conditions/) · [Reference Gallery](http://127.0.0.1:4210/labs/design-reference/)

教學合約列各項初始狀態、自由操作、反例、揭示、常見錯誤和預期結果。[功能合約](../blueprints/S1_11_2_12_2_FEATURE_CONTRACTS.md)

下表為實測結果。每項預期狀態和對應校本教材頁碼使用合約中的同一 ID。11.2 角對位置與性質依 pp.12–25 及 p.34 核對。12.2 五個準則、證明及正式練習依 pp.12–32 核對，AAA、SSA 反例用於教師展示。

## 參考版本

| 用途 | 實際版本、畫面及共用元件 |
| --- | --- |
| 暫定投影及實作母版 | `e9e45a1` Chapter 5 整合版。比較了 5.1 分割、5.2 稜柱、5.3 體積、5.4 摺合及全章複習。 [同批截圖](../evidence/chapter5-integration/) |
| 共用介面與數學字體 | `c0ec476` 的 Reference Gallery。基線審查在 390 × 844 和 1024 × 768 開啟現有 5.3 及 Gallery，操作代數卡拖放。沿用對應 Design Tokens、Lab CSS、Lab Shell、MathRenderer 及幾何引擎。 |
| 舊有互動及題庫 | Chapter 6 的 6.2 和 6.3 以 `041d2fc` 發布記錄為參考。11.2 取 `61c4fe0` 的已驗證操作。Chapter Review 沿用題庫、原圖、評分及來源顯示。 [11.2 歷史證據](../evidence/s1-multi-agent/11-2-01-initial.png) |

以上版本用於比較及重用。需要教師確認本候選版是否可作為後續樣板。

## 11.2 的課堂操作

| ID | 實際初始狀態和操作 | 數學變化、特殊情況及結果 |
| --- | --- | --- |
| A | 重新整理、操作後重設。 | 三線及交點、平行和拖動標記可見。角域和度數均為零。PASS |
| B | 一次點同位角，可點一次圖上角或字母換組。逐一輪換四對。 | 每次只有兩個填色角域，原來手機點 c 失敗的觸控路徑已能選中 U2／L2。最小交角 5° 仍可選。PASS |
| C | 從同位切至內錯，一次切換後輪換兩對。 | 僅兩個圖內角域，分別在截線兩側。上一組量度收起。PASS |
| D | 點同旁後輪換兩對，再點揭示。 | 角在截線同側。平行時兩組均顯示 180° 和。揭示前無此結論。PASS |
| E | 輪換四對對頂角，再拖斜下方直線。 | 每組都在同一交點。非平行情況仍有對頂角相等。PASS |
| F | 揭示，再拖截線，解除平行並把下線轉斜。切換另一種角的關係。 | 15° 傾斜例的同位角有 61°／46°，同旁角兩組和分別為 195° 和 165°。原有位置分類保留，量度隨拖曳變化。切換種類即收回上一結論。PASS |
| G | 依次點同位、拖截線、換一對、揭示、解鎖並拖下線。 | 每一操作直接改圖。小視窗章節導航收為單行，教師模式保留主要圖形及控制。PASS |

重設、換角對、揭示及解鎖均各一次點擊。由初始畫面完成 G 的完整序列共六次操作，含兩次拖曳。字母定位另需一次開啟角標記。

## 12.2 的課堂操作

| ID | 實際初始狀態和操作 | 數學變化、特殊情況及結果 |
| --- | --- | --- |
| A | 兩組各三條分開的膠條。逐一拖中點及端點完成兩組，再移動、旋轉及反射。 | 兩組實測為 3.5、4、4.5，三角形可在原本比例吻合。4.5 與 2、1.5 的反例實際顯示 1 單位缺口。PASS |
| B | 兩組各只見兩條已知邊。分別拖端點至目標、鎖定、連接及疊合。 | 鎖定後兩邊不伸縮，最後一條邊在指定操作後出現。標示角的兩條邊正是指定等長邊。PASS |
| C | 兩組各一已知邊，兩端有方向射線。各拖兩端、鎖定、連線。 | 夾邊保持不變且頂點由兩射線決定。105°＋75° 的邊界保留射線並阻擋三角形。PASS |
| D | 兩組各一已知邊，在一端及另一個獨立角片給方向條件。各拖角、鎖定及接合。 | 第二個指定角移至第三個頂點。以實際數值核對，夾邊和非夾邊分開。PASS |
| E | 已知直角邊、垂直射線和斜邊圓弧。沿弧拖自由端到射線，兩組分別操作。 | 腳點成直角，斜邊在直角對面。當斜邊只等於或短於指定直角邊時，看見圓弧退化或無交點。PASS |
| F | 拖動右圖改 AAA 的大小，嘗試對準、反射及比較。另開教師 SSA。 | 三個角不變，邊等比例改變。不同大小時不能以剛體移動疊合。指定 SSA 可在兩個有效交點切換。PASS |
| G | 初始白卡只有兩個帶頂點的相鄰三角形。揭示標記後點住實際邊刻痕、平行箭頭、角和共同邊。另試配對頂點。 | SSS／SAS 得 ABC ≅ ADC，平行例按內錯角及公共邊得 ABC ≅ CDA（ASA）。點未建立的等量時有明確提示與證明門檻。選對條件及理由後再一次揭示。PASS |
| H | 分別開基礎、應用及挑戰，提交配對、缺項或資料充足性題目。 | 選項可由要求的對應次序、位置或已標明資料解出。正式題涵蓋校本五準則，SSA 留在教師反例。練習答前不顯示結果。PASS |

SAS 每個建構區須拖一個角、鎖定、連接。ASA 和 AAS 每區須拖兩個角、鎖定、連接。RHS 每區可沿弧拖一次至垂直射線。選證明的標記、足夠的三項前提、準則及揭示合共六次操作。獨立練習以選一個答案及提交為兩次操作。

獨立數學審查從實際 SVG 的刻痕、標注、直角標記及題幹推斷答案，核對 900 個練習實例。審查員用獨立算出的答案提交 14 種樣本，並覆測錯項、未作答及切換語言。原本的 AAS 預設有兩個等角，已換成 48°、68°、64°。這樣可獨立核對非夾邊及第三個頂點的指定角。

拖動的回歸檢查重現了 SSS 在途中吸附後，旋轉支點可能漂移。修正後同一次拖動以起點的幾何狀態計算。測試以兩條不同的拖曳路徑對準同一終點，比較支點與長度。修正後三次連續的 Chrome 建構驗收均通過四款視窗。證明圖的刻痕和箭頭也曾擋住點按，已讓直接點刻痕可選到對應的關係。

## 介面及教學審查評分

| 小節 | 數學及課程 · 25 | 概念教學 · 30 | 操作及揭示 · 20 | 視覺 · 15 | 可靠及練習 · 10 | 總分 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 11.2 | 25 | 28 | 19 | 14 | 10 | 96 |
| 12.2 | 24 | 29 | 19 | 12 | 10 | 94 |

評分按審查員實際操作的候選版。12.2 的兩個建構區在手機上以同一比例上下排列，對照須捲動。分數和開頁數僅作審閱參考。

獨立數學審查給 12.2 的技術及教學樣本評分為 96（25／29／19／14／9），當時已列入 SSS 途中吸附的可靠性問題。

## 同尺寸證據及重現

| 本機的畫面 | 舊版 | 候選版 |
| --- | --- | --- |
| 11.2 · 1024 × 768 · 課堂序列 | [起始](../../.school-bank/browser-evidence/11.2-baseline-01-initial.png) · [解鎖後](../../.school-bank/browser-evidence/11.2-baseline-06-unlocked.png) | [起始](../../.school-bank/browser-evidence/11.2-candidate-01-initial.png) · [選同位](../../.school-bank/browser-evidence/11.2-candidate-02-corresponding.png) · [拖動](../../.school-bank/browser-evidence/11.2-candidate-03-drag.png) · [換一對](../../.school-bank/browser-evidence/11.2-candidate-04-next.png) · [揭示](../../.school-bank/browser-evidence/11.2-candidate-05-reveal.png) · [解鎖後](../../.school-bank/browser-evidence/11.2-candidate-06-unlocked.png) |
| 12.2 · 1024 × 768 · SSS 建構 | [起始](../../.school-bank/s1-feature-review/12-2-A-initial-1024.png) | [疊合](../../.school-bank/s1-feature-review/12-2-A-sss-overlap-1024.png) · [定長反例](../../.school-bank/s1-feature-review/12-2-A-sss-gap-1024.png) |
| 12.2 · 390 × 844 · 建立證明 | [未選理由時提前顯示證明](../../.school-bank/s1-feature-review/12-2-G-leaked-equation-390.png) | [從平行標記推導 ASA](../../.school-bank/s1-feature-review/12-2-G-ASA-390.png) |

| 功能 | 實際操作畫面 |
| --- | --- |
| 11.2-A、F、G | 參照上表課堂序列，另有[非平行情況的對頂角](../../.school-bank/s1-feature-review/11-2-F-opposite-still-equal-1024.png) |
| 11.2-B、C、D、E | [手機點字母選同位角](../../.school-bank/s1-feature-review/11-2-final-label-click-390.png) · [內錯角](../../.school-bank/browser-evidence/11.2-candidate-alternate.png) · [同旁內角](../../.school-bank/browser-evidence/11.2-candidate-interior.png) · [對頂角](../../.school-bank/browser-evidence/11.2-candidate-opposite.png) |
| 12.2-A | [兩組未接合膠條](../../.school-bank/s1-feature-review/12-2-candidate-opening-1024.png) · [實際疊合](../../.school-bank/s1-feature-review/constructions/12-2-A-sss-overlap-1024.png) · [無法閉合的間隙](../../.school-bank/s1-feature-review/constructions/12-2-A-sss-gap-1024.png) |
| 12.2-B、C、D | [SAS](../../.school-bank/s1-feature-review/constructions/12-2-B-SAS-complete-1024.png) · [ASA](../../.school-bank/s1-feature-review/constructions/12-2-C-ASA-complete-1024.png) · [ASA 平行射線](../../.school-bank/s1-feature-review/constructions/12-2-C-invalid-rays-1024.png) · [AAS](../../.school-bank/s1-feature-review/constructions/12-2-D-AAS-complete-1024.png) |
| 12.2-E、F | [RHS 圓弧交點](../../.school-bank/s1-feature-review/constructions/12-2-E-rhs-intersection-1024.png) · [斜邊過短](../../.school-bank/s1-feature-review/constructions/12-2-E-rhs-cannot-reach-1024.png) · [AAA 疊合反例](../../.school-bank/s1-feature-review/constructions/12-2-F-aaa-not-congruent-1024.png) |
| 12.2-G、H | [選取 SAS 證明條件](../../.school-bank/s1-feature-review/12-2-G-SAS-1024.png) · [練習找欠缺的條件](../../.school-bank/s1-feature-review/12-2-H-missing-SAS-1024.png) · [練習判斷資料不足](../../.school-bank/s1-feature-review/12-2-H-insufficient-1024.png) |

運行 `node --test tests/*.test.cjs`、`node tests/browser-s1-construction-contract.cjs`、`node tests/browser-s1-progressive-coordinates-congruence.cjs` 及 `node tests/browser-s1-upper.cjs 11 12`。使用桌面 Chrome 的 390、768、1024、1440 px 視窗和原生觸控模擬。獨立審查的操作、逐項畫面和對位比較留在 `.school-bank/s1-feature-review/` 及 `.school-bank/s1-11.2-contract-review/`。

## 待教師確認及下一批

確認老師能沿指定課堂次序操作，學生能指出角對位置和全等準則的根據。實體 iPad、手機及實際課堂學習效果待教師覆核。候選版保留在本機。

老師接受後，下一批建議為 11.1 和 11.3。11.1 測共用射線的鄰角及只有成一直線時的 180° 條件。11.3 測剪取角片和真實剛體拼合，並把平行線內錯角推理獨立揭示。其他 45 節已逐頁盤點，按教師確認後每批兩至三節的方式重驗。[中一 47 節覆蓋矩陣](S1_FEATURE_COVERAGE.md)
