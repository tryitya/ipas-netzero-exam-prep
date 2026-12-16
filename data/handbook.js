// iPAS 淨零碳規劃管理師（初級）0 基礎圖解互動課程（原創去識別化整理）
// 依經濟部 iPAS 初級能力鑑定簡章 §2.5 與三份官方公版教材（01 碳管理趨勢及策略、02 溫室氣體盤查方法與解析、03 產品碳足跡管理與盤查）架構重新編撰
window.__IPAS_HANDBOOK__ = {
  title: "iPAS 淨零碳規劃管理師（初級）0 基礎圖解互動課程",
  subtitle: "零基礎六堂課：搭配 6 幅原創架構圖表、隨堂互動快檢與線上碳排計算演練器，從零打造考照實戰力",
  version: "1.2.0",
  disclaimer: "本課程教材依據經濟部 iPAS 淨零碳規劃管理師（初級）官方簡章評鑑主題與公開架構，以完全原創之白話語言、架構圖表與實戰算式編撰，僅供站內互動學習使用。",
  quickStats: [
    { label: "課程架構", value: "6 堂循序漸進互動課（第 0–5 堂）" },
    { label: "視覺化教材", value: "6 幅原創架構圖／流程圖／曲線圖" },
    { label: "實戰工具", value: "內嵌碳排公式演練器 ＋ 浮動國考計算機" },
    { label: "即時檢核", value: "每堂附 1 題隨堂快檢 ＋ 對應動態題組" }
  ],
  lessons: [
    {
      id: "hb-0",
      num: "第 0 堂",
      badge: "入門導覽 · 策略篇",
      subjectTag: "L11 + L12 通關地圖",
      readTime: "約 10 分鐘",
      title: "零基礎導覽與一次考取雙科策略",
      summary: "完全沒碰過 ESG 或環工也能懂！一次搞清楚考試規則、為什麼考科一常比考科二難、計算題到底考哪些，以及如何用雙科互補戰術穩穩拿證。",
      diagramTitle: "📊 架構圖｜iPAS 初級「雙科互補」一次拿證決策地圖",
      diagramCaption: "同時報考 L11 與 L12 最大優勢在於「平均 ≥ 70 且單科 ≥ 60」即可獲證：用公式固定的考科二衝上 78–86 分，幫範圍廣的考科一留出安全緩衝！",
      diagramSvg: `<svg viewBox="0 0 760 250" width="100%" role="img" aria-label="iPAS 初級雙科互補拿證決策地圖" style="display:block;max-width:100%;height:auto;font-family:'Noto Sans TC','PingFang TC',sans-serif;">
        <defs>
          <marker id="arr0" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,1 L9,5 L0,9 z" fill="var(--brand-2)"/>
          </marker>
        </defs>
        <rect x="14" y="18" width="210" height="94" rx="14" fill="var(--surface)" stroke="var(--brand-2)" stroke-width="2"/>
        <rect x="14" y="18" width="210" height="28" rx="14" fill="var(--brand)"/>
        <text x="119" y="37" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">考科一 L11｜基礎概論</text>
        <text x="119" y="66" text-anchor="middle" fill="var(--ink)" font-size="12.5" font-weight="700">50 題單選 · 75 分鐘</text>
        <text x="119" y="86" text-anchor="middle" fill="var(--ink-2)" font-size="11.5">COP / 倡議 / CBAM / 碳費</text>
        <text x="119" y="102" text-anchor="middle" fill="var(--amber)" font-size="11" font-weight="700">範圍廣・時事多 → 守穩 64+ 分</text>

        <rect x="14" y="134" width="210" height="98" rx="14" fill="var(--surface)" stroke="var(--brand-2)" stroke-width="2"/>
        <rect x="14" y="134" width="210" height="28" rx="14" fill="var(--brand-2)"/>
        <text x="119" y="153" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">考科二 L12｜盤查與足跡</text>
        <text x="119" y="182" text-anchor="middle" fill="var(--ink)" font-size="12.5" font-weight="700">50 題單選 · 75 分鐘 · 帶計算機</text>
        <text x="119" y="202" text-anchor="middle" fill="var(--ink-2)" font-size="11.5">ISO 14064-1 / 14067 / 算式題</text>
        <text x="119" y="219" text-anchor="middle" fill="var(--ok)" font-size="11" font-weight="700">規則固定・好拉分 → 衝刺 78+ 分</text>

        <path d="M224 65 L278 65 L278 122 L308 122" fill="none" stroke="var(--brand-2)" stroke-width="2.2" marker-end="url(#arr0)"/>
        <path d="M224 182 L278 182 L278 122 L308 122" fill="none" stroke="var(--brand-2)" stroke-width="2.2"/>

        <rect x="314" y="54" width="192" height="136" rx="16" fill="var(--surface-tint)" stroke="var(--brand)" stroke-width="2.2"/>
        <text x="410" y="82" text-anchor="middle" fill="var(--brand)" font-size="13.5" font-weight="800">同時報考雙科判定</text>
        <rect x="330" y="96" width="160" height="36" rx="9" fill="var(--surface)" stroke="var(--border)"/>
        <text x="410" y="119" text-anchor="middle" fill="var(--ink)" font-size="13" font-weight="800">兩科平均 ≥ 70 分</text>
        <text x="410" y="146" text-anchor="middle" fill="var(--brand-2)" font-size="12" font-weight="800">且</text>
        <rect x="330" y="153" width="160" height="28" rx="9" fill="var(--surface)" stroke="var(--border)"/>
        <text x="410" y="172" text-anchor="middle" fill="var(--ink)" font-size="12.5" font-weight="700">任一科皆 ≥ 60 分</text>

        <path d="M506 102 L554 70" fill="none" stroke="var(--ok)" stroke-width="2.4" marker-end="url(#arr0)"/>
        <path d="M506 146 L554 176" fill="none" stroke="var(--amber)" stroke-width="2.2" stroke-dasharray="5,4" marker-end="url(#arr0)"/>

        <rect x="560" y="26" width="186" height="86" rx="14" fill="var(--ok-bg)" stroke="var(--ok-border)" stroke-width="2"/>
        <text x="653" y="54" text-anchor="middle" fill="var(--ok)" font-size="14" font-weight="800">🏆 一次直接獲證！</text>
        <text x="653" y="76" text-anchor="middle" fill="var(--ink-2)" font-size="11.5">例：L11 64分 + L12 78分</text>
        <text x="653" y="96" text-anchor="middle" fill="var(--ok)" font-size="12" font-weight="700">平均 71 分（皆≥60）過關</text>

        <rect x="560" y="136" width="186" height="86" rx="14" fill="var(--amber-bg)" stroke="var(--amber-border)" stroke-width="1.8"/>
        <text x="653" y="164" text-anchor="middle" fill="var(--amber)" font-size="13.5" font-weight="800">📌 單科 ≥ 70 保留 3 年</text>
        <text x="653" y="185" text-anchor="middle" fill="var(--ink-2)" font-size="11.5">若僅一科達 70 分</text>
        <text x="653" y="204" text-anchor="middle" fill="var(--ink-2)" font-size="11.5">下次只需補考未過那科</text>
      </svg>`,
      analogy: {
        title: "💡 零基礎生活比喻：把考證照當成考「汽機車駕照」",
        text: "考科一（L11 淨零碳規劃管理基礎概論）就像「交通法規與全球趨勢筆試」，名詞多、時事廣，重在理解政策背後的邏輯；考科二（L12 淨零碳盤查規範與程序概要）就像「路考與實務操作」，步驟固定、公式有規則可循，只要反覆算熟，分數反而最穩、最好衝高來拉平均！"
      },
      sections: [
        {
          heading: "一、什麼是 iPAS 淨零碳規劃管理師（初級）？適合誰考？",
          bullets: [
            "<strong>官方背書</strong>：由經濟部產業發展署主辦的產業人才能力鑑定，專為因應台灣碳費上路、金管會碳揭露規範及歐盟 CBAM 碳邊境調整機制所設立的基礎綠領證照。",
            "<strong>零門檻友善</strong>：初級沒有科系或年資限制，不論你是製造業廠務、採購、財會、人資、環安衛、專案管理，或是想跨足 ESG 領域的新鮮人都能直接報考。",
            "<strong>四大實務加值</strong>：(1) 供應鏈碳盤查與減碳專案溝通；(2) 協助企業整理 ESG／永續報告書數據；(3) 評估碳費與碳關稅對採購／財務成本的影響；(4) 成為日後進階中級或查證輔導職涯的共同語言。"
          ]
        },
        {
          heading: "二、考試科目、題型與「雙科互補」及格黃金規則",
          table: {
            headers: ["項目", "考科一（L11）", "考科二（L12）"],
            rows: [
              ["科目全名", "淨零碳規劃管理基礎概論", "淨零碳盤查規範與程序概要"],
              ["對應公版教材", "簡報 01《碳管理趨勢及策略》", "簡報 02《溫室氣體盤查》＋ 03《產品碳足跡》"],
              ["題型與時間", "50 題單選、電腦測驗、75 分鐘", "50 題單選、電腦測驗、75 分鐘"],
              ["單科及格線", "70 分（及格成績保留 3 年度）", "70 分（及格成績保留 3 年度）"],
              ["雙科並考利多", "兩科同時報考：只要「平均 ≥ 70 分」且「單科皆 ≥ 60 分」即可一次獲頒經濟部證書！", "例：考科一 64 分 ＋ 考科二 78 分 → 平均 71 分（兩科皆 ≥ 60）＝ 順利拿證！"]
            ]
          }
        },
        {
          heading: "三、這個考試有計算題嗎？必考哪些算式？",
          bullets: [
            "<strong>有！而且幾乎都集中在考科二（L12），每回約 5–10 題</strong>，考科一偶爾也會出 1–2 題歐盟 CBAM 碳價折抵計算。",
            "<strong>五大高頻計算題型</strong>：① 外購電力＋T-REC 綠電憑證扣減；② 冷媒／化糞池逸散 × GWP（易漏 <code>÷ 1,000</code> 換算公噸）；③ 員工商務出差延人公里／車公里；④ 乙炔焊接質量平衡法＆燃料熱值換算；⑤ 產品碳足跡貨運延噸公里（tkm）與物理／經濟分配。",
            "<strong>考場可用計算機！</strong>官方簡章明定可攜帶<strong>考選部核定國家考試專用電子計算機</strong>。本站已在測驗畫面與本課程內建「<strong>🧮 國考模擬計算機小工具</strong>」（還貼心加上 <code>÷1000</code> 換算鍵），刷題遇到計算題就能立刻點開練習手感！"
          ]
        },
        {
          heading: "四、高效三階段備試法與 75 分鐘配速策略",
          bullets: [
            "<strong>別死背考古題 ABCD</strong>：iPAS 官方考過原題幾乎不重複，歷屆真題是用來抓題型風格與難度；平常要靠本站「無限動態出題工廠」換數字、換情境反覆演練。",
            "<strong>三階段順序</strong>：① 先順完本 6 堂圖解課建立全景架構；② 每天刷 15–20 題動態計算＆類別 1–6 快判；③ 考前做 2–3 回雙科 100 題計時聯考並清空錯題本。",
            "<strong>考場 75 分鐘配速</strong>：50 題平均每題 1.5 分鐘。第一輪先秒答觀念題（約 35 分鐘），計算題先標記再集中按計算機細算，最後 10 分鐘專查「單位是否換成公噸」與「是否看漏『非／錯誤』」。"
          ]
        }
      ],
      pitfalls: [
        "只報考一科卻想拼雙科平均：注意！「平均 ≥ 70 且單科 ≥ 60」僅適用當次同時報考兩科者；若分次單報，該科必須單獨達 70 分才算及格。",
        "沒帶計算機進考場：考科二計算題只要用心算，非常容易把小數點或 ÷1,000 算錯，務必提前備好國考計算機。"
      ],
      miniQuiz: {
        q: "小明同時報考 iPAS 淨零碳規劃管理師初級兩科，成績為考科一 62 分、考科二 80 分。請問他是否符合獲證資格？",
        opts: [
          "不符合，因為考科一未達 70 分，必須重考考科一",
          "符合！因兩科平均為 71 分（≥70）且兩科皆達 60 分以上",
          "不符合，雙科平均必須達 75 分以上才可互補",
          "僅取得單科保留，須於 1 年內補考"
        ],
        ans: 1,
        exp: "同時報考兩科時，只要兩科平均 ≥ 70 分（(62+80)÷2 = 71 分）且單科皆不低於 60 分，即可一次獲頒經濟部證書！"
      },
      practiceAction: {
        label: "⚡ 立即試跑 20 題綜合動態模擬",
        action: "start-dynamic-mixed",
        count: 20
      }
    },
    {
      id: "hb-1",
      num: "第 1 堂",
      badge: "考科一 · L111 基礎打底",
      subjectTag: "氣候變遷・COP・能源轉型",
      readTime: "約 15 分鐘",
      title: "氣候變遷與全球淨零遊戲規則",
      summary: "用生活比喻與視覺曲線圖，一次看懂溫室效應、GWP、七大溫室氣體、1992 到 COP30 氣候談判路線，以及再生能源「鴨子曲線」與台灣 2050 淨零路徑。",
      diagramTitle: "📈 視覺圖表｜全球氣候公約演進路線 ＋ 能源轉型「鴨子曲線 (Duck Curve)」",
      diagramCaption: "上半部串起考科一最常考的 6 個氣候會議關鍵字；下半部用曲線秒懂為什麼太陽光電越多，傍晚越需要「儲能系統」與「需量反應」來削峰填谷！",
      diagramSvg: `<svg viewBox="0 0 760 330" width="100%" role="img" aria-label="全球氣候公約演進與鴨子曲線圖表" style="display:block;max-width:100%;height:auto;font-family:'Noto Sans TC','PingFang TC',sans-serif;">
        <!-- Top: Climate Treaty Timeline -->
        <rect x="10" y="10" width="740" height="128" rx="14" fill="var(--surface-tint)" stroke="var(--border)"/>
        <text x="26" y="34" fill="var(--brand)" font-size="13" font-weight="800">① 聯合國氣候公約 30 年必背時間軸</text>
        <line x1="42" y1="68" x2="718" y2="68" stroke="var(--brand-2)" stroke-width="3"/>

        <circle cx="64" cy="68" r="8" fill="var(--brand)"/>
        <text x="64" y="52" text-anchor="middle" fill="var(--brand)" font-size="11.5" font-weight="800">1992</text>
        <text x="64" y="92" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">UNFCCC</text>
        <text x="64" y="109" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">CBDR 共同區別</text>
        <text x="64" y="124" text-anchor="middle" fill="var(--ink-3)" font-size="10">附件一/非附件一</text>

        <circle cx="192" cy="68" r="8" fill="var(--brand)"/>
        <text x="192" y="52" text-anchor="middle" fill="var(--brand)" font-size="11.5" font-weight="800">1997 COP3</text>
        <text x="192" y="92" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">京都議定書</text>
        <text x="192" y="109" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">附件一減 5.2%</text>
        <text x="192" y="124" text-anchor="middle" fill="var(--ink-3)" font-size="10">ET / JI / CDM</text>

        <circle cx="322" cy="68" r="8" fill="var(--brand-2)"/>
        <text x="322" y="52" text-anchor="middle" fill="var(--brand)" font-size="11.5" font-weight="800">2015 COP21</text>
        <text x="322" y="92" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">巴黎協定</text>
        <text x="322" y="109" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">1.5°C / NDC 5年</text>
        <text x="322" y="124" text-anchor="middle" fill="var(--ink-3)" font-size="10">第 6 條跨國碳權</text>

        <circle cx="452" cy="68" r="8" fill="var(--brand-2)"/>
        <text x="452" y="52" text-anchor="middle" fill="var(--brand)" font-size="11.5" font-weight="800">2021–22</text>
        <text x="452" y="92" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">COP26 / 27</text>
        <text x="452" y="109" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">減煤 Phase Down</text>
        <text x="452" y="124" text-anchor="middle" fill="var(--ink-3)" font-size="10">損失與損害基金</text>

        <circle cx="580" cy="68" r="8" fill="var(--ok)"/>
        <text x="580" y="52" text-anchor="middle" fill="var(--ok)" font-size="11.5" font-weight="800">2023 COP28</text>
        <text x="580" y="92" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">首屆全球盤點</text>
        <text x="580" y="109" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">綠電 3 倍/能效 2 倍</text>
        <text x="580" y="124" text-anchor="middle" fill="var(--ink-3)" font-size="10">轉型脫離化石燃料</text>

        <circle cx="696" cy="68" r="8" fill="var(--ok)"/>
        <text x="696" y="52" text-anchor="middle" fill="var(--ok)" font-size="11.5" font-weight="800">2024–25</text>
        <text x="696" y="92" text-anchor="middle" fill="var(--ink)" font-size="11.5" font-weight="700">COP29 / 30</text>
        <text x="696" y="109" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">3,000 億氣候融資</text>
        <text x="696" y="124" text-anchor="middle" fill="var(--ink-3)" font-size="10">6.4 條 / NDC 3.0</text>

        <!-- Bottom: Duck Curve Chart -->
        <rect x="10" y="152" width="740" height="168" rx="14" fill="var(--surface)" stroke="var(--border)"/>
        <text x="26" y="176" fill="var(--brand)" font-size="13" font-weight="800">② 台灣再生能源轉型必考圖解：電網「鴨子曲線 (Duck Curve)」</text>

        <!-- Axes -->
        <line x1="66" y1="290" x2="480" y2="290" stroke="var(--ink-3)" stroke-width="1.5"/>
        <line x1="66" y1="194" x2="66" y2="290" stroke="var(--ink-3)" stroke-width="1.5"/>
        <text x="58" y="204" text-anchor="end" fill="var(--ink-3)" font-size="10.5">高負載</text>
        <text x="58" y="288" text-anchor="end" fill="var(--ink-3)" font-size="10.5">低負載</text>
        <text x="80" y="306" text-anchor="middle" fill="var(--ink-3)" font-size="10.5">00:00</text>
        <text x="175" y="306" text-anchor="middle" fill="var(--ink-3)" font-size="10.5">06:00</text>
        <text x="275" y="306" text-anchor="middle" fill="var(--amber)" font-size="10.5" font-weight="700">12:00 太陽最大</text>
        <text x="385" y="306" text-anchor="middle" fill="var(--err)" font-size="10.5" font-weight="700">18:00 日落陡升</text>
        <text x="466" y="306" text-anchor="middle" fill="var(--ink-3)" font-size="10.5">24:00</text>

        <!-- Original total demand (dashed) -->
        <path d="M74 252 C130 250, 175 215, 275 206 C340 202, 395 208, 468 242" fill="none" stroke="var(--ink-3)" stroke-width="2" stroke-dasharray="5,4"/>
        <text x="275" y="198" text-anchor="middle" fill="var(--ink-3)" font-size="10.5">總用電需求（未扣光電）</text>

        <!-- Net load duck curve -->
        <path d="M74 252 C130 250, 165 234, 200 246 C235 262, 260 282, 292 276 C330 268, 360 218, 400 206 C428 198, 448 220, 468 242" fill="none" stroke="var(--brand-2)" stroke-width="3.5"/>
        <circle cx="275" cy="278" r="5" fill="var(--amber)"/>
        <text x="275" y="266" text-anchor="middle" fill="var(--amber)" font-size="11" font-weight="800">鴨肚子（中午光電大發）</text>
        <circle cx="394" cy="208" r="5" fill="var(--err)"/>
        <text x="372" y="232" text-anchor="middle" fill="var(--err)" font-size="11" font-weight="800">鴨脖子爬坡</text>

        <!-- Solution callout box on right -->
        <rect x="502" y="188" width="232" height="114" rx="12" fill="var(--surface-tint)" stroke="var(--brand-2)" stroke-width="1.6"/>
        <text x="518" y="210" fill="var(--brand)" font-size="12.5" font-weight="800">⚡ 解法四大支柱（必考！）</text>
        <text x="518" y="232" fill="var(--ink-2)" font-size="11.5">1. 儲能系統 BESS（中午存、傍晚放）</text>
        <text x="518" y="252" fill="var(--ink-2)" font-size="11.5">2. 抽蓄水力發電（大型水電池）</text>
        <text x="518" y="272" fill="var(--ink-2)" font-size="11.5">3. 需量反應＆夜尖峰時間電價</text>
        <text x="518" y="292" fill="var(--ink-2)" font-size="11.5">4. 燃氣快速啟停機組補位</text>
      </svg>`,
      analogy: {
        title: "💡 零基礎生活比喻：地球是一間蓋著棉被的溫室",
        text: "溫室氣體就像地球蓋的棉被：原本厚度剛剛好，讓地球維持在適合人類居住的溫度；工業革命後大量燃燒煤炭、石油與天然氣，等於不斷多加厚棉被，熱氣散不出去導致暖化與極端氣候。而各種溫室氣體的「保暖威力」不同，衡量 1 公斤該氣體相當於幾公斤二氧化碳的威力倍數，就是考試必考的 GWP（全球暖化潛勢）！"
      },
      sections: [
        {
          heading: "一、溫室氣體基本觀念與 7 大管制氣體",
          bullets: [
            "<strong>人為 vs 自然氣候變遷</strong>：UNFCCC 明確將「氣候變遷」界定為歸因於<strong>人類活動</strong>直接或間接改變大氣組成所引起的變化，與自然氣候變異加以區隔。",
            "<strong>七大溫室氣體（京都議定書 6 種 ＋ 杜哈修正案新增 NF3）</strong>：二氧化碳（CO2）、甲烷（CH4）、氧化亞氮（N2O）、氫氟碳化物（HFCs）、全氟碳化物（PFCs）、六氟化硫（SF6）、三氟化氮（NF3）。後四類統稱<strong>含氟氣體</strong>，排放量雖小但 GWP 極高（如 SF6 可達 2 萬倍以上），常見於冷媒、半導體蝕刻與高壓開關。",
            "<strong>溫升紅線與二氧化碳當量（CO2e）</strong>：為了讓不同氣體能加總比較，全部透過「排放量 × GWP」換算成統一貨幣單位 <strong>CO2e（二氧化碳當量）</strong>。IPCC 指出要將本世紀末溫升控制在 2°C 以內，大氣 CO2 濃度須力守 450 ppm 以下；《巴黎協定》更以 1.5°C 為努力目標（對應 IPCC AR6 極低碳情境 <strong>SSP1-1.9</strong>）。"
          ]
        },
        {
          heading: "二、聯合國氣候談判 30 年關鍵里程碑（必考時間線）",
          table: {
            headers: ["年份／會議", "核心協定與制度", "零基礎必背關鍵字"],
            rows: [
              ["1992 地球高峰會", "UNFCCC（氣候變化綱要公約）", "1994 生效；確立「共同但有區別的責任（CBDR）」；分附件一（已開發）與非附件一國家，無強制罰則。"],
              ["1997 COP3", "《京都議定書》", "2005 生效（55 國＋55% 排放雙門檻）；僅強制要求附件一國家 2008–2012 較 1990 減 5.2%；首創三機制：ET（排放交易）、JI（聯合減量）、CDM（清潔發展機制）。"],
              ["2015 COP21", "《巴黎協定》", "2016 生效；改採「由下而上」全球共同參與，各國提交 NDC（國家自定貢獻），每 5 年檢視更新並進行全球盤點（GST）；第 6 條奠定跨國碳信用交易架構（6.2 ITMOs、6.4 PACM）。"],
              ["2021 COP26", "《格拉斯哥氣候公約》", "首度將化石燃料寫入決議：逐步減少（Phase Down）未減排燃煤發電、逐步淘汰無效率化石燃料補貼；完成巴黎協定規則書。"],
              ["2022 COP27", "夏姆錫克氣候協議", "同意成立「損失與損害基金（Loss and Damage Fund）」，協助脆弱開發中國家因應極端氣候災害。"],
              ["2023 COP28", "阿聯酋共識（杜拜）", "完成首屆全球盤點（GST）；達成「轉型脫離化石燃料」、2030 全球再生能源裝置容量增至 3 倍、能源效率年均改善率增至 2 倍；損失與損害基金正式啟動運作。"],
              ["2024 COP29", "巴庫氣候融資協議", "敲定新集體量化氣候融資目標（NCQG）：已開發國家於 2035 前每年籌措至少 3,000 億美元；通過巴黎協定第 6.4 條全球碳市場標準。"],
              ["2025 COP30", "貝倫（巴西）", "各國提交升級版 NDC 3.0（2035 目標），深化森林保育、氣候調適與氣候融資落實。"]
            ]
          }
        },
        {
          heading: "三、三個常搞混的名詞：碳中和、淨零碳排、溫室氣體淨零",
          table: {
            headers: ["名詞", "涵蓋氣體", "核心作法與重點差異"],
            rows: [
              ["碳中和（Carbon Neutrality）", "依宣告邊界（可為 CO2 或全部 GHG）", "允許先減量後，對殘餘排放購買合規碳權（抵換）來達成淨排放為零；最新國際標準為 ISO 14068-1:2023。"],
              ["淨零碳排（Net Zero CO2）", "僅限二氧化碳（CO2）", "將人為 CO2 排放降到極低，其餘以人為 CO2 移除（森林碳匯、CCUS、DAC）達成平衡。"],
              ["溫室氣體淨零（Net Zero GHG）", "所有溫室氣體（7 大氣體皆納管）", "最嚴格！必須涵蓋全價值鏈大幅實質減量（如 SBTi 要求減量 ≥ 90%），極少量殘餘排放僅能以「移除型」額度中和，不得無上限靠買碳權解決。"],
              ["負碳排（Carbon Negative）", "移除量 ＞ 排放量", "從大氣中永久移除的碳量大於自身排放量，對大氣產生淨減碳貢獻。"]
            ]
          }
        },
        {
          heading: "四、台灣 2050 淨零路徑與能源轉型核心策略",
          bullets: [
            "<strong>台灣 2050 淨零架構（國發會）</strong>：四大轉型（能源、產業、生活、社會轉型）＋ 兩大治理基礎（科技研發、氣候法制）＋ 十二項關鍵戰略（風電／光電、氫能、前瞻能源、電力系統與儲能、節能、CCUS、運具電動化、資源循環零廢棄、自然碳匯、淨零綠生活、綠色金融、公正轉型）。",
            "<strong>公正轉型（Just Transition）</strong>：在轉向淨零過程中「盡力不遺落任何人」，針對受高碳產業退場衝擊的勞工與社區提供輔導、再培訓與社會支持。"
          ]
        }
      ],
      pitfalls: [
        "把 COP26 記成「全面淘汰燃煤（Phase Out）」：實際決議文字最後改為「逐步減少（Phase Down）未減排煤電」，考試超愛挖這個字眼陷阱！",
        "以為京都議定書跟巴黎協定都只管已開發國家：京都議定書僅強制規範附件一國家；巴黎協定改為所有締約方（含開發中國家）皆須提交 NDC。",
        "搞混『氣候減緩（Mitigation）』與『氣候調適（Adaptation）』：減緩是「治本」（減少排碳、發展綠電、增加碳匯）；調適是「治標防禦」（蓋防洪堤、抗旱作物、防熱浪設計）。"
      ],
      miniQuiz: {
        q: "COP28 杜拜氣候峰會完成《巴黎協定》首次全球盤點（GST），並達成 2030 年全球能源轉型量化共識，下列哪一組目標正確？",
        opts: [
          "再生能源裝置容量增至 2 倍、能源效率年均改善率增至 3 倍",
          "再生能源裝置容量增至 3 倍、能源效率年均改善率增至 2 倍",
          "全面立即禁用所有天然氣與燃煤電廠（Phase Out）",
          "所有國家於 2030 年前達成溫室氣體零排放"
        ],
        ans: 1,
        exp: "必背口訣「再生 3 倍、能效 2 倍」！COP28 明確宣示 2030 年全球再生能源裝置容量增至 3 倍、能源效率改善率提升為 2 倍，並推動轉型脫離化石燃料。"
      },
      practiceAction: {
        label: "📘 練習考科一 L111 重點題組",
        action: "open-study-tab",
        arg: "ch1"
      }
    },
    {
      id: "hb-2",
      num: "第 2 堂",
      badge: "考科一 · L112 核心實務",
      subjectTag: "國際倡議・CBAM・碳費・碳權",
      readTime: "約 18 分鐘",
      title: "企業淨零工具箱：國際倡議、CBAM 與碳交易",
      summary: "一張全景架構圖理清滿天飛的 ESG 英文縮寫（GRI/SASB/TCFD/IFRS S2/CDP/SBTi/RE100），白話看懂歐盟 CBAM 碳關稅、台灣碳費與強制／自願碳市場差別。",
      diagramTitle: "🏛️ 全景架構圖｜企業淨零四大外部壓力與工具分工（一張圖看懂所有英文縮寫！）",
      diagramCaption: "不再死背零散縮寫：把企業面臨的淨零要求分為「寫報告、訂目標、繳碳費／碳關稅、買憑證／碳權」四個象限，且牢記 T-REC 與碳權絕不可混用！",
      diagramSvg: `<svg viewBox="0 0 760 286" width="100%" role="img" aria-label="企業淨零生態系全景架構圖" style="display:block;max-width:100%;height:auto;font-family:'Noto Sans TC','PingFang TC',sans-serif;">
        <!-- Q1: Disclosure Frameworks -->
        <rect x="12" y="12" width="358" height="122" rx="14" fill="var(--surface)" stroke="var(--brand)" stroke-width="2"/>
        <rect x="12" y="12" width="358" height="30" rx="14" fill="var(--brand)"/>
        <text x="191" y="32" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">① 永續與氣候揭露準則（怎麼寫報告）</text>
        <rect x="24" y="52" width="102" height="70" rx="10" fill="var(--surface-tint)" stroke="var(--border)"/>
        <text x="75" y="74" text-anchor="middle" fill="var(--brand)" font-size="13" font-weight="800">GRI</text>
        <text x="75" y="92" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">廣泛利害關係人</text>
        <text x="75" y="109" text-anchor="middle" fill="var(--ink-3)" font-size="10">衝擊重大性</text>

        <rect x="136" y="52" width="106" height="70" rx="10" fill="var(--surface-tint)" stroke="var(--border)"/>
        <text x="189" y="74" text-anchor="middle" fill="var(--brand)" font-size="13" font-weight="800">SASB</text>
        <text x="189" y="92" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">77 行業指標</text>
        <text x="189" y="109" text-anchor="middle" fill="var(--ink-3)" font-size="10">投資人財務面</text>

        <rect x="252" y="52" width="106" height="70" rx="10" fill="var(--surface-tint)" stroke="var(--border)"/>
        <text x="305" y="74" text-anchor="middle" fill="var(--brand)" font-size="12.5" font-weight="800">TCFD→S2</text>
        <text x="305" y="92" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">治・策・風・指</text>
        <text x="305" y="109" text-anchor="middle" fill="var(--ink-3)" font-size="10">實體/轉型風險</text>

        <!-- Q2: Targets & Supply Chain -->
        <rect x="390" y="12" width="358" height="122" rx="14" fill="var(--surface)" stroke="var(--brand-2)" stroke-width="2"/>
        <rect x="390" y="12" width="358" height="30" rx="14" fill="var(--brand-2)"/>
        <text x="569" y="32" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">② 減碳承諾與供應鏈評級（怎麼訂目標）</text>
        <rect x="402" y="52" width="106" height="70" rx="10" fill="var(--surface-tint)" stroke="var(--border)"/>
        <text x="455" y="74" text-anchor="middle" fill="var(--brand)" font-size="13" font-weight="800">SBTi</text>
        <text x="455" y="92" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">1.5°C 科學目標</text>
        <text x="455" y="109" text-anchor="middle" fill="var(--ink-3)" font-size="10">實減≥90%/抵≤10%</text>

        <rect x="518" y="52" width="104" height="70" rx="10" fill="var(--surface-tint)" stroke="var(--border)"/>
        <text x="570" y="74" text-anchor="middle" fill="var(--brand)" font-size="13" font-weight="800">RE100</text>
        <text x="570" y="92" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">100% 再生電力</text>
        <text x="570" y="109" text-anchor="middle" fill="var(--err)" font-size="10" font-weight="700">不含核能/燃料</text>

        <rect x="632" y="52" width="104" height="70" rx="10" fill="var(--surface-tint)" stroke="var(--border)"/>
        <text x="684" y="74" text-anchor="middle" fill="var(--brand)" font-size="13" font-weight="800">CDP</text>
        <text x="684" y="92" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">氣候/水/森林</text>
        <text x="684" y="109" text-anchor="middle" fill="var(--ink-3)" font-size="10">供應鏈 A~D- 評等</text>

        <!-- Q3: Carbon Pricing & CBAM -->
        <rect x="12" y="150" width="358" height="124" rx="14" fill="var(--surface)" stroke="var(--amber-border)" stroke-width="2"/>
        <rect x="12" y="150" width="358" height="30" rx="14" fill="var(--amber)"/>
        <text x="191" y="170" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">③ 碳定價與邊境關稅（要繳多少錢）</text>
        <text x="26" y="202" fill="var(--ink)" font-size="12" font-weight="800">🇪🇺 歐盟 CBAM（2026 正式買憑證）</text>
        <text x="26" y="220" fill="var(--ink-2)" font-size="11.2">• 六大產業口訣：「鋼・水・化・鋁・電・氫」</text>
        <text x="26" y="236" fill="var(--ink-2)" font-size="11.2">• 複雜產品預設值上限 20%；僅「外顯碳價」可折抵</text>
        <text x="26" y="258" fill="var(--brand)" font-size="11.8" font-weight="800">🇹🇼 台灣碳費（環境部）：年排 ≥ 2.5 萬噸製造/電力業</text>

        <!-- Q4: Carbon Credit vs T-REC -->
        <rect x="390" y="150" width="358" height="124" rx="14" fill="var(--surface)" stroke="var(--ok-border)" stroke-width="2"/>
        <rect x="390" y="150" width="358" height="30" rx="14" fill="var(--ok)"/>
        <text x="569" y="170" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">④ 碳市場＆憑證紅線（考題最愛混考！）</text>

        <rect x="404" y="190" width="156" height="72" rx="10" fill="var(--surface-tint)" stroke="var(--border)"/>
        <text x="482" y="209" text-anchor="middle" fill="var(--brand)" font-size="12" font-weight="800">碳權 Carbon Credit</text>
        <text x="482" y="226" text-anchor="middle" fill="var(--ink-2)" font-size="10.8">1 單位 ＝ 1 公噸 CO2e</text>
        <text x="482" y="242" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">真外永可避 · TCX 交易</text>
        <text x="482" y="256" text-anchor="middle" fill="var(--err)" font-size="10" font-weight="700">不可扣減盤查清冊！</text>

        <text x="572" y="230" text-anchor="middle" fill="var(--err)" font-size="15" font-weight="900">≠</text>

        <rect x="584" y="190" width="152" height="72" rx="10" fill="var(--ok-bg)" stroke="var(--ok-border)"/>
        <text x="660" y="209" text-anchor="middle" fill="var(--ok)" font-size="12" font-weight="800">綠電憑證 T-REC</text>
        <text x="660" y="226" text-anchor="middle" fill="var(--ink-2)" font-size="10.8">1 張 ＝ 1,000 度綠電</text>
        <text x="660" y="242" text-anchor="middle" fill="var(--ink-2)" font-size="10.5">經濟部標檢局核發</text>
        <text x="660" y="256" text-anchor="middle" fill="var(--ok)" font-size="10" font-weight="700">可降類別 2 市場別！</text>
      </svg>`,
      analogy: {
        title: "💡 零基礎生活比喻：把這堆英文縮寫想成「企業健康檢查的各種報告」",
        text: "GRI 是給社會大眾與員工看的「全方位體檢表」；SASB 與 IFRS S2 是給銀行和股東看的「財務影響病歷表」；CDP 是大客戶發來的「供應鏈問卷調查」；SBTi 是醫生認證的「科學減重計畫書」；RE100 則是承諾「以後只喝 100% 綠電」的宣言；而 CBAM 就是歐盟海關對高碳商品課徵的「碳體重過重補稅單」！"
      },
      sections: [
        {
          heading: "一、一張表秒懂 7 大國際永續與淨零倡議",
          table: {
            headers: ["縮寫", "核心定位與對象", "考試必抓關鍵字"],
            rows: [
              ["GRI", "全球永續性報告準則（最通用）", "對象為廣泛利害關係人（非僅投資人）；強調「衝擊重大性」，台灣上市櫃永續報告書主要依循框架。"],
              ["SASB", "永續會計準則（投資人導向）", "細分 77 個產業別財務重大永續指標，現已整併納入 ISSB（IFRS 基金會）體系。"],
              ["TCFD → IFRS S2", "氣候相關財務揭露", "四大核心架構口訣「治・策・風・指」（治理、策略、風險管理、指標與目標）；區分實體風險（立即性颱風／長期性海平面上升）與轉型風險（法規碳費、技術、市場、聲譽）。TCFD 已於 2023 年解散，由 ISSB 之 IFRS S2 接棒。"],
              ["CDP", "全球環境資訊揭露平台", "國際品牌大廠要求供應商填報氣候變遷、水安全與森林問卷，並評定 A 到 D- 等級。"],
              ["SBTi", "科學基礎減量目標倡議", "協助企業依 1.5°C 路徑設定短／長期減量目標；淨零標準要求價值鏈實質減量 ≥ 90%，殘餘 ≤ 10% 才以碳移除中和。"],
              ["RE100", "全球再生能源倡議", "企業承諾最遲於 2050 年達成全球營運 100% 使用再生能源電力（僅涵蓋電力，不包含天然氣或汽柴油燃料，且排除核能）。"],
              ["EP100 / EV100", "能效翻倍 / 運具電動化", "EP100 主打提升能源生產力（導入 ISO 50001 能源管理）；EV100 主打 2030 前企業車隊電動化與廣設充電樁。"]
            ]
          }
        },
        {
          heading: "二、歐盟 CBAM（碳邊境調整機制）白話解析",
          bullets: [
            "<strong>為什麼要有 CBAM？</strong>：防範「碳洩漏（Carbon Leakage）」——避免歐洲高排碳企業為了逃避 EU ETS 高昂碳價，把工廠外移到碳管制寬鬆的國家生產再賣回歐盟。",
            "<strong>六大管制產品口訣「鋼水化鋁電氫」</strong>：鋼鐵、水泥、肥料（化工）、鋁、電力、氫氣（以及部分特定下游製品如螺絲、螺帽與前驅物）。",
            "<strong>兩大關鍵時間點</strong>：<strong>過渡期（2023/10 – 2025/12）</strong>僅須按季申報產品碳含量，不需繳費；<strong>正式施行期（2026/01 起）</strong>歐盟進口商必須依產品隱含排放量購買並繳交 CBAM 憑證。",
            "<strong>考題三大高頻數字與規則</strong>：(1) 複雜產品申報時，使用歐盟預設值（Default Values）的排放占比<strong>不得超過 20%</strong>；(2) 若出口國已課徵「<strong>外顯碳價</strong>」（例如台灣碳費、碳稅或 ETS 費用），憑已繳納證明可於 CBAM 應繳憑證中<strong>扣抵</strong>；(3) 2026 年起隨 EU ETS 免費配額逐年退場（至 2034 歸零），CBAM 繳費比例同步提高。"
          ]
        },
        {
          heading: "三、台灣《氣候變遷因應法》與碳費制度重點",
          bullets: [
            "<strong>法律位階與目標</strong>：2023 年由《溫室氣體減量及管理法》修正公布，正式將 <strong>2050 淨零排放</strong>寫入法律，主管機關為<strong>環境部</strong>。",
            "<strong>碳費徵收對象</strong>：年溫室氣體直接排放（範疇一）加計使用電力間接排放（範疇二）合計達 <strong>2.5 萬公噸 CO2e 以上</strong>之電力業、燃氣供應業及製造業。",
            "<strong>優惠與配套工具</strong>：企業提出「自主減量計畫」達成指定減量目標可適用優惠費率；符合高碳洩漏風險事業者可適用排放量調整係數；亦可依規定上限使用合規減量額度（碳權）扣減應繳碳費。"
          ]
        },
        {
          heading: "四、強制碳市場 vs 自願碳市場、碳權 5 原則與 T-REC 差別",
          table: {
            headers: ["比較維度", "強制性碳市場（ETS 總量管制交易）", "自願性碳市場（VCM 專案減量碳權）"],
            rows: [
              ["運作邏輯", "政府設定總排放上限（Cap）並核配排放額度（Allowance），排太少可賣、排太多要買（如 EU ETS）。", "減碳專案經第三方確證／查證後核發「碳信用額度（Carbon Credit，1 單位＝1 公噸 CO2e）」，供企業自願抵換或碳費扣減。"],
              ["確定性差異", "減量總量確定，但市場碳價隨供需浮動。", "碳稅／碳費則是價格確定，但最終減量成效不確定。"],
              ["碳權品質口訣", "—", "必背五大原則「真・外・永・可・避」：真實性、外加性、永久性、可量測／查證、避免重複計算。"]
            ]
          }
        }
      ],
      pitfalls: [
        "把「碳稅／碳費」和「總量管制交易（ETS）」的確定性搞反：碳稅／碳費是「價格確定、減量成效不確定」；ETS 是「減量總量確定、市場碳價浮動不確定」。",
        "以為 RE100 包含核能或生質燃料鍋爐：RE100 只看「電力」，且僅承認再生能源發電，核電不在列！",
        "以為台灣碳費是由經濟部或財政部收：碳費主管機關是<strong>環境部</strong>；T-REC 綠電憑證是<strong>經濟部標準檢驗局</strong>；上市櫃永續報告書揭露規範是<strong>金管會</strong>。"
      ],
      miniQuiz: {
        q: "下列關於「台灣再生能源憑證（T-REC）」與「自願性碳權（Carbon Credit）」的敘述，何者正確？",
        opts: [
          "1 張 T-REC 代表減碳 1 公噸 CO2e，可直接用來抵換範疇一的鍋爐排放",
          "1 張 T-REC 代表 1,000 度再生能源電力，可用於降低盤查中類別 2（市場別）電力排放",
          "T-REC 與碳權皆由金管會統一核發並於證交所交易",
          "企業買足碳權後，即可將 ISO 14064-1 盤查清冊的類別 1 排放量直接登錄為 0"
        ],
        ans: 1,
        exp: "T-REC 由經濟部標準檢驗局核發，1 張 = 1,000 度（1 MWh）綠電，用於類別 2 市場別計算；碳權則為 1 公噸 CO2e 減量額度，絕不可直接把盤查清冊數據歸零！"
      },
      practiceAction: {
        label: "🧮 練 CBAM 與碳定價動態計算",
        action: "start-dynamic-calc",
        count: 15
      }
    },
    {
      id: "hb-3",
      num: "第 3 堂",
      badge: "考科一 · L11205 防漂綠專章",
      subjectTag: "PAS 2060 → ISO 14068-1:2023",
      readTime: "約 10 分鐘",
      title: "碳中和實戰與防漂綠（ISO 14068-1:2023）",
      summary: "別再以為花錢買碳權就等於碳中和！用倒金字塔圖解一次看懂 ISO 14068-1 碳中和階層、5 年／12 個月碳權時效與防漂綠公開揭露 4 大紅線。",
      diagramTitle: "🔺 視覺架構圖｜ISO 14068-1 碳中和階層順序 ＋ 防漂綠 4 條紅線",
      diagramCaption: "順序絕不能顛倒：必須先盡力「減量」，再「增強移除」，最後剩下真的減不掉的殘餘排放，才能用符合 5 年／12 個月規範的高品質碳權抵換！",
      diagramSvg: `<svg viewBox="0 0 760 250" width="100%" role="img" aria-label="ISO 14068-1 碳中和階層與防漂綠紅線圖" style="display:block;max-width:100%;height:auto;font-family:'Noto Sans TC','PingFang TC',sans-serif;">
        <!-- Left: Inverted Pyramid Hierarchy -->
        <text x="196" y="26" text-anchor="middle" fill="var(--brand)" font-size="13.5" font-weight="800">碳中和三階優先順序（不可顛倒）</text>

        <polygon points="24,42 368,42 332,98 60,98" fill="var(--brand)" opacity="0.92"/>
        <text x="196" y="67" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">第 1 優先｜源頭減量（Reduction）</text>
        <text x="196" y="86" text-anchor="middle" fill="#e0f7fa" font-size="11.5">製程節能、設備汰換、導入再生能源</text>

        <polygon points="66,108 326,108 290,164 102,164" fill="var(--brand-2)" opacity="0.92"/>
        <text x="196" y="133" text-anchor="middle" fill="#fff" font-size="13.5" font-weight="800">第 2 優先｜增強移除（Removal）</text>
        <text x="196" y="152" text-anchor="middle" fill="#e6fffa" font-size="11.5">森林碳匯、海洋藍碳、CCUS 技術移除</text>

        <polygon points="108,174 284,174 248,230 144,230" fill="var(--amber)" opacity="0.92"/>
        <text x="196" y="199" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">第 3 最後手段｜抵換</text>
        <text x="196" y="218" text-anchor="middle" fill="#fff7ed" font-size="11">僅針對殘餘排放買高品質碳權</text>

        <!-- Right: 4 Anti-Greenwashing Rules -->
        <text x="572" y="26" text-anchor="middle" fill="var(--err)" font-size="13.5" font-weight="800">🚫 ISO 14068-1 防漂綠 4 大鐵律</text>

        <rect x="404" y="42" width="340" height="42" rx="10" fill="var(--surface)" stroke="var(--border)"/>
        <rect x="404" y="42" width="6" height="42" rx="3" fill="var(--err)"/>
        <text x="422" y="60" fill="var(--ink)" font-size="12.5" font-weight="800">1. 原始盤查清冊「絕不歸零」</text>
        <text x="422" y="76" fill="var(--ink-2)" font-size="11">總排放量與碳權抵換量必須分開透明揭露</text>

        <rect x="404" y="92" width="340" height="42" rx="10" fill="var(--surface)" stroke="var(--border)"/>
        <rect x="404" y="92" width="6" height="42" rx="3" fill="var(--brand)"/>
        <text x="422" y="110" fill="var(--ink)" font-size="12.5" font-weight="800">2. 碳權核發年限 ≤ 5 年</text>
        <text x="422" y="126" fill="var(--ink-2)" font-size="11">避免企業大量收購過時廉價的陳年舊碳權</text>

        <rect x="404" y="142" width="340" height="42" rx="10" fill="var(--surface)" stroke="var(--border)"/>
        <rect x="404" y="142" width="6" height="42" rx="3" fill="var(--brand-2)"/>
        <text x="422" y="160" fill="var(--ink)" font-size="12.5" font-weight="800">3. 宣告後 12 個月內完成註銷</text>
        <text x="422" y="176" fill="var(--ink-2)" font-size="11">須於公開登錄系統註銷（Retirement）防重複計算</text>

        <rect x="404" y="192" width="340" height="42" rx="10" fill="var(--surface)" stroke="var(--border)"/>
        <rect x="404" y="192" width="6" height="42" rx="3" fill="var(--amber)"/>
        <text x="422" y="210" fill="var(--ink)" font-size="12.5" font-weight="800">4. 碳匯逆轉／撤銷須主動增計</text>
        <text x="422" y="226" fill="var(--ink-2)" font-size="11">若造林遇火災流失，須補計排放或補買額度</text>
      </svg>`,
      analogy: {
        title: "💡 零基礎生活比喻：減肥不能只靠修圖軟體",
        text: "如果企業排了一大堆碳，卻什麼製程都沒改善，直接買一堆廉價碳權就宣稱「我們碳中和了」，這就像沒運動卻靠修圖宣稱變瘦，在國際上叫「漂綠（Greenwashing）」。ISO 14068-1 規定：你必須先真正節能減碳（減量），再提升碳移除（移除），最後剩下一小塊減不掉的，才能用高品質碳權來抵換，而且原始體重（排放清冊）必須誠實寫出來！"
      },
      sections: [
        {
          heading: "一、從 PAS 2060 到 ISO 14068-1:2023 的升級重點",
          bullets: [
            "<strong>標準演進</strong>：過去國際廣泛參考英國標準協會的 <strong>PAS 2060</strong> 宣告碳中和；2023 年底國際標準組織正式發布 <strong>ISO 14068-1:2023</strong>，成為全球統一且更嚴格的碳中和標準。",
            "<strong>四大可宣告主體</strong>：組織（Organization）、產品／服務（Product/Service）、活動（Event，如國際展覽或演唱會）、建築／場域等，但須明確界定系統邊界並揭露任何排除項理由。"
          ]
        },
        {
          heading: "二、考試最愛考的 4 大防漂綠硬規定對照表",
          table: {
            headers: ["防漂綠條款", "標準硬性規定", "常考錯誤選項"],
            rows: [
              ["清冊原始排放量", "購買碳權抵換後，原始碳盤查排放量必須照實揭露，絕不可歸零或篡改，應將「總排放量」與「抵換量」分列呈現。", "「買足碳權後即可將組織年度排放量登錄為 0」→ 錯！"],
              ["碳權核發年限", "用於抵換之碳信用額度，其核發日期距使用原則上不超過 5 年（鼓勵使用近期真實減量專案）。", "「可無限期使用十年前庫存舊碳權」→ 錯！"],
              ["碳權註銷時限", "須於公開宣告碳中和起算 12 個月內，在公開註冊登錄系統完成碳權「註銷（Retirement）」，防止一權多賣。", "「買來存在帳戶內不需註銷」→ 錯！"],
              ["移除逆轉處理", "若用以抵換之移除型碳匯（例如造林專案）發生森林大火等撤銷／逆轉事件，應將流失碳量增計回排放清冊或補行抵換。", "「天災導致碳匯流失免責不須處理」→ 錯！"]
            ]
          }
        },
        {
          heading: "三、碳中和管理計畫的短中長期思維",
          bullets: [
            "<strong>不可永遠停在只靠買碳權</strong>：ISO 14068-1 要求組織制定「碳中和路徑與管理計畫」，設定短期、中期與長期減量目標。",
            "<strong>朝向淨零過渡</strong>：短期內允許使用合規減量型碳權抵換，但隨時間推進應逐步提高「<strong>移除型碳權（Carbon Removal Credits）</strong>」占比，最終邁向實質淨零。"
          ]
        }
      ],
      pitfalls: [
        "混淆「碳中和宣告」與「ISO 14064-1 碳盤查」：碳盤查只算你排了多少碳（不扣碳權）；碳中和宣告才會在盤查減量後，額外以合規碳權平衡未減盡的殘餘排放。",
        "忘記「5 年年限、12 個月內註銷」這組黃金數字，這是考科一近兩年最高頻的條文細節題之一。"
      ],
      miniQuiz: {
        q: "依 ISO 14068-1:2023 規範，企業進行碳中和宣告時所使用之碳信用額度，原則上核發年限與完成註銷時限分別為何？",
        opts: [
          "核發年限不超過 3 年、宣告後 6 個月內註銷",
          "核發年限不超過 5 年、宣告後 12 個月內註銷",
          "核發年限不超過 10 年、宣告後 24 個月內註銷",
          "無年限限制，僅需在企業內部帳本登記即可"
        ],
        ans: 1,
        exp: "必背黃金數字：碳權核發距使用原則上不超過 5 年，且應於公開宣告碳中和後 12 個月內於公開登錄系統完成註銷（Retirement）。"
      },
      practiceAction: {
        label: "📘 檢視 L112 完整條文與比較表",
        action: "open-study-tab",
        arg: "ch2"
      }
    },
    {
      id: "hb-4",
      num: "第 4 堂",
      badge: "考科二 · L121 盤查核心",
      subjectTag: "ISO 14064-1:2018 ＋ 台灣法規 ＋ 互動計算演練",
      readTime: "約 22 分鐘",
      title: "手把手看懂組織型碳盤查與必考計算題",
      summary: "用「工廠圍牆內外」邊界圖秒懂 ISO 14064-1 類別 1–6，記牢台灣環境部申報黃金數字，並直接在下方互動碳排計算機親手演練 4 大必考公式！",
      diagramTitle: "🏭 邊界架構圖｜一張圖秒判 ISO 14064-1 類別 1–6 ＋ 環境部盤查六步驟",
      diagramCaption: "把企業想像成「圍牆內（類別 1 直接排）」、外接電線（類別 2 輸入能源）、以及「圍牆外上下游（類別 3 運輸、類別 4 買進來＋委外廢棄物、類別 5 賣出去）」，3 秒就能秒判考題！",
      diagramSvg: `<svg viewBox="0 0 760 310" width="100%" role="img" aria-label="ISO 14064-1 類別 1-6 邊界全景圖與六步驟" style="display:block;max-width:100%;height:auto;font-family:'Noto Sans TC','PingFang TC',sans-serif;">
        <!-- Top: 6-step flow -->
        <rect x="10" y="8" width="740" height="58" rx="12" fill="var(--surface-tint)" stroke="var(--border)"/>
        <text x="24" y="29" fill="var(--brand)" font-size="12" font-weight="800">環境部盤查六步驟（邊・源・算・報・查）｜4/30 登錄 · 10/31 查驗 · 小數第 3 位 · 保存 6 年</text>
        <g font-size="11.5" font-weight="700" text-anchor="middle">
          <rect x="24" y="36" width="108" height="22" rx="6" fill="var(--brand)"/><text x="78" y="51" fill="#fff">1. 邊界設定</text>
          <rect x="144" y="36" width="108" height="22" rx="6" fill="var(--brand)"/><text x="198" y="51" fill="#fff">2. 排放源鑑別</text>
          <rect x="264" y="36" width="108" height="22" rx="6" fill="var(--brand-2)"/><text x="318" y="51" fill="#fff">3. 量化計算</text>
          <rect x="384" y="36" width="108" height="22" rx="6" fill="var(--brand-2)"/><text x="438" y="51" fill="#fff">4. 數據品質管理</text>
          <rect x="504" y="36" width="108" height="22" rx="6" fill="var(--ok)"/><text x="558" y="51" fill="#fff">5. 盤查報告書</text>
          <rect x="624" y="36" width="112" height="22" rx="6" fill="var(--ok)"/><text x="680" y="51" fill="#fff">6. 第三方查證</text>
        </g>

        <!-- Left: Upstream (Cat 3 & Cat 4) -->
        <rect x="10" y="82" width="212" height="218" rx="14" fill="var(--surface)" stroke="var(--border)" stroke-width="1.6"/>
        <text x="116" y="104" text-anchor="middle" fill="var(--ink)" font-size="12.5" font-weight="800">⬅ 圍牆外・上游間接</text>

        <rect x="22" y="116" width="188" height="80" rx="10" fill="var(--surface-tint)" stroke="var(--brand-2)"/>
        <text x="116" y="135" text-anchor="middle" fill="var(--brand)" font-size="12" font-weight="800">類別 4｜組織使用產品</text>
        <text x="116" y="153" text-anchor="middle" fill="var(--ink-2)" font-size="11">• 採購原物料 / 資本財</text>
        <text x="116" y="169" text-anchor="middle" fill="var(--err)" font-size="11" font-weight="700">• 委外廢棄物清運處理 ★</text>
        <text x="116" y="185" text-anchor="middle" fill="var(--ink-3)" font-size="10.5">（買進來的商品與服務）</text>

        <rect x="22" y="206" width="188" height="82" rx="10" fill="var(--surface-tint)" stroke="var(--brand-2)"/>
        <text x="116" y="225" text-anchor="middle" fill="var(--brand)" font-size="12" font-weight="800">類別 3｜運輸間接排放</text>
        <text x="116" y="243" text-anchor="middle" fill="var(--ink-2)" font-size="11">• 上下游貨運配送</text>
        <text x="116" y="259" text-anchor="middle" fill="var(--ink-2)" font-size="11">• 員工上下班通勤</text>
        <text x="116" y="275" text-anchor="middle" fill="var(--ink-2)" font-size="11">• 商務出差（高鐵/機票）</text>

        <!-- Center: Company Fence (Cat 1 + Cat 2) -->
        <rect x="238" y="82" width="284" height="218" rx="16" fill="var(--surface-tint)" stroke="var(--brand)" stroke-width="2.5" stroke-dasharray="7,4"/>
        <text x="380" y="104" text-anchor="middle" fill="var(--brand)" font-size="13" font-weight="800">🏢 組織邊界（工廠圍牆內）</text>

        <rect x="252" y="116" width="256" height="96" rx="12" fill="var(--surface)" stroke="var(--brand)" stroke-width="1.8"/>
        <text x="380" y="136" text-anchor="middle" fill="var(--brand)" font-size="12.5" font-weight="800">類別 1（範疇一）｜直接排放</text>
        <text x="266" y="156" fill="var(--ink-2)" font-size="11">① 固定燃燒：鍋爐、緊急發電機</text>
        <text x="266" y="172" fill="var(--ink-2)" font-size="11">② 製程排放：乙炔焊接、煆燒反應</text>
        <text x="266" y="188" fill="var(--ink-2)" font-size="11">③ 移動燃燒：公司自有公務車/堆高機</text>
        <text x="266" y="204" fill="var(--ink-2)" font-size="11">④ 逸散排放：冷媒、化糞池、滅火器</text>

        <rect x="252" y="220" width="256" height="68" rx="12" fill="var(--amber-bg)" stroke="var(--amber-border)" stroke-width="1.8"/>
        <text x="380" y="240" text-anchor="middle" fill="var(--amber)" font-size="12.5" font-weight="800">類別 2（範疇二）｜輸入能源</text>
        <text x="380" y="258" text-anchor="middle" fill="var(--ink-2)" font-size="11">外購台電電力、外購工業蒸汽／冰水</text>
        <text x="380" y="275" text-anchor="middle" fill="var(--ink)" font-size="10.8" font-weight="700">地點別（電網平均）vs 市場別（扣 T-REC）</text>

        <!-- Right: Downstream (Cat 5 & Cat 6) -->
        <rect x="538" y="82" width="212" height="218" rx="14" fill="var(--surface)" stroke="var(--border)" stroke-width="1.6"/>
        <text x="644" y="104" text-anchor="middle" fill="var(--ink)" font-size="12.5" font-weight="800">圍牆外・下游與其他 ➡</text>

        <rect x="550" y="116" width="188" height="96" rx="10" fill="var(--surface-tint)" stroke="var(--brand-2)"/>
        <text x="644" y="135" text-anchor="middle" fill="var(--brand)" font-size="12" font-weight="800">類別 5｜使用組織產品</text>
        <text x="644" y="155" text-anchor="middle" fill="var(--ink-2)" font-size="11">• 消費者使用產品耗電</text>
        <text x="644" y="172" text-anchor="middle" fill="var(--ink-2)" font-size="11">• 賣出產品壽終廢棄處理</text>
        <text x="644" y="189" text-anchor="middle" fill="var(--ink-2)" font-size="11">• 下游租賃資產與投資</text>
        <text x="644" y="204" text-anchor="middle" fill="var(--ink-3)" font-size="10">（賣出去的商品後續）</text>

        <rect x="550" y="222" width="188" height="66" rx="10" fill="var(--surface-tint)" stroke="var(--border)"/>
        <text x="644" y="242" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="800">類別 6｜其他間接來源</text>
        <text x="644" y="261" text-anchor="middle" fill="var(--ink-2)" font-size="10.8">無法歸入類別 1–5</text>
        <text x="644" y="277" text-anchor="middle" fill="var(--ink-3)" font-size="10.5">之特殊間接排放源</text>
      </svg>`,
      formulaLab: "ghg",
      analogy: {
        title: "💡 零基礎生活比喻：把組織型碳盤查當成「幫公司報年度碳稅帳本」",
        text: "ISO 14064-1 的對象是「一整家公司（或一座工廠）一整年」的總排放量。記帳前一定要先做三件事：(1) 決定哪幾棟大樓／子公司算進來（組織邊界）；(2) 把每筆排碳分科目記帳——自己燒油排的、買台電的、上游運貨的（報告邊界類別 1–6）；(3) 拿電費單、加油單乘上係數加總，再請第三方查證員簽章（查證）！"
      },
      sections: [
        {
          heading: "一、盤查五原則、組織邊界與環境部黃金數字",
          bullets: [
            "<strong>ISO 14064-1 五大基本原則口訣「相・完・一・準・透」</strong>：相關性（Relevance）、完整性（Completeness）、一致性（Consistency）、準確性（Accuracy）、透明度（Transparency）。",
            "<strong>台灣環境部盤查登錄黃金數字（超愛考！）</strong>：應盤查對象每年 <strong>4 月 30 日前</strong>完成前一年度盤查登錄，<strong>10 月 31 日前</strong>完成第三方查驗上傳；排放量算至<strong>小數點後第 3 位（第 4 位四捨五入）</strong>；盤查清冊與單據至少<strong>保存 6 年</strong>。",
            "<strong>組織邊界設定三大方法</strong>：(1) <strong>營運控制權法</strong>（有營運主導權計 100%，無則 0%——台灣環境部採此法）；(2) <strong>財務控制權法</strong>（金管會上市櫃永續揭露採與合併財報一致邊界）；(3) <strong>股權比例法</strong>（依持股百分比認列，如持股 40% 認列 40%）。"
          ]
        },
        {
          heading: "二、三大高頻法條與概念考點：生質 CO2、基準年重算、查證 vs 確證",
          bullets: [
            "<strong>生質燃料 CO2 必考規則</strong>：燃燒生質燃料（木屑、生質柴油）產生的 <strong>CO2 須「單獨列報」</strong>，不計入類別 1 總排放量；但同一燃燒過程產生的 <strong>CH4 與 N2O 仍須計入類別 1</strong>！",
            "<strong>基準年（Base Year）何時要重算？</strong>：僅於① 併購／出售／委外收編（結構邊界變動）、② 計算方法或係數重大變更、③ 發現重大錯誤時重算。<strong>產量自然成長、新建廠房擴大生產或設備汰換「不應」重算基準年！</strong>",
            "<strong>查證（Verification）vs 確證（Validation）</strong>：<strong>查證＝看過去</strong>（查核歷史盤查清冊數據）；<strong>確證＝看未來</strong>（評估未來減量專案計畫書）。合理保證為積極陳述（門檻常為 5%），有限保證為消極陳述（「未發現異常」）。"
          ]
        },
        {
          heading: "三、手把手 4 道必考公式拆解（搭配下方互動計算演練器試算！）",
          bullets: [
            "<strong>核心萬用公式</strong>：<code>溫室氣體排放量 (公噸 CO2e) ＝ 活動數據 × 排放係數 × GWP</code>（算出結果若是 <strong>kg</strong>，切記 <strong>÷ 1,000</strong> 換算成公噸 tCO2e！）",
            "<strong>【範例 1】外購電力＋T-REC 市場別</strong>：全年用電 500,000 度、買 80 張 T-REC（80×1,000＝80,000 度綠電），台電係數 0.495 kg/度 → 灰電 420,000 × 0.495 ÷ 1,000 ＝ <strong>207.900 公噸 CO2e</strong>。",
            "<strong>【範例 2】冷媒逸散 × GWP</strong>：補充 R-410A 冷媒 15 kg（GWP＝2,088）→ 15 × 2,088 ÷ 1,000 ＝ <strong>31.320 公噸 CO2e</strong>（類別 1 逸散）。",
            "<strong>【範例 3】員工複合出差延人公里</strong>：2 人來回搭高鐵（單程 300 km，係數 0.032 kg/人公里）＋ 共乘計程車 20 km（係數 0.21 kg/車公里）→ (2×600×0.032 ＋ 20×0.21) ÷ 1,000 ＝ <strong>0.043 公噸 CO2e</strong>。",
            "<strong>【範例 4】乙炔焊接質量平衡法</strong>：消耗乙炔 C2H2（分子量 26）130 kg，1 莫耳產生 2 莫耳 CO2（分子量 44）→ 130 × (88 ÷ 26) ÷ 1,000 ＝ <strong>0.440 公噸 CO2e</strong>。"
          ]
        }
      ],
      pitfalls: [
        "把「委外清運廢棄物」誤判成類別 5：工廠事業廢棄物委外清運屬購買處理服務，在 ISO 14064-1:2018 歸在<strong>類別 4</strong>；消費者丟棄售出商品才是類別 5！",
        "把「員工開私家車出差報油資」跟「公司自有公務車」搞混：公司自有公務車屬類別 1；員工私家車出差報公帳屬類別 3（商務旅行）。",
        "算冷媒或電力時忘記把 <strong>kg 除以 1,000</strong> 變成公噸，答案差了整整 1,000 倍！"
      ],
      miniQuiz: {
        q: "甲工廠今年擴大接單、增設一條新產線導致年排放量增加 35%，且同時將一批老舊空調汰換為變頻機。依 ISO 14064-1，此情形應如何處理基準年？",
        opts: [
          "必須立即重新計算基準年排放量，否則違反一致性原則",
          "不應重新計算基準年，因有機成長（產能增減）與設備汰換不屬基準年重算觸發條件",
          "只要排放量變動超過 5%，不論任何原因皆須重算基準年",
          "應直接把今年改設為新基準年並刪除過往所有清冊"
        ],
        ans: 1,
        exp: "必考觀念！基準年僅在「併購／出售等組織結構變動、計算方法／係數重大變更、發現重大錯誤」時重算；產能自然成長、新建廠房或老舊設備汰換皆「不重算」基準年！"
      },
      practiceAction: {
        label: "🗂️ 立即實戰類別 1–6 快判引擎",
        action: "start-dynamic-classify",
        count: 20
      }
    },
    {
      id: "hb-5",
      num: "第 5 堂",
      badge: "考科二 · L122 碳足跡與 LCA",
      subjectTag: "ISO 14067:2018・PCR・LCA・互動分配試算",
      readTime: "約 18 分鐘",
      title: "手把手看懂產品碳足跡（CFP）與生命週期評估（LCA）",
      summary: "用五階段生命週期流程圖一次分清「搖籃到大門」vs「搖籃到墳墓」、LCA「目盤衝闡」四步驟與分配三順位階梯，並在下方親手試算物理 vs 經濟分配！",
      diagramTitle: "🔄 流程架構圖｜產品碳足跡五階段（B2B vs B2C）＋ LCA 四步驟 ＋ 分配三順位",
      diagramCaption: "注意圖中紅色標記兩大必考細節：工廠生產切下的「製程廢料」歸在階段 ② 製造階段（不是階段 ⑤！）；分配第一順位永遠是「避免分配」，其次才選物理、最後才選經濟！",
      diagramSvg: `<svg viewBox="0 0 760 314" width="100%" role="img" aria-label="產品碳足跡五階段、LCA 四步驟與分配三順位圖" style="display:block;max-width:100%;height:auto;font-family:'Noto Sans TC','PingFang TC',sans-serif;">
        <!-- Top: 5 Life Cycle Stages -->
        <rect x="10" y="10" width="740" height="148" rx="14" fill="var(--surface)" stroke="var(--border)"/>
        <text x="26" y="33" fill="var(--brand)" font-size="13" font-weight="800">① 產品生命週期五大階段（ISO 14067:2018）</text>

        <!-- B2B bracket -->
        <rect x="22" y="44" width="286" height="18" rx="9" fill="var(--amber-bg)" stroke="var(--amber-border)"/>
        <text x="165" y="57" text-anchor="middle" fill="var(--amber)" font-size="11" font-weight="800">B2B 搖籃到大門（部分 CFP｜限用宣告單位）</text>

        <!-- B2C full bracket -->
        <rect x="316" y="44" width="422" height="18" rx="9" fill="var(--ok-bg)" stroke="var(--ok-border)"/>
        <text x="527" y="57" text-anchor="middle" fill="var(--ok)" font-size="11" font-weight="800">＋ 後三階段 ＝ B2C 搖籃到墳墓（完整 CFP｜功能單位）</text>

        <!-- 5 Stage Boxes -->
        <g text-anchor="middle">
          <rect x="22" y="70" width="134" height="74" rx="10" fill="var(--surface-tint)" stroke="var(--brand)"/>
          <text x="89" y="92" fill="var(--brand)" font-size="12" font-weight="800">1. 原料取得</text>
          <text x="89" y="110" fill="var(--ink-2)" font-size="10.5">開採、種植、初級加工</text>
          <text x="89" y="126" fill="var(--ink-3)" font-size="10">含進廠原物料運輸</text>

          <rect x="168" y="70" width="140" height="74" rx="10" fill="var(--surface-tint)" stroke="var(--brand)" stroke-width="2"/>
          <text x="238" y="92" fill="var(--brand)" font-size="12" font-weight="800">2. 製造生產</text>
          <text x="238" y="110" fill="var(--ink-2)" font-size="10.5">耗電(生命週期係數)</text>
          <text x="238" y="127" fill="var(--err)" font-size="10.5" font-weight="700">含製程廢棄物清運 ★</text>

          <rect x="320" y="70" width="132" height="74" rx="10" fill="var(--surface-tint)" stroke="var(--brand-2)"/>
          <text x="386" y="92" fill="var(--brand-2)" font-size="12" font-weight="800">3. 配送銷售</text>
          <text x="386" y="110" fill="var(--ink-2)" font-size="10.5">倉儲、物流延噸公里</text>
          <text x="386" y="126" fill="var(--ink-3)" font-size="10">超商賣場冷藏陳列</text>

          <rect x="464" y="70" width="132" height="74" rx="10" fill="var(--surface-tint)" stroke="var(--brand-2)"/>
          <text x="530" y="92" fill="var(--brand-2)" font-size="12" font-weight="800">4. 使用階段</text>
          <text x="530" y="110" fill="var(--ink-2)" font-size="10.5">消費者插電使用</text>
          <text x="530" y="126" fill="var(--ink-3)" font-size="10">清洗、維修、耗材</text>

          <rect x="608" y="70" width="130" height="74" rx="10" fill="var(--surface-tint)" stroke="var(--brand-2)"/>
          <text x="673" y="92" fill="var(--brand-2)" font-size="12" font-weight="800">5. 廢棄回收</text>
          <text x="673" y="110" fill="var(--ink-2)" font-size="10.5">消費者丟棄清運</text>
          <text x="673" y="126" fill="var(--ink-3)" font-size="10">焚化、掩埋、再回收</text>
        </g>

        <!-- Bottom Left: LCA 4 Steps -->
        <rect x="10" y="172" width="366" height="132" rx="14" fill="var(--surface-tint)" stroke="var(--border)"/>
        <text x="26" y="196" fill="var(--brand)" font-size="13" font-weight="800">② LCA 四步驟口訣「目・盤・衝・闡」</text>
        <g font-size="11.5" font-weight="700" text-anchor="middle">
          <rect x="24" y="210" width="154" height="36" rx="8" fill="var(--surface)" stroke="var(--brand)"/>
          <text x="101" y="232" fill="var(--ink)">1. 目標與範疇界定</text>
          <rect x="202" y="210" width="158" height="36" rx="8" fill="var(--surface)" stroke="var(--brand-2)"/>
          <text x="281" y="232" fill="var(--ink)">2. 盤查分析 (LCI)</text>
          <rect x="24" y="256" width="154" height="36" rx="8" fill="var(--surface)" stroke="var(--brand-2)"/>
          <text x="101" y="278" fill="var(--ink)">3. 衝擊評估 (LCIA)</text>
          <rect x="202" y="256" width="158" height="36" rx="8" fill="var(--ok-bg)" stroke="var(--ok-border)"/>
          <text x="281" y="278" fill="var(--ok)">4. 闡釋（找排放熱點）</text>
        </g>

        <!-- Bottom Right: Allocation 3-Step Ladder -->
        <rect x="390" y="172" width="360" height="132" rx="14" fill="var(--surface)" stroke="var(--border)"/>
        <text x="406" y="196" fill="var(--brand)" font-size="13" font-weight="800">③ 分配（Allocation）三順位階梯</text>
        <rect x="406" y="208" width="328" height="26" rx="7" fill="var(--brand)"/>
        <text x="418" y="225" fill="#fff" font-size="11.5" font-weight="800">第 1 順位｜避免分配（細分子過程 / 系統擴張）</text>
        <rect x="406" y="240" width="328" height="26" rx="7" fill="var(--brand-2)"/>
        <text x="418" y="257" fill="#fff" font-size="11.5" font-weight="800">第 2 順位｜物理關係（重量 kg、體積、工時）</text>
        <rect x="406" y="272" width="328" height="26" rx="7" fill="var(--amber)"/>
        <text x="418" y="289" fill="#fff" font-size="11.5" font-weight="800">第 3 順位｜其他／經濟價值（營收、售價占比）</text>
      </svg>`,
      formulaLab: "cfp",
      analogy: {
        title: "💡 零基礎生活比喻：產品碳足跡就像「單一商品從出生到火化的碳履歷」",
        text: "如果組織盤查（ISO 14064-1）是算「整家飲料公司今年排了多少碳」，那產品碳足跡（ISO 14067）就是單獨盯著「這一瓶 600ml 綠茶」，從種茶葉、做寶特瓶（原料）、工廠煮茶裝瓶（製造）、大貨車送到超商冰著（配送銷售）、消費者喝完（使用），到空瓶回收或焚化（廢棄），全部五個階段加起來總共排了多少克 CO2e！"
      },
      sections: [
        {
          heading: "一、兩大系統邊界與「功能單位 vs 宣告單位」秒分法",
          table: {
            headers: ["比較項目", "B2B 搖籃到大門（Cradle-to-Gate）", "B2C 搖籃到墳墓（Cradle-to-Grave）"],
            rows: [
              ["涵蓋生命週期階段", "僅涵蓋前 2 階段：① 原料取得 → ② 製造生產（送到工廠大門為止）", "涵蓋完整 5 階段：① 原料取得 → ② 製造 → ③ 配送銷售 → ④ 使用 → ⑤ 生命終結（廢棄回收）"],
              ["標準名稱", "部分產品碳足跡（Partial CFP）", "完整產品碳足跡（CFP）"],
              ["適用單位規定", "僅能使用「宣告單位（Declared Unit）」，例：1 公斤鋼捲、1 片晶圓（因尚未知道最終用途）。", "使用「功能單位（Functional Unit）」，強調量化功能表現，例：提供 1 瓶 600ml 飲用茶並冷藏保存。"]
            ]
          }
        },
        {
          heading: "二、ISO 14067 考科二「五大絕對禁令與必考細節」",
          bullets: [
            "<strong>禁令 1｜嚴禁碳抵換（No Offsetting）</strong>：計算產品碳足跡數值時，<strong>絕對不可以</strong>購買碳權來把產品碳足跡扣低。",
            "<strong>禁令 2｜不可直接套用組織盤查電力係數</strong>：組織盤查用的是台電公告「發電端」係數；產品碳足跡必須採用含開採與海運燃料上游階段的<strong>生命週期電力係數</strong>。",
            "<strong>細節 3｜製程廢棄物歸屬階段陷阱</strong>：工廠生產線切下的下腳料、邊角廢料清運處理歸屬在「<strong>製造階段</strong>」，不是最後的廢棄回收階段！",
            "<strong>細節 4｜四大常排除項目</strong>：研發活動、工廠行政大樓辦公、員工上下班通勤、廠房與機台等資本財，除 PCR 另有規定外原則上排除。",
            "<strong>細節 5｜PCR 與切斷規則</strong>：PCR（產品類別規則）確保同類產品公平比較，台灣環境部訂定或修訂 PCR 須<strong>公開預告至少 14 日</strong>；切斷規則常以單項 ＜ 1% 作為忽略門檻。"
          ]
        },
        {
          heading: "三、分配（Allocation）實算對照（可直接用下方互動演練器調整數字！）",
          bullets: [
            "<strong>【範例】物理分配 vs 經濟分配</strong>：某共用製程總碳排 <strong>1,000 kg CO2e</strong>，同時產出甲產品（重量 400 kg、總售價 80 萬元）與乙產品（重量 600 kg、總售價 20 萬元）。<br/>→ <strong>物理重量分配</strong>：甲產品分攤 1,000 × [400 ÷ (400＋600)] ＝ <strong>400 kg CO2e</strong>（每公斤 1.0 kg CO2e）。<br/>→ <strong>經濟價值分配</strong>：甲產品分攤 1,000 × [80 ÷ (80＋20)] ＝ <strong>800 kg CO2e</strong>（每公斤 2.0 kg CO2e）。<br/>→ 檢核鐵律：甲與乙分攤加總必等於分配前的 1,000 kg CO2e！"
          ]
        }
      ],
      pitfalls: [
        "看到題目問「最優先的分配方法」就急著選「物理分配」：錯！ISO 14067 第一順位永遠是「<strong>儘可能避免分配</strong>（細分子過程或系統擴張）」，其次才是物理關係，最後才是經濟價值！",
        "把「部分碳足跡（B2B 搖籃到大門）」配成「功能單位」：條文明定部分 CFP 僅能使用「<strong>宣告單位</strong>」。",
        "忘記「延噸公里（tkm）」重量單位要換成公噸：500 公斤貨物運 80 公里 ＝ 0.5 公噸 × 80 公里 ＝ <strong>40 tkm</strong>！"
      ],
      miniQuiz: {
        q: "當單一共用製程同時產出兩種產品，依 ISO 14067:2018 規範進行數據「分配（Allocation）」時，最優先應採取哪一項做法？",
        opts: [
          "直接依兩種產品的市場售價（經濟價值）比例分配",
          "直接依兩種產品的重量（物理關係）比例分配",
          "儘可能避免分配，將單元過程細分為獨立子過程或採系統擴張",
          "購買自願性碳權抵換其中一項副產品的排放量"
        ],
        ans: 2,
        exp: "分配三順位黃金口訣「避 → 物 → 經」：第 1 順位永遠是「避免分配（細分子過程或系統擴張）」，無法避免才用物理關係，最後才用經濟價值，且 ISO 14067 嚴禁碳抵換！"
      },
      practiceAction: {
        label: "🏆 挑戰雙科 100 題全真聯考",
        action: "start-dual-mock"
      }
    }
  ]
};
