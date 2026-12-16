# CHANGELOG｜版本變更日誌

本文件紀錄 **iPAS 淨零碳規劃管理師（初級）智能模擬出題與備考系統（`ipas-netzero-exam-prep`）** 自初版建站（`v1.0.0`）至今的完整版本演進，格式遵循業界標準 [**Keep a Changelog**](https://keepachangelog.com/) 與 **語意化版本控制（Semantic Versioning）**。

> 所有日期時間均為 **台灣時間（UTC+8）**。
>
> **線上部署架構**：
> - **獨立倉庫**：`tryitya/ipas-netzero-exam-prep`（與 `esg-exam-prep` 完全獨立）
> - **Cloudflare Worker 名稱**：`ipas-netzero-exam`（靜態網站由 Cloudflare Static Assets 供應，`/api/tutor` 與 `/api/generate` 走 `worker.js` 代理）

---

## 一、全版本時間軸總覽表（從最初版本到最新）

| 日期時間（UTC+8） | 版號 | 類型 | 核心變更摘要 | Commit |
| :--- | :--- | :--- | :--- | :--- |
| **2026-12-17 00:34** | **`v1.2.1`** | `Changed` | **對接 Cloudflare Worker Secret `ipas_netzero_jr`**：更新 `worker.js` 之 `resolveApiKey()` 優先讀取 `env.ipas_netzero_jr`（並相容 `IPAS_NETZERO_JR` 與 `GEMINI_API_KEY`），即時啟用站方免費 AI 隨堂助教（`/api/tutor`）與 AI 變體模擬出題器（`/api/generate`） | `main` |
| **2026-12-17 00:07** | **`v1.2.0`** | `Added` `Changed` `Removed` | **0 基礎課程全面圖解互動化 ＋ 國考模擬計算機上線**：① 徹底移除所有講義下載（`.md`）與列印 PDF 按鈕及公開 `.md` 檔案，轉為純站內互動教學；② 為第 0–5 堂新增 **6 幅原創響應式 SVG 架構圖／曲線圖**（雙科決策圖、COP 時間軸與鴨子曲線、企業淨零四象限、ISO 14068-1 階層、ISO 14064-1 圍牆邊界類別 1–6、ISO 14067 生命週期五階段與分配階梯）與 **6 題隨堂快檢**；③ 新增 **可拖曳浮動「iPAS 國考模擬計算機」**（含 `÷1000`、`×1000`、`四捨五入 3 位`、記憶鍵、歷程與測驗計算題自動提示列）及第 4／5 堂內嵌 **互動碳排公式演練器**；④ `stamp-release.mjs` 同步自動更新頁尾與 `<meta name="version">` | `64b6085` |
| **2026-12-16 23:33** | **`v1.1.0`** | `Added` `Fixed` | **新增「🌱 0 基礎白話講義（6 堂課）」與離線單檔升級**：① 依據官方簡章 §2.5 與三份公版教材架構，以完全去識別化之原創白話語言撰寫第 0–5 堂入門教材（`data/handbook.js`），納入 AI 助教 RAG 語料庫並於首頁與 `/guide/` 加入直達入口；② 新增 `scripts/build-standalone.mjs` 將品牌圖示內嵌為 Base64 重建 `standalone.html`；③ 修復講義表格內 `<strong>` 標籤被純文字轉義之顯示問題 | `20cf038` |
| **2026-12-16 12:28** | **`v1.0.0`** | `Added` | **獨立網站初版上線**：① 建立 Net-Zero 青綠色系（Cyan-Teal）獨立網站與品牌圖示組；② 針對 iPAS「考過原題不重複」特性，實作 **8 大參數化無限動態計算與分類出題工廠**（`services/questionGenerator.js`）與 **AI 隨堂變體出題器**（`worker.js` `/api/tutor`＋`/api/generate`＋BYOK）；③ 實作 **L11／L12 雙科聯考模擬**（自動判定「平均 ≥ 70 且單科 ≥ 60」獲證與「單科 ≥ 70 保留 3 年度」）；④ 整理 262 題核心核對題庫（100 題模擬卷＋62 題官方樣題與公版精選已套用 D04 勘誤＋100 題 115-2 官方真題）、8 大必背比較表、30 英文縮寫、16 陷阱、14 口訣、36 張翻轉閃卡、`/guide/` 與 6 頁 `/exams/` 靜態 SEO 頁 | `c96ad8f` |

---

## 二、詳細變更日誌（Keep a Changelog 格式）

### `[v1.2.0]` — 2026-12-17（00:07）〔圖解互動教學升級＋國考模擬計算機＋移除下載〕
- **Removed（移除）**
  - 移除網站上所有「⬇ 下載完整講義 (.md)」與「🖨️ 列印／存成 PDF」按鈕（包含首頁導覽橫幅與課程頁頂部），並刪除 `docs/ipas-zero-foundation-handbook.md` 與 `scripts/export-handbook-md.mjs`，避免原始教材整份被匯出帶走，強化站內閱讀與刷題留存。
- **Added（新增）**
  - **6 幅原創響應式 SVG 架構圖與視覺圖表**（[data/handbook.js](data/handbook.js)，全面採語意化 CSS 變數自動適配淺色／深色模式）：
    1. 第 0 堂：iPAS 初級「雙科互補」一次拿證決策地圖
    2. 第 1 堂：聯合國氣候公約 30 年必背時間軸 ＋ 再生能源電網「鴨子曲線（Duck Curve）」曲線圖與解法四支柱
    3. 第 2 堂：企業淨零四大外部壓力與工具全景架構圖（揭露準則 / 目標評級 / CBAM 與台灣碳費 / 碳權 ≠ T-REC 紅線）
    4. 第 3 堂：ISO 14068-1 碳中和階層倒金字塔 ＋ 防漂綠 4 大鐵律
    5. 第 4 堂：環境部盤查六步驟流程 ＋ 組織邊界圍牆內外類別 1–6 全景圖
    6. 第 5 堂：ISO 14067 產品生命週期五階段（B2B 搖籃到大門 vs B2C 搖籃到墳墓）＋ LCA「目盤衝闡」四步驟 ＋ 分配三順位階梯
  - **每堂隨堂 1 題互動快檢**（共 6 題）：讀完當堂即可點選選項即時核對正解與白話解析。
  - **第 4 堂 & 第 5 堂內嵌「互動碳排公式演練器」**（`renderFormulaLab` / `updateFormulaLabDom`）：
    - 第 4 堂支援即時切換試算：外購電力＋T-REC、冷媒×GWP、員工複合出差延人／車公里、乙炔質量平衡法。
    - 第 5 堂支援即時切換試算：物理 vs 經濟分配（含即時比例視覺橫條）、貨運延噸公里（tkm）、歐盟 CBAM 外顯碳價折抵。
  - **可拖曳浮動「🧮 iPAS 國考模擬計算機小工具」**（`renderCalcWidget` / `handleCalcKey`）：
    - 頁首導覽列、課程頁與測驗頂部列隨時一鍵開啟，按住標題列可自由拖曳移動位置不遮擋題目；支援鍵盤輸入、`M+ / MR / MC` 與最近 3 筆歷程點選帶入。
    - 專屬三大碳排考場神鍵：`÷1000 (kg→t)`、`×1000 (t→kg)`、`四捨五入 3 位`。
    - **測驗頁自動偵測計算題**：當 `isCalcQuestion(cur)` 為真時，題幹上方自動出現「🧮 計算題小提醒」與一鍵開啟計算機按鈕。
- **Changed（優化）**
  - 更新 `scripts/stamp-release.mjs`，發版時自動同步 `<meta name="version">` 與頁尾版本號顯示。

---

### `[v1.1.0]` — 2026-12-16（23:33）〔新增 0 基礎 6 堂原創講義與離線單檔升級〕
- **Added（新增）**
  - 新增原創去識別化 6 堂零基礎入門教材（`data/handbook.js`），完整涵蓋考制與雙科互補策略、氣候變遷與 COP、國際倡議與 CBAM／碳費、ISO 14068-1 碳中和、ISO 14064-1 組織型碳盤查與 ISO 14067 產品碳足跡，並整合進 AI 助教 RAG 檢索語料庫。
  - 新增 `scripts/build-standalone.mjs`，自動將所有 CSS、JS 與 Base64 品牌圖示打包為單一離線檔 `standalone.html`。
- **Fixed（修復）**
  - 修復 `data/handbook.js` 表格欄位中 `<strong>` 標籤經 `renderTableHtml()` 轉義後顯示為純文字的問題。

---

### `[v1.0.0]` — 2026-12-16（12:28）〔專案獨立初版建站〕
- **Added（新增）**
  - **全新獨立專案與視覺識別**：建立 `tryitya/ipas-netzero-exam-prep`（localStorage 鍵 `ipas_netzero_prep_v1`、Worker 名稱 `ipas-netzero-exam`），採用 Net-Zero 青綠色系（Cyan-Teal）與原創品牌圖示。
  - **8 大無限動態計算與分類出題引擎**（`services/questionGenerator.js`）：前端免費無限隨機生成新數值與企業情境題，涵蓋外購電力＋T-REC、冷媒／化糞池 GWP、複合出差、乙炔質量平衡、LPG 換算、營運控制權與生質 CO2、LCA 延噸公里與分配、CBAM 折抵及類別 1–6 / LCA 階段快判。
  - **AI 隨堂變體出題器＆RAG 助教**（`worker.js`）：支援 `/api/tutor`（含單題「⚡ 生成相似變體題」）與 `/api/generate`（依 L111–L122 評鑑細目即時出 3–5 題），並保留選用式 BYOK 瀏覽器直連模式。
  - **L11／L12 雙科全真模擬考**：支援單科 50 題／75 分鐘與雙科聯考 100 題／150 分鐘，交卷自動依官方簡章判定「雙科平均 ≥ 70 且單科 ≥ 60」獲證條件。
  - **精選 262 題核心題庫與必背重點系統**：收錄 L11/L12 高仿真模擬卷（100 題）、官方樣題與三份公版教材精選（62 題，已套用 D04 官方勘誤）、115 年第 2 次官方公告真題（100 題），並建立 8 大必背比較表、30 縮寫、16 陷阱、14 口訣、36 張翻轉閃卡、14 天動態考日行事曆、`/guide/` 與 6 頁 `/exams/` 靜態頁。
