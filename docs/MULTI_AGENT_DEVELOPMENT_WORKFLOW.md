# Math Learning Hub 協作開發與審查

課程與正式站規則以 [AGENTS.md](../AGENTS.md) 為準。專案的四個角色定義位於 [`.codex/agents`](../.codex/agents)，工作流程入口為 [math-learning-hub-workflow](../.agents/skills/math-learning-hub-workflow/SKILL.md)。
角色及技能放置方式沿用 Codex 的專案設定。 [角色設定](https://learn.chatgpt.com/docs/agent-configuration/subagents#custom-agents) · [技能設定](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills)

## 開始一批工作

主代理在現有工作區記下範圍、起始提交、相關 Notes 版次及缺頁、已確認的教師要求、適用規範與既有 QA。依 [教材轉譯規範](NOTES_TO_INTERACTIVE.md) 讀取來源，使用這些證據更新 [教學藍圖](LESSON_BLUEPRINT.md)。有數學字體、幾何或校本複習的工作，一併核對相應規範。

| 角色 | 職責與交接 |
| --- | --- |
| Mathematics Instructional Designer | 核對先備知識及課程深度，說明學生要辨認的關鍵條件、初始畫面、直接操作、揭示次序和遷移任務。把藍圖及驗收條件交給開發和審查員。 |
| Implementation Engineer | 負責指定的程式檔案。重現問題後提交最小可驗證的修正，交代檔案、操作方式及測試結果，直接通知兩位審查員。 |
| Mathematics Reviewer | 獨立操作實際網頁。使用題目可見的資料及已教方法核對圖形、公式、選項、答案、等價作答、邊界和校本範圍。 |
| UI and Pedagogical Reviewer | 另外開啟瀏覽器頁面，按課堂順序操作。檢查同一時間顯示的資訊、拖動和鍵盤、投影與觸控、字體、語言切換、練習及 Chapter Review。 |

審查員直接向工程代理提出問題，並同步主代理。每項問題記錄路徑、版本、重現動作、實際及預期行為、影響程度和證據。主代理解決共用檔案的衝突，分配每個檔案的改動責任。若同時可用的代理席位有限，先完成教學設計再安排實作，兩位審查員仍分別驗證。

## 每批最多三輪

1. 第一輪在現有網頁重現問題，核實教學範圍並交付首個修正版本。
2. 第二輪由兩位審查員重新開啟修正版本，獨立檢查原重現步驟及鄰近回歸。工程代理處理這輪仍確認的問題。
3. 第三輪只重驗剩餘問題與受影響的回歸。若仍有重大問題，把原因、剩餘風險、對應證據及阻擋範圍記入報告，將該項留作未通過。

原始題目和操作所需的即時回饋可以先顯示。依模組決定何時揭示性質、輔助圖、量度和結果。驗收涵蓋 [互動操作](INTERACTION_DESIGN_STANDARD.md)、[課堂使用](CLASSROOM_MODE_STANDARD.md)、[統一介面](DESIGN_SYSTEM.md)、[數學字體](MATH_TYPOGRAPHY_STANDARD.md)、[出題](ASSESSMENT_DESIGN_STANDARD.md) 及 [全章複習](CHAPTER_REVIEW_STANDARD.md)。

## 交付

報告逐批列出已覆蓋的章節、問題及驗收結果。把可重現指令、實際瀏覽器與視窗、種子或數學覆核方法記入 [QA](QA_CHECKLIST.md) 證據。模擬視窗與實體裝置、樣本與全量審查分別記錄。學校資料保持唯讀，受限題庫與有關截圖留在 `.school-bank/`。最後交付本機審閱版本。教師驗收及另行授權後才會部署該候選版本。
