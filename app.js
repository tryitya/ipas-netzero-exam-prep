(function () {
  "use strict";

  const SERVICES = window.__IPAS_SERVICES__ || null;
  const STORAGE_KEY = (SERVICES && SERVICES.progress && SERVICES.progress.storageKey) || "ipas_netzero_prep_v1";
  const CH_NAMES = ["極端氣候與 COP", "倡議・CBAM・碳中和", "ISO 14064-1 碳盤查", "ISO 14067 碳足跡/LCA"];
  const CH_CODES = ["L111", "L112", "L121", "L122"];
  const CH_SUBJECTS = ["L11", "L11", "L12", "L12"];
  const CH_IDS = ["ch1", "ch2", "ch3", "ch4"];
  const LETTERS = ["A", "B", "C", "D"];

  function isCalcQuestion(q) {
    if (!q) return false;
    if (q.isGenerated && q.genType !== "CAT" && q.genType !== "LCA") return true;
    const txt = (q.q || "") + " " + (q.exp || "");
    return /(?:計算|公斤|公噸|kgCO2e|tCO2e|GWP|延人公里|延噸公里|分子量|四捨五入|歐元|分攤|度（kWh）)/i.test(txt) && /\d/.test(q.q || "");
  }

  // Hydrate compact dataset via QuestionService
  function hydrateData() {
    const raw = SERVICES ? SERVICES.questions.getRawPayload() : window.__IPAS_DATA__;
    if (!raw) throw new Error("題庫資料未載入");
    const sessions = raw.s;
    const exps = raw.e;
    const questions = raw.q.map((row) => {
      const s = sessions[row[1]];
      return {
        id: row[0],
        session: s.id,
        sessionTitle: s.title || s.id,
        sessionType: s.type || "sim",
        subject: s.subject || CH_SUBJECTS[row[3]] || "L11",
        syllabus: row[11] || CH_CODES[row[3]] || "",
        year: s.year,
        round: s.round,
        org: s.org,
        date: s.date,
        num: row[2],
        chIdx: row[3],
        chapter: CH_IDS[row[3]],
        chapterName: CH_NAMES[row[3]],
        q: row[4],
        opts: row[5],
        ans: row[6].split(""),
        note: row[7] || "",
        exp: exps[row[8]] || "",
        freq: row[9] || 1,
        alsoIn: row[10] ? row[10].split(",") : []
      };
    });
    const normStr = (s) => {
      const raw = String(s || "");
      const nfkc = typeof raw.normalize === "function" ? raw.normalize("NFKC") : raw;
      return nfkc
        .replace(/℃/g, "°c")
        .replace(/[\s.,;:!?()（）「」『』《》〈〉""''、。，：；！？\-–—·•/／]+/g, "")
        .toLowerCase();
    };
    const dedupeMap = new Map();
    questions.forEach((q) => {
      const optSig = q.opts.map(normStr).sort().join("|");
      q.dedupeKey = normStr(q.q) + "||" + optSig;
      if (!dedupeMap.has(q.dedupeKey)) dedupeMap.set(q.dedupeKey, []);
      dedupeMap.get(q.dedupeKey).push(q);
    });
    dedupeMap.forEach((grp) => {
      grp.sort((a, b) => b.year - a.year || b.round - a.round || a.num - b.num);
      const uniqSessions = [];
      const seenS = new Set();
      grp.forEach((item) => {
        const lbl = `${item.year}-${item.round}`;
        if (!seenS.has(lbl)) {
          seenS.add(lbl);
          uniqSessions.push(lbl);
        }
      });
      grp.forEach((item) => {
        item.dupSessions = uniqSessions;
        item.dupCount = grp.length;
        if (grp.length > item.freq) item.freq = grp.length;
      });
    });
    return { sessions, questions, byId: new Map(questions.map((q) => [q.id, q])), dedupeMap };
  }

  const DB = hydrateData();
  const STUDY = SERVICES ? SERVICES.questions.getStudyGuide() : window.__IPAS_STUDY__;
  const HANDBOOK = window.__IPAS_HANDBOOK__ || null;
  const GEN = (SERVICES && SERVICES.questions && SERVICES.questions.getGenerator && SERVICES.questions.getGenerator()) || window.__IPAS_GENERATOR__ || null;

  function registerDynamicQuestions(items) {
    (items || []).forEach((q) => {
      if (q && q.id && !DB.byId.has(q.id)) {
        DB.byId.set(q.id, q);
      }
    });
  }

  // Keep only the newest exam version among strictly identical questions (same stem + same 4 options)
  function dedupeQuestions(list) {
    const bestByKey = new Map();
    list.forEach((q) => {
      const prev = bestByKey.get(q.dedupeKey);
      if (!prev || q.year > prev.year || (q.year === prev.year && q.round > prev.round)) {
        bestByKey.set(q.dedupeKey, q);
      }
    });
    const emitted = new Set();
    const out = [];
    list.forEach((q) => {
      if (emitted.has(q.dedupeKey)) return;
      emitted.add(q.dedupeKey);
      out.push(bestByKey.get(q.dedupeKey));
    });
    return out;
  }

  function buildHighFreqList() {
    const raw = DB.questions.filter((q) => isCalcQuestion(q));
    return dedupeQuestions(raw);
  }
  const HIGH_FREQ_QS = buildHighFreqList();
  const UNIQUE_ALL_QS = dedupeQuestions(DB.questions);

  function toIsoDate(dt) {
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }

  function getDefaultExamDateIso() {
    const dt = new Date();
    dt.setHours(0, 0, 0, 0);
    dt.setDate(dt.getDate() + 14);
    return toIsoDate(dt);
  }

  // Persistent State via ProgressService (100% backward compatible with v1 storage)
  function loadProgress() {
    if (SERVICES && SERVICES.progress) return SERVICES.progress.load();
    const todayIso = toIsoDate(new Date());
    const defaultIso = getDefaultExamDateIso();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        answered: saved.answered || {},
        mistakes: saved.mistakes || {},
        stars: saved.stars || {},
        bestMock: saved.bestMock || {},
        mockRecords: saved.mockRecords || [],
        studiedSec: saved.studiedSec || {},
        fcDone: saved.fcDone || {},
        daysDone: saved.daysDone || {},
        quizResume: saved.quizResume || {},
        quizPicks: saved.quizPicks || {},
        lastActiveQuiz: (saved.lastActiveQuiz && typeof saved.lastActiveQuiz === "object") ? saved.lastActiveQuiz : null,
        skipMastered: Boolean(saved.skipMastered),
        targetExam: saved.targetExam || "custom",
        customDate: saved.customDate || defaultIso,
        planStartDate: saved.planStartDate || todayIso,
        planStartLocked: Boolean(saved.planStartLocked),
        planStartAutoFixed: Boolean(saved.planStartAutoFixed),
        theme: saved.theme || "light",
        plazaPasses: Array.isArray(saved.plazaPasses) ? saved.plazaPasses : []
      };
    } catch (_e) {
      return {
        answered: {}, mistakes: {}, stars: {}, bestMock: {}, mockRecords: [],
        studiedSec: {}, fcDone: {}, daysDone: {}, quizResume: {}, quizPicks: {}, lastActiveQuiz: null, skipMastered: false,
        targetExam: "custom", customDate: defaultIso, planStartDate: todayIso,
        planStartLocked: false, planStartAutoFixed: false, theme: "light",
        plazaPasses: []
      };
    }
  }

  let prog = loadProgress();
  if (!prog.planStartDate) {
    prog.planStartDate = toIsoDate(new Date());
  }
  function saveProgress() {
    if (SERVICES && SERVICES.progress) SERVICES.progress.save(prog);
    else { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(prog)); } catch (_e) {} }
    updateBadges();
  }

  // Twin-aware helpers: answering or clearing a question also recognizes its exact duplicate across other exams
  function getEffectiveAnswered(q) {
    if (prog.answered[q.id]) return prog.answered[q.id];
    const twins = DB.dedupeMap.get(q.dedupeKey) || [];
    let latest = null;
    for (const tw of twins) {
      const rec = prog.answered[tw.id];
      if (rec && (!latest || (rec.ts || 0) > (latest.ts || 0))) latest = rec;
    }
    return latest;
  }

  function isEffectiveMistake(q) {
    if (prog.mistakes[q.id]) return true;
    const twins = DB.dedupeMap.get(q.dedupeKey) || [];
    return twins.some((tw) => prog.mistakes[tw.id]);
  }

  function clearEffectiveMistake(qid) {
    const q = DB.byId.get(qid);
    delete prog.mistakes[qid];
    if (q) {
      const twins = DB.dedupeMap.get(q.dedupeKey) || [];
      twins.forEach((tw) => { delete prog.mistakes[tw.id]; });
    }
  }

  function getUniqueMistakeCount() {
    const seen = new Set();
    Object.keys(prog.mistakes).forEach((id) => {
      const q = DB.byId.get(id);
      seen.add(q ? q.dedupeKey : id);
    });
    return seen.size;
  }

  function getUniqueStarCount() {
    const seen = new Set();
    Object.keys(prog.stars).forEach((id) => {
      if (!prog.stars[id]) return;
      const q = DB.byId.get(id);
      if (q) seen.add(q.dedupeKey);
    });
    return seen.size;
  }

  // Runtime UI State
  const state = {
    view: "path",        // 'path' | 'study' | 'practice' | 'bank' | 'plaza'
    planView: "calendar", // 'calendar' | 'list'
    calYear: null,
    calMonth: null,       // 0-indexed (0..11)
    calSelectedDate: null, // 'YYYY-MM-DD'
    justDoneDate: null,    // triggers pop animation on newly completed cell
    studyTab: "tables",  // 'handbook' | 'tables' | 'sprint' | 'flashcards' | 'ch1'..'ch4'
    hbQuizPicks: {},
    flabTabs: { ghg: "elec", cfp: "alloc" },
    calc: { open: false, expr: "", display: "0", justEvaluated: false, mem: 0, history: [] },
    yearFilter: "all",
    fcMode: "cards",     // 'cards' | 'blitz'
    fcIndex: 0,
    fcFlipped: false,
    fcOrder: STUDY.preExam.flashcards.map((_, i) => i),
    blitz: null,
    bankQuery: "",
    bankFilter: "all",
    bankYear: "all",
    bankCh: "all",
    bankPage: 1,
    bankDedupe: true,
    bankSpeedRead: false,
    bankActivated: true,
    bankEmptySearchHint: false,
    quiz: null,
    resumeDockTucked: false,
    // B-1.0 Interactive Pass Plaza state
    plazaItems: [],
    plazaModeInfo: { mode: "local", label: "本機預覽模式" },
    plazaRemoteError: "",
    plazaLoading: false,
    plazaSelectedId: null,
    plazaSort: "newest", // 'newest' | 'score' | 'answered'
    plazaShowDemo: !(SERVICES && SERVICES.config && SERVICES.config.features && SERVICES.config.features.showDemoPassers === false),
    plazaStageIds: null,
    plazaActors: [],
    plazaRafId: null,
    plazaDraft: {
      nickname: "",
      score: "",
      examTag: "115 第 3 次初級",
      note: "",
      showMistakes: false,
      avatar: { skin: 1, hair: 0, shirt: 0, acc: 2, mood: 0 },
      submitting: false,
      error: ""
    },
    // B-1.5.13 / B-1.5.14 RAG AI Tutor & BYOK state (in-memory; BYOK key in sessionStorage only)
    tutorByQid: {},
    studyTutorByTab: {},
    tutorByokOpen: false,
    tutorByokHelpOpen: false,
    tutorByokMsg: "",
    aiGenOpen: false,
    aiGenLoading: false,
    aiGenError: "",
    aiGenTopic: "L112",
    aiGenCount: 5,
    aiGenDifficulty: "scenario"
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function highlightText(text, query) {
    const safe = esc(text);
    const q = (query || "").trim();
    if (!q) return safe;
    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(escapedQ, "gi"), (m) => `<mark>${m}</mark>`);
  }

  function decorateExpInline(text, query) {
    let html = highlightText(text, query);
    html = html.replace(/\(([ABCD])\)/g, '<span class="exp-opt-badge">($1)</span>');
    html = html.replace(/\(([ABCD])\s+(正確|錯誤|錯|對)\)/g, '<span class="exp-opt-badge">($1 $2)</span>');
    return html;
  }

  function splitByPeriod(str) {
    const out = [];
    const s = String(str || "");
    let start = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === "。") {
        const part = s.slice(start, i + 1).trim();
        if (part) out.push(part);
        start = i + 1;
      }
    }
    const tail = s.slice(start).trim();
    if (tail) out.push(tail);
    return out;
  }

  function splitTrailingConclusion(str) {
    // 1. Space-separated trailing summary after a bullet item (e.g. "（依辦法揭露） 兩個管道皆為...正解為(A)。")
    const spMatch = str.match(/^([\s\S]+?[）)✓。])\s+([\s\S]+)$/);
    if (spMatch && spMatch[1].trim().length >= 6 && spMatch[2].trim().length >= 6) {
      return [spMatch[1].trim(), spMatch[2].trim()];
    }
    // 2. Keyword-started conclusion inside the last bullet (zero lookbehind for Safari <= 16.3 compatibility)
    const m = str.match(/^([\s\S]+?[。）」）✓])\s*((?:選項\s*\([ABCD]\)|正解為|故選|故答案|本題|結論|因此[，,]?|只有[甲乙丙丁]).*)$/)
      || str.match(/^([\s\S]+?)\s+((?:選項\s*\([ABCD]\)|正解為|故選|故答案|本題|結論|因此[，,]?|只有[甲乙丙丁]).*)$/);
    if (m && m[1].trim().length >= 8 && m[2].trim().length >= 6) {
      return [m[1].trim(), m[2].trim()];
    }
    return [str.trim(), ""];
  }

  function renderSentencesHtml(str, query, asConclusion = false) {
    const sents = splitByPeriod(str);
    if (asConclusion) {
      return `<div class="exp-conclusion">${sents.map((s) => `<p class="exp-para">${decorateExpInline(s, query)}</p>`).join("")}</div>`;
    }
    return sents.map((s) => `<p class="exp-para">${decorateExpInline(s, query)}</p>`).join("");
  }

  function formatExpHtml(rawText, query = "") {
    const text = String(rawText || "").trim();
    if (!text) return "";

    // 1. Explanations with '•' bullets
    if (text.includes("•")) {
      const parts = text.split(/\s*•\s*/).map((s) => s.trim()).filter(Boolean);
      const hasLead = !text.startsWith("•");
      const lead = hasLead ? parts.shift() : "";
      let conclusion = "";
      if (parts.length) {
        const [lastClean, tail] = splitTrailingConclusion(parts[parts.length - 1]);
        parts[parts.length - 1] = lastClean;
        conclusion = tail;
      }
      let out = "";
      if (lead) out += `<div class="exp-lead">${decorateExpInline(lead, query)}</div>`;
      if (parts.length) {
        out += `<ul class="exp-list">${parts.map((it) => `<li>${decorateExpInline(it, query)}</li>`).join("")}</ul>`;
      }
      if (conclusion) out += renderSentencesHtml(conclusion, query, true);
      return out;
    }

    // 2. Explanations with inline numbered list '1. ... 2. ...'
    if (/(?:^|\s|：)1\.\s*\S/.test(text) && /\s2\.\s*\S/.test(text)) {
      const idx1 = text.search(/(?:^|\s|：)1\.\s*\S/);
      const lead = text.slice(0, idx1).replace(/[：:\s]+$/, "").trim();
      const rest = text.slice(idx1).replace(/^[：:\s]+/, "");
      const items = rest.split(/\s+(?=\d+\.\s)/).map((s) => s.replace(/^\d+\.\s*/, "").trim()).filter(Boolean);
      let conclusion = "";
      if (items.length >= 2) {
        const [lastClean, tail] = splitTrailingConclusion(items[items.length - 1]);
        items[items.length - 1] = lastClean;
        conclusion = tail;
        let out = "";
        if (lead) out += `<div class="exp-lead">${decorateExpInline(lead + "：", query)}</div>`;
        out += `<ol class="exp-olist">${items.map((it) => `<li>${decorateExpInline(it, query)}</li>`).join("")}</ol>`;
        if (conclusion) out += renderSentencesHtml(conclusion, query, true);
        return out;
      }
    }

    // 3. Explanations with multiple inline option breakdowns: (A)...；(B)...；(C)...
    const optStarts = text.match(/(?:^|[；。：\s])\([ABCD]\)(?=[錯對正為是：:\s「]|[^\s，、]{1,12}[→：:✓錯])/g) || [];
    if (optStarts.length >= 2) {
      const firstPos = text.search(/(?:^|[；。：\s])\([ABCD]\)(?=[錯對正為是：:\s「]|[^\s，、]{1,12}[→：:✓錯])/);
      let lead = "";
      let body = text;
      if (firstPos > 0) {
        lead = text.slice(0, firstPos + 1).replace(/[；。\s]+$/, "").trim();
        body = text.slice(firstPos + 1).trim();
      }
      const chunks = body.split(/[；。]\s*(?=\([ABCD]\))/).map((s) => s.trim()).filter(Boolean);
      if (chunks.length >= 2) {
        let conclusion = "";
        const [lastClean, tail] = splitTrailingConclusion(chunks[chunks.length - 1]);
        chunks[chunks.length - 1] = lastClean;
        conclusion = tail;
        let out = "";
        if (lead) out += `<div class="exp-lead">${decorateExpInline(lead, query)}</div>`;
        out += `<ul class="exp-list">${chunks.map((c) => `<li>${decorateExpInline(c.replace(/[；;]+$/, ""), query)}</li>`).join("")}</ul>`;
        if (conclusion) out += renderSentencesHtml(conclusion, query, true);
        return out;
      }
    }

    // 4. Clean sentence-by-sentence segmentation on '。' for effortless scanning
    const sentences = splitByPeriod(text);
    if (sentences.length >= 2) {
      const last = sentences[sentences.length - 1];
      const isConc = /^(?:故|因此|正解|本題|選項|綜合|所以|「)/.test(last) || /(?:選\([ABCD]\)|正解為\([ABCD]\)|答案為\([ABCD]\))/.test(last);
      if (isConc) {
        const bodySents = sentences.slice(0, -1);
        return bodySents.map((s) => `<p class="exp-para">${decorateExpInline(s, query)}</p>`).join("") +
          `<div class="exp-conclusion">${decorateExpInline(last, query)}</div>`;
      }
      return sentences.map((s) => `<p class="exp-para">${decorateExpInline(s, query)}</p>`).join("");
    }

    return `<p class="exp-para">${decorateExpInline(text, query)}</p>`;
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function isAnswerCorrect(q, letter) {
    return q.ans.includes(letter);
  }

  function formatAnsLabel(q) {
    if (q.ans.length === 4) return "A / B / C / D（官方送分）";
    if (q.ans.length > 1) return q.ans.map((a) => `(${a})`).join(" 或 ") + " 均給分";
    return `(${q.ans[0]})`;
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getTargetExamInfo() {
    const now = new Date();
    const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (prog.targetExam === "custom" && prog.customDate) {
      const [y, m, d] = prog.customDate.split("-").map(Number);
      const rocY = y - 1911;
      const targetMid = new Date(y, m - 1, d);
      const diffDays = Math.round((targetMid - todayMid) / 86400000);
      return {
        item: {
          id: "custom",
          label: `116 第 1 次初級／自訂考日（${rocY}/${String(m).padStart(2, "0")}/${String(d).padStart(2, "0")}）`,
          dateLabel: `${rocY}/${String(m).padStart(2, "0")}/${String(d).padStart(2, "0")}`,
          isoDate: prog.customDate,
          book: "115 年版"
        },
        diffDays
      };
    }
    const allSched = [...STUDY.examPlan.schedule115, ...STUDY.examPlan.schedule116];
    const item = allSched.find((x) => x.id === prog.targetExam) || allSched[5];
    const [y, m, d] = item.isoDate.split("-").map(Number);
    const targetMid = new Date(y, m - 1, d);
    const diffDays = Math.round((targetMid - todayMid) / 86400000);
    return {
      item: {
        ...item,
        label: `${item.id.slice(0, 3)} 年${item.round}筆試（${item.org} · ${item.dateLabel}）`
      },
      diffDays
    };
  }

  function computeReadiness() {
    const days = STUDY.examPlan.plan14Days;
    const doneDays = days.filter((d) => prog.daysDone[d.day]).length;
    const doneUnique = UNIQUE_ALL_QS.filter((q) => !!getEffectiveAnswered(q));
    const okCount = doneUnique.filter((q) => getEffectiveAnswered(q).ok).length;
    const acc = doneUnique.length ? Math.round((okCount / doneUnique.length) * 100) : 0;
    const mistakeCount = getUniqueMistakeCount();
    const hfOk = HIGH_FREQ_QS.filter((q) => {
      const r = getEffectiveAnswered(q);
      return r && r.ok;
    }).length;
    const passedMocks = (prog.mockRecords || []).filter((r) => r.score >= 70).length;
    const totalSec = STUDY.chapters.reduce((a, c) => a + c.sections.length, 0);
    const doneSec = Object.keys(prog.studiedSec).length;

    const rDays = doneDays / days.length;
    const rHf = HIGH_FREQ_QS.length ? Math.min(1, hfOk / HIGH_FREQ_QS.length) : 0;
    const rSec = totalSec ? Math.min(1, doneSec / totalSec) : 0;
    const rMock = Math.min(1, passedMocks / 2);
    const score = Math.round(rDays * 35 + rHf * 25 + rSec * 15 + rMock * 25);

    const currentDayObj = days.find((d) => !prog.daysDone[d.day]) || days[days.length - 1];
    return { score, doneDays, totalDays: days.length, ansCount: doneUnique.length, acc, mistakeCount, passedMocks, currentDayObj };
  }

  function applyTheme(t) {
    prog.theme = t;
    document.documentElement.setAttribute("data-theme", t);
    const btn = $("#themeToggle");
    if (btn) {
      btn.innerHTML = t === "dark"
        ? '<span class="icon-btn-ico">☀️</span><span class="icon-btn-lbl"> 淺色模式</span>'
        : '<span class="icon-btn-ico">🌙</span><span class="icon-btn-lbl"> 深色模式</span>';
    }
    saveProgress();
  }

  function updateBadges() {
    const mCount = getUniqueMistakeCount();
    const badge = $("#mistakeNavBadge");
    if (badge) {
      badge.textContent = mCount;
      badge.style.display = mCount > 0 ? "inline-block" : "none";
    }
  }

  // ==================== GOOGLE ANALYTICS 4 (GA4) TRACKING ====================
  const VIEW_TITLES = {
    path: "今日學習路徑",
    study: "學習重點與必背表",
    practice: "考古題與模擬考",
    bank: "搜題與錯題本",
    plaza: "合格者大廳"
  };
  let lastTrackedHash = "";
  function trackEvent(eventName, params = {}) {
    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", eventName, params);
      }
    } catch (_e) {}
  }
  function trackPageView(force = false) {
    const h = buildCurrentHash();
    if (!force && h === lastTrackedHash) return;
    lastTrackedHash = h;
    const baseTitle = VIEW_TITLES[state.view] || state.view;
    const detail = state.view === "study"
      ? ` - ${state.studyTab}`
      : (state.view === "practice" && state.quiz ? ` - ${state.quiz.title}` : "");
    trackEvent("page_view", {
      page_title: `iPAS 淨零碳規劃管理師｜${baseTitle}${detail}`,
      page_path: `/${h}`,
      page_location: window.location.href
    });
  }

  let isHandlingPopState = false;
  function buildCurrentHash() {
    if (state.view === "study") return `#study/${state.studyTab}`;
    if (state.view === "practice" && state.quiz) return "#practice/quiz";
    return `#${state.view}`;
  }

  function syncHistory(replace = false) {
    if (isHandlingPopState) return;
    const h = buildCurrentHash();
    try {
      if (replace) {
        history.replaceState({ hash: h }, "", h);
      } else if (window.location.hash !== h) {
        history.pushState({ hash: h }, "", h);
      }
    } catch (_e) {}
    trackPageView();
  }

  function switchView(v, opts = {}) {
    if (v !== "plaza") stopPlazaLoop();
    if (state.view === "practice" && v !== "practice" && state.quiz) {
      saveLastActiveQuiz();
      if (state.quiz.mode === "mock" && !state.quiz.submitted) {
        clearQuizTimer();
      }
    }
    state.view = v;
    $$(".view-panel").forEach((el) => el.classList.toggle("active", el.id === `view-${v}`));
    $$(".nav-btn").forEach((btn) => btn.classList.toggle("active", btn.dataset.view === v));
    if (v === "practice" && state.quiz && state.quiz.mode === "mock" && !state.quiz.submitted && !state.quiz.timerId) {
      startMockCountdown();
    }
    if (v === "path") renderPath();
    if (v === "study") renderStudy();
    if (v === "practice") renderPractice();
    if (v === "bank") renderBank();
    if (v === "plaza") renderPlaza();
    if (!opts.skipHistory) syncHistory(!!opts.replace);
    else trackPageView();
    if (!opts.keepScroll) window.scrollTo(0, 0);
    syncUpdateBannerVisibility();
    renderResumeQuizDock();
  }

  function startSessionById(sid, mode) {
    const s = DB.sessions.find((x) => x.id === sid);
    if (!s) return false;
    const m = mode === "mock" ? "mock" : "practice";
    const items = DB.questions.filter((q) => q.session === sid);
    if (!items.length) return false;
    const mockMin = items.length >= 45 ? 75 : Math.max(25, Math.round(items.length * 1.5));
    startQuiz({
      title: `${s.title || sid}`,
      mode: m,
      items,
      sessionId: sid,
      quizKey: m === "practice" ? `session:${sid}` : null,
      skipDedupe: true,
      timeLimitMin: mockMin
    });
    return true;
  }

  function applyRouteFromHash(rawHash) {
    const clean = String(rawHash || "#path").replace(/^#/, "");
    const [seg1, seg2, seg3] = clean.split("/");
    const gm = $("#guideModal");
    if (gm && gm.classList.contains("open")) {
      gm.classList.remove("open");
    }
    const pm = $("#plazaModal");
    if (pm && pm.classList.contains("open")) {
      pm.classList.remove("open");
    }
    isHandlingPopState = true;
    try {
      if (seg1.indexOf("tbl-") === 0) {
        clearBlitzTimer();
        state.studyTab = "tables";
        switchView("study", { skipHistory: true, keepScroll: true });
        requestAnimationFrame(() => scrollToCard(`#${seg1}`));
      } else if (seg1 === "study") {
        const validTabs = ["handbook", "tables", "sprint", "flashcards", "ch1", "ch2", "ch3", "ch4"];
        if (seg2 && validTabs.includes(seg2)) state.studyTab = seg2;
        if (state.studyTab !== "flashcards") clearBlitzTimer();
        switchView("study", { skipHistory: true });
      } else if (seg1 === "practice") {
        clearBlitzTimer();
        if (seg2 === "quiz" && state.quiz) {
          switchView("practice", { skipHistory: true });
        } else if (seg2 && /^\d{3}-\d{2}$/.test(seg2) && DB.sessions.some((s) => s.id === seg2)) {
          startSessionById(seg2, seg3 === "mock" ? "mock" : "practice");
        } else {
          if (state.quiz) {
            saveLastActiveQuiz();
            clearQuizTimer();
            state.quiz = null;
          }
          switchView("practice", { skipHistory: true });
        }
      } else if (seg1 === "bank") {
        clearBlitzTimer();
        if (state.quiz) { saveLastActiveQuiz(); clearQuizTimer(); state.quiz = null; }
        switchView("bank", { skipHistory: true });
      } else if (seg1 === "plaza") {
        clearBlitzTimer();
        if (state.quiz) { saveLastActiveQuiz(); clearQuizTimer(); state.quiz = null; }
        switchView("plaza", { skipHistory: true });
      } else {
        clearBlitzTimer();
        if (state.quiz) { saveLastActiveQuiz(); clearQuizTimer(); state.quiz = null; }
        switchView("path", { skipHistory: true });
      }
    } finally {
      isHandlingPopState = false;
    }
  }

  window.addEventListener("popstate", () => {
    applyRouteFromHash(window.location.hash || "#path");
  });

  function launchFireworks(missionDay, allDone) {
    // Celebratory floating toast banner
    let toast = document.querySelector(".celebrate-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "celebrate-toast";
      document.body.appendChild(toast);
    }
    toast.textContent = allDone
      ? "🏆 恭喜！全部 14 關大滿貫完成！準備高分上榜 🎉"
      : `🎆 第 ${missionDay} 關完成打卡！月曆格子點亮啦 ✅`;
    toast.classList.remove("show");
    void toast.offsetWidth;
    toast.classList.add("show");
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, allDone ? 3600 : 2400);

    // Respect prefers-reduced-motion
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = document.createElement("canvas");
    canvas.className = "fireworks-canvas";
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    if (!ctx) { canvas.remove(); return; }
    ctx.scale(dpr, dpr);

    const palette = ["#10b981", "#f59e0b", "#ef4444", "#3b82f6", "#ec4899", "#fbbf24", "#34d399"];
    const particles = [];

    const spawnBurst = (cx, cy, count) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 2.4 + Math.random() * 5.2;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          alpha: 1,
          decay: 0.013 + Math.random() * 0.011,
          radius: 2.2 + Math.random() * 2.6,
          color: palette[Math.floor(Math.random() * palette.length)],
          isSpark: Math.random() > 0.45
        });
      }
    };

    const burstPlan = allDone
      ? [
          { delay: 0, x: W * 0.5, y: H * 0.3, n: 46 },
          { delay: 180, x: W * 0.25, y: H * 0.36, n: 36 },
          { delay: 340, x: W * 0.75, y: H * 0.32, n: 36 },
          { delay: 560, x: W * 0.42, y: H * 0.24, n: 42 },
          { delay: 780, x: W * 0.62, y: H * 0.42, n: 38 },
          { delay: 1020, x: W * 0.5, y: H * 0.28, n: 54 }
        ]
      : [
          { delay: 0, x: W * 0.5, y: H * 0.32, n: 40 },
          { delay: 220, x: W * 0.28, y: H * 0.4, n: 30 },
          { delay: 420, x: W * 0.72, y: H * 0.36, n: 32 }
        ];

    burstPlan.forEach((b) => {
      setTimeout(() => spawnBurst(b.x, b.y, b.n), b.delay);
    });

    const startTime = Date.now();
    const maxDuration = allDone ? 3000 : 2100;

    const frame = () => {
      ctx.clearRect(0, 0, W, H);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.095;
        p.alpha -= p.decay;
        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        if (p.isSpark) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.vx * 0.5);
          ctx.fillRect(-p.radius, -p.radius * 0.55, p.radius * 2, p.radius * 1.1);
        }
        ctx.restore();
      }
      if (particles.length > 0 || Date.now() - startTime < maxDuration) {
        requestAnimationFrame(frame);
      } else {
        canvas.remove();
      }
    };
    requestAnimationFrame(frame);
  }

  function computeDynamicPlan(diffDays, targetIsoDate) {
    const missions = STUDY.examPlan.plan14Days;
    const rem = missions.filter((m) => !prog.daysDone[m.day]);
    const todayMid = new Date();
    todayMid.setHours(0, 0, 0, 0);
    const todayIso = toIsoDate(todayMid);
    const wd = ["日", "一", "二", "三", "四", "五", "六"];
    const fmtDateObj = (dt) => `${dt.getMonth() + 1}/${String(dt.getDate()).padStart(2, "0")}（${wd[dt.getDay()]}）`;

    // Anchor schedule strictly between planStartDate and (targetExamDate - 1) so dates NEVER shift on completion
    const parseIso = (iso) => {
      if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return new Date(todayMid.getTime());
      const [yy, mm, dd] = iso.split("-").map(Number);
      return new Date(yy, mm - 1, dd);
    };

    const targetMid = targetIsoDate ? parseIso(targetIsoDate) : new Date(todayMid.getTime() + Math.max(1, diffDays) * 86400000);

    // Situation B smart backfill: for existing learners who started before planStartDate existed,
    // infer actual start date from earliest answered timestamp & completed days count (clamped to <= 14d before exam)
    if (!prog.planStartLocked && !prog.planStartAutoFixed) {
      let earliestMid = new Date(todayMid.getTime());
      const ansVals = Object.values(prog.answered || {});
      for (let i = 0; i < ansVals.length; i++) {
        const ts = ansVals[i] && Number(ansVals[i].ts);
        if (ts && ts > 1600000000000) {
          const d = new Date(ts);
          d.setHours(0, 0, 0, 0);
          if (d < earliestMid) earliestMid = d;
        }
      }
      const doneCount = missions.filter((m) => !!prog.daysDone[m.day]).length;
      if (doneCount > 0) {
        const byDone = new Date(todayMid.getTime() - doneCount * 86400000);
        if (byDone < earliestMid) earliestMid = byDone;
      }
      const minAllowed = new Date(targetMid.getTime() - missions.length * 86400000);
      if (earliestMid < minAllowed) earliestMid = minAllowed;
      if (earliestMid > todayMid) earliestMid = new Date(todayMid.getTime());
      const inferredIso = toIsoDate(earliestMid);
      if (!prog.planStartDate || parseIso(prog.planStartDate) > earliestMid) {
        prog.planStartDate = inferredIso;
      }
      prog.planStartAutoFixed = true;
      saveProgress();
    }

    const startMid = parseIso(prog.planStartDate || todayIso);
    const totalSpanDays = Math.max(1, Math.round((targetMid - startMid) / 86400000));
    const totalCount = missions.length;

    const scheduleMap = {};
    const byDate = {};
    const remCount = rem.length;

    const pushToDate = (iso, mission) => {
      if (!byDate[iso]) byDate[iso] = [];
      byDate[iso].push(mission);
    };

    // Assign FIXED calendar dates to ALL 14 missions regardless of completion status
    missions.forEach((m, i) => {
      let offset = 0;
      if (totalSpanDays <= 1 || totalCount <= 1) {
        offset = 0;
      } else {
        offset = Math.floor((i * (totalSpanDays - 1)) / (totalCount - 1));
      }
      const dt = new Date(startMid.getFullYear(), startMid.getMonth(), startMid.getDate() + offset);
      const isoDate = toIsoDate(dt);
      scheduleMap[m.day] = {
        offset,
        isoDate,
        dateText: fmtDateObj(dt),
        isToday: isoDate === todayIso
      };
      pushToDate(isoDate, m);
    });

    const todayMissions = rem.filter((m) => scheduleMap[m.day] && scheduleMap[m.day].isToday);
    let modeBadge = "";
    let paceSummary = "";
    if (remCount === 0) {
      modeBadge = "🏆 全部 14 關卡已完成";
      paceSummary = "所有學習與模擬考任務均已打勾點亮！考前輕鬆翻閱必背表與閃卡即可！";
    } else if (diffDays <= 0) {
      modeBadge = diffDays === 0 ? "🏁 今日考試日" : "📅 考日已過（請重設目標考日）";
      paceSummary = diffDays === 0
        ? "今天上考場！建議不再刷生題，只快速瀏覽「11 張必背表」與「18 大陷阱」，穩拿 70 分以上！"
        : "目前目標日期早於今天，請於上方重新選擇考試日期，系統將立即為您重新排定固定月曆進度。";
    } else if (totalSpanDays < totalCount) {
      const perDay = (totalCount / totalSpanDays).toFixed(1).replace(/\.0$/, "");
      modeBadge = `⚡ 衝刺加速模式（剩 ${diffDays} 天 · 剩 ${remCount} 關）`;
      paceSummary = `已依考日鎖定排程（每日約 ${perDay} 關），完成後月曆格子固定點亮不跑位，享受逐格填滿的成就感！`;
    } else if (totalSpanDays === totalCount) {
      modeBadge = `📅 標準節奏模式（剩 ${diffDays} 天 · 每日 1 關）`;
      paceSummary = `已鎖定每日 1 關月曆格排程（剩 ${remCount} 關未點亮），提前或按日完成都會直接點亮對應日期格！`;
    } else {
      const gap = (totalSpanDays / totalCount).toFixed(1).replace(/\.0$/, "");
      modeBadge = `🌿 穩健分散模式（剩 ${diffDays} 天 · 剩 ${remCount} 關）`;
      paceSummary = `時間充裕！14 關已固定平均分布於考前月曆（約每 ${gap} 天 1 關），完成打卡即點亮該格不跑位！`;
    }

    return { scheduleMap, byDate, todayIso, todayMissions, modeBadge, paceSummary, remCount };
  }

  // ==================== VIEW 1: DYNAMIC GUIDED LEARNING PATH ====================
  function renderPath() {
    const box = $("#pathContent");
    const { item, diffDays } = getTargetExamInfo();
    const r = computeReadiness();
    const cur = r.currentDayObj;
    const ep = STUDY.examPlan;
    const allDone = r.doneDays === r.totalDays;
    const dyn = computeDynamicPlan(diffDays, item.isoDate);

    const now = new Date();
    if (state.calYear === null || state.calMonth === null) {
      state.calYear = now.getFullYear();
      state.calMonth = now.getMonth();
    }
    if (!state.calSelectedDate) {
      state.calSelectedDate = dyn.todayIso;
    }

    const phases = [
      { id: 1, name: "階段一｜打通四大章節基礎（第 1–3 關）" },
      { id: 2, name: "階段二｜搶分高頻核心題與 115 最新題（第 4–7 關）" },
      { id: 3, name: "階段三｜清空錯題本與補強 114 歷屆（第 8–11 關）" },
      { id: 4, name: "階段四｜全真模擬穩過 80 分與考前衝刺（第 12–14 關）" }
    ];

    const renderActionBtns = (actions, dayNum) =>
      actions.map((a) => {
        const cls = a.style === "primary" ? "btn-primary" : a.style === "amber" ? "btn-amber" : a.style === "ghost" ? "btn-ghost" : "btn-secondary";
        let label = a.label;
        if (a.action === "mission-quiz" && a.arg) {
          const meta = getMissionMeta(a.arg);
          if (meta && meta.items.length) {
            const savedPicks = (prog.quizPicks && meta.quizKey && prog.quizPicks[meta.quizKey]) || {};
            const doneCnt = meta.items.filter((q) => !!savedPicks[q.id]).length;
            if (doneCnt > 0 && doneCnt < meta.items.length) {
              label = `▶ 繼續作答（本回已做 ${doneCnt}/${meta.items.length}）`;
            } else if (doneCnt >= meta.items.length) {
              label = `✓ 本回已刷完（${meta.items.length}/${meta.items.length}，點此複習）`;
            } else {
              // Legacy compatibility: recognize missions already completed in prog.answered before B-1.2 quizPicks existed
              const globalDoneCnt = meta.items.filter((q) => !!getEffectiveAnswered(q)).length;
              const isDayDone = dayNum && !!prog.daysDone[dayNum];
              if (globalDoneCnt >= meta.items.length) {
                label = `✓ 已全數練過（${meta.items.length}/${meta.items.length}，點此空白二刷）`;
              } else if (isDayDone && globalDoneCnt > 0) {
                label = `✓ 已完成（先前已答 ${globalDoneCnt}/${meta.items.length}，點此複習）`;
              } else {
                label = `${a.label}（${meta.items.length} 題）`;
              }
            }
          }
        }
        return `<button class="btn ${cls} btn-sm" data-action="${esc(a.action)}" data-arg="${esc(a.arg || "")}">${esc(label)}</button>`;
      }).join("");

    const renderDayCard = (d) => {
      const isDone = !!prog.daysDone[d.day];
      const isCur = !allDone && d.day === cur.day;
      const sc = dyn.scheduleMap[d.day];
      const isTodaySched = !isDone && sc && sc.isToday && diffDays > 0;
      return `
        <div class="day-card ${isDone ? "done" : isCur ? "current" : ""}">
          <div class="day-num-box">
            <div class="day-num-big">第 ${d.day} 關</div>
            <div class="day-date">${isDone ? `✅ ${sc ? esc(sc.dateText) : "已完成"}` : sc ? esc(sc.dateText) : "—"}</div>
            <div class="day-time">${esc(d.time)}</div>
          </div>
          <div>
            <div class="day-title">${esc(d.title)}${isCur ? ' <span class="tag tag-ch" style="margin-left:6px;">目前進度</span>' : isTodaySched ? ' <span class="tag tag-hot" style="margin-left:6px;">今日建議</span>' : ""}</div>
            <p class="day-desc">${esc(d.desc)}</p>
            <div class="day-actions">${renderActionBtns(d.actions, d.day)}</div>
          </div>
          <div>
            <button class="check-toggle ${isDone ? "done" : ""}" data-action="toggle-day" data-day="${d.day}">
              ${isDone ? "✅ 已完成" : "○ 完成打卡"}
            </button>
          </div>
        </div>
      `;
    };

    const buildCalendarHtml = () => {
      const y = state.calYear;
      const m = state.calMonth;
      const rocY = y - 1911;
      const firstOfMonth = new Date(y, m, 1);
      const startDow = firstOfMonth.getDay(); // 0=Sun..6=Sat
      const daysInMonth = new Date(y, m + 1, 0).getDate();
      const totalCells = Math.ceil((startDow + daysInMonth) / 7) * 7;
      const gridStart = new Date(y, m, 1 - startDow);
      const examIso = item.isoDate || "";
      const wdLabels = ["日", "一", "二", "三", "四", "五", "六"];

      const shortTitle = (title) => {
        const cleaned = String(title || "").replace(/^第.+?章：/, "").replace(/（.*?）/g, "");
        return cleaned.length > 7 ? cleaned.slice(0, 7) + "…" : cleaned;
      };

      const cellsHtml = [];
      for (let i = 0; i < totalCells; i++) {
        const dt = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
        const iso = toIsoDate(dt);
        const isOther = dt.getMonth() !== m;
        const isToday = iso === dyn.todayIso;
        const isExam = iso === examIso;
        const isSel = iso === state.calSelectedDate;
        const tasks = dyn.byDate[iso] || [];
        const doneTasksCnt = tasks.filter((t) => !!prog.daysDone[t.day]).length;
        const allCellDone = tasks.length > 0 && doneTasksCnt === tasks.length;
        const partialDone = doneTasksCnt > 0 && doneTasksCnt < tasks.length;
        const isJustDone = iso === state.justDoneDate;

        const cls = [
          "cal-cell",
          isOther ? "cal-other" : "",
          tasks.length ? "cal-has-task" : "",
          partialDone ? "cal-partial-done" : "",
          allCellDone ? "cal-all-done" : "",
          isToday ? "cal-today" : "",
          isExam ? "cal-exam" : "",
          isSel ? "cal-selected" : "",
          isJustDone ? "cal-just-done" : ""
        ].filter(Boolean).join(" ");

        const chips = [];
        if (isExam) {
          chips.push(`<span class="cal-chip exam"><span class="cal-chip-full">🎯 考試日</span><span class="cal-chip-short">🎯考</span></span>`);
        }
        const maxShow = isExam ? 1 : 2;
        tasks.slice(0, maxShow).forEach((t) => {
          const done = !!prog.daysDone[t.day];
          chips.push(`<span class="cal-chip ${done ? "done" : ""}" title="第 ${t.day} 關：${esc(t.title)}"><span class="cal-chip-full">${done ? "✓ " : ""}D${t.day} ${esc(shortTitle(t.title))}</span><span class="cal-chip-short">${done ? "✓" : ""}D${t.day}</span></span>`);
        });
        if (tasks.length > maxShow) {
          chips.push(`<span class="cal-more">+${tasks.length - maxShow} 關</span>`);
        }

        const headerBadge = allCellDone
          ? '<span class="cal-done-stamp" aria-label="已完成">✅</span>'
          : isToday
            ? '<span class="cal-today-tag">今</span>'
            : "";

        cellsHtml.push(`
          <button type="button" class="${cls}" data-action="cal-select-date" data-date="${iso}" aria-pressed="${isSel ? "true" : "false"}">
            <div class="cal-day-row">
              <span class="cal-day-num">${dt.getDate()}</span>
              ${headerBadge}
            </div>
            <div class="cal-chips">${chips.join("")}</div>
          </button>
        `);
      }

      // Selected date detail panel below calendar
      const selIso = state.calSelectedDate || dyn.todayIso;
      const [sy, sm, sd] = selIso.split("-").map(Number);
      const selDt = new Date(sy, sm - 1, sd);
      const selLabel = `${sm}/${String(sd).padStart(2, "0")}（${wdLabels[selDt.getDay()]}）`;
      const selTasks = dyn.byDate[selIso] || [];
      const selIsExam = selIso === examIso;
      const selIsToday = selIso === dyn.todayIso;

      let detailBodyHtml = "";
      if (selIsExam) {
        detailBodyHtml += `
          <div class="cal-rest-box" style="background:var(--amber-bg);border-color:var(--amber-border);margin-bottom:${selTasks.length ? "10px" : "0"};">
            <div>
              <div style="font-weight:700;color:var(--amber);margin-bottom:4px;">🎯 ${selLabel} 是您的目標考試日！</div>
              <div style="font-size:13px;color:var(--ink-2);">提醒攜帶身分證件正本與「考選部核定國考計算機」提早到場；兩科同時報考平均 ≥ 70 且單科 ≥ 60 即獲經濟部證書！</div>
            </div>
            <button class="btn btn-amber btn-sm" data-action="open-study-tab" data-arg="tables">📊 考前最後翻必背表</button>
          </div>
        `;
      }
      if (selTasks.length) {
        detailBodyHtml += `<div class="day-list">${selTasks.map(renderDayCard).join("")}</div>`;
      } else if (!selIsExam) {
        detailBodyHtml += `
          <div class="cal-rest-box">
            <div>
              <div style="font-weight:700;color:var(--ink);margin-bottom:3px;">🌿 ${selLabel} 為彈性複習日（未排新關卡）</div>
              <div style="font-size:13px;color:var(--ink-3);">建議利用空檔清空錯題本、滑 36 張翻轉閃卡，或提前開啟下一關進度！</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-secondary btn-sm" data-action="go-mistakes">🔍 清錯題本 (${r.mistakeCount})</button>
              <button class="btn btn-secondary btn-sm" data-action="open-study-tab" data-arg="flashcards">🃏 36 張閃卡</button>
              <button class="btn btn-primary btn-sm" data-action="go-practice">✏️ 自由練考古題</button>
            </div>
          </div>
        `;
      }

      return `
        <div class="plan-cal-wrap">
          <div class="plan-cal-bar">
            <div class="plan-cal-nav">
              <button type="button" class="btn btn-secondary btn-sm" data-action="cal-prev-month" aria-label="上個月">◀</button>
              <div class="plan-cal-month">${y} 年 ${m + 1} 月 <span class="cal-roc-note" style="font-size:12px;font-weight:500;color:var(--ink-3);">（民國 ${rocY} 年）</span></div>
              <button type="button" class="btn btn-secondary btn-sm" data-action="cal-next-month" aria-label="下個月">▶</button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="cal-today">回今天</button>
            </div>
            <div class="plan-cal-legend">
              <span class="cal-leg-item"><span class="cal-dot today"></span>今天</span>
              <span class="cal-leg-item"><span class="cal-dot task"></span>排程關卡</span>
              <span class="cal-leg-item"><span class="cal-dot done"></span>已完成 ✅</span>
              <span class="cal-leg-item"><span class="cal-dot exam"></span>考試日</span>
            </div>
          </div>
          <div class="plan-cal-weekdays">
            ${wdLabels.map((w, idx) => `<div class="plan-cal-wd ${idx === 0 || idx === 6 ? "wknd" : ""}">${w}</div>`).join("")}
          </div>
          <div class="plan-cal-grid">${cellsHtml.join("")}</div>
          <div class="cal-detail-panel">
            <div class="cal-detail-head">
              <div class="cal-detail-title">📌 ${selLabel}${selIsToday ? " · 今天" : ""}${selIsExam ? " · 考試日" : ""} 學習內容</div>
              <span style="font-size:12.5px;color:var(--ink-3);">已點亮 ${r.doneDays}/14 關 · 點選任一天切換任務</span>
            </div>
            ${detailBodyHtml}
          </div>
        </div>
      `;
    };

    const curSched = dyn.scheduleMap[cur.day];
    const todayExtraNote = !allDone && dyn.todayMissions.length > 1
      ? ` · 今日共排定 ${dyn.todayMissions.length} 關（第 ${dyn.todayMissions.map((m) => m.day).join("、")} 關）`
      : "";

    box.innerHTML = `
      <!-- 1. Top Countdown & Custom Date Bar -->
      <div class="goal-strip">
        <div class="goal-strip-left">
          <div class="countdown-pill">
            <div class="countdown-num">${diffDays >= 0 ? diffDays : "—"}</div>
            <div class="countdown-lbl">${diffDays > 0 ? "距離考試(天)" : diffDays === 0 ? "今天考試！" : "已過期"}</div>
          </div>
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--brand-2);">${esc(dyn.modeBadge)}</div>
            <div style="font-size:14.5px;font-weight:700;color:var(--ink);margin-top:2px;">目前目標：${esc(item.label)}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <input id="customExamDateInput" type="date" class="text-input" style="flex:none;min-width:142px;padding:5px 8px;font-size:13px;" value="${esc(item.isoDate || prog.customDate || getDefaultExamDateIso())}" title="修改目標考試日期（系統將自動重排學習計畫）" />
          <button class="btn btn-secondary btn-sm" data-action="set-custom-date">套用考日</button>
        </div>
      </div>

      <!-- 2. Today's Mission Spotlight -->
      <div class="today-mission">
        <div>
          <span class="mission-eyebrow">${allDone ? "🏆 全部 14 關卡完成！" : `📌 目前進度：第 ${cur.day} / 14 關${curSched ? ` · 建議 ${curSched.dateText}` : ""} · ${esc(cur.time)}${esc(todayExtraNote)}`}</span>
          <h1>${allDone ? "已完成全部 14 關衝刺任務，安心上考場！" : `第 ${cur.day} 關：${esc(cur.title)}`}</h1>
          <p class="hero-desc" style="margin-bottom:16px;">${allDone ? "建議考前最後檢視一次「必背比較表、16 大陷阱與 36 張閃卡」，並再用動態計算工廠熱身 10 題，穩健一次獲證！" : esc(cur.desc)}</p>
          <div class="hero-cta-row">
            ${allDone
              ? `<button class="btn btn-primary" data-action="open-study-tab" data-arg="tables">📊 考前必背比較表總覽</button>
                 <button class="btn btn-secondary" data-action="start-dual-mock">🏆 再練一回雙科聯考</button>`
              : `${renderActionBtns(cur.actions, cur.day)}
                 <button class="btn btn-ghost btn-sm" data-action="toggle-day" data-day="${cur.day}">✓ 標記第 ${cur.day} 關完成</button>`
            }
          </div>
        </div>

        <div class="progress-box">
          <div class="progress-box-head">
            <span class="progress-box-title">證照合格就緒度（目標 ≥ 80%）</span>
            <span class="progress-pct">${r.score}%</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${r.score}%"></div></div>
          <div class="stat-mini-grid">
            <div class="stat-mini">
              <div class="stat-mini-val">${r.doneDays}/14</div>
              <div class="stat-mini-lbl">完成關卡</div>
            </div>
            <div class="stat-mini">
              <div class="stat-mini-val">${r.ansCount}</div>
              <div class="stat-mini-lbl">已刷題數</div>
            </div>
            <button type="button" class="stat-mini-btn" data-action="go-mistakes" title="點擊直接前往錯題本複習">
              <div class="stat-mini-val" style="color:${r.mistakeCount ? "var(--err)" : "var(--ok)"}">${r.mistakeCount}</div>
              <div class="stat-mini-lbl">待清錯題 ↗</div>
            </button>
          </div>
          <div style="margin-top:10px;display:flex;justify-content:space-between;font-size:12px;color:var(--ink-3);">
            <span>累計正確率：<strong>${r.ansCount ? r.acc + "%" : "—"}</strong></span>
            <span>模擬考合格：<strong>${r.passedMocks} 次</strong></span>
          </div>
          <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:var(--ink-2);">
            <span>🎉 考取證照後可記錄刷題戰績</span>
            <button class="btn btn-ghost btn-sm" style="padding:3px 8px;font-size:12px;" data-action="go-plaza">🏆 合格者大廳 →</button>
          </div>
        </div>
      </div>

      <!-- 2.5 Zero-Foundation Beginner Handbook Spotlight -->
      ${HANDBOOK ? `
      <div class="hb-beginner-banner" aria-label="零基礎互動圖解課程直達入口">
        <div>
          <div style="font-size:12px;font-weight:800;color:var(--brand-2);letter-spacing:0.03em;">🌱 0 基礎互動圖解課程（6 堂架構圖表 ＋ 隨堂快檢 ＋ 線上碳排計算演練）</div>
          <div style="font-size:15.5px;font-weight:800;color:var(--ink);margin-top:2px;">第一次準備 iPAS 淨零碳規劃管理師？先從 0 基礎圖解課程開始！</div>
          <div style="font-size:13px;color:var(--ink-2);margin-top:2px;">用 6 幅原創架構圖與生活比喻串起考制策略、COP、鴨子曲線、CBAM、ISO 14068-1、14064-1 盤查邊界與 14067 產品碳足跡，內建互動碳排計算演練器。</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" data-action="open-study-tab" data-arg="handbook">🌱 進入 0 基礎圖解課程 →</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="open-calc">🧮 開啟國考計算機</button>
        </div>
      </div>` : ""}

      <!-- 3. Core Quick-Access Feature Cards (4-col Desktop / 2x2 Mobile) -->
      <section class="quick-hub-section" aria-label="核心學習工具直達入口">
        <div class="sec-head" style="margin-top:0;margin-bottom:10px;">
          <div>
            <h2>🚀 四大核心功能直達</h2>
            <p class="sec-sub">不用翻找選單，一鍵進入無限動態出題工廠、雙科模擬考、必背表或合格大廳</p>
          </div>
          <button class="btn btn-ghost btn-sm" data-action="open-guide">❓ 30 秒使用教學</button>
        </div>
        <div class="quick-hub-grid">
          <button type="button" class="quick-hub-card hub-practice" data-action="go-practice">
            <div class="quick-hub-top">
              <span class="quick-hub-ico">⚡</span>
              <span class="quick-hub-pill brand">無限動態出題</span>
            </div>
            <div class="quick-hub-title">模擬出題 &amp; 雙科模擬考</div>
            <div class="quick-hub-sub">無限動態計算與分類工廠、AI 變體命題與 L11/L12 雙科全真模擬考</div>
            <div class="quick-hub-foot">進入練題 →</div>
          </button>

          <button type="button" class="quick-hub-card hub-mistakes" data-action="${r.mistakeCount ? "go-mistakes" : "go-bank"}">
            <div class="quick-hub-top">
              <span class="quick-hub-ico">🔍</span>
              <span class="quick-hub-pill ${r.mistakeCount ? "alert" : ""}">${r.mistakeCount ? `待清 ${r.mistakeCount} 題` : "全文即時搜題"}</span>
            </div>
            <div class="quick-hub-title">搜題 &amp; 自動錯題本</div>
            <div class="quick-hub-sub">答錯自動歸檔、星號收藏、關鍵字反查與重複題一鍵整合</div>
            <div class="quick-hub-foot">${r.mistakeCount ? "立即清錯題 →" : "前往搜題 →"}</div>
          </button>

          <button type="button" class="quick-hub-card hub-study" data-action="open-study-tab" data-arg="tables">
            <div class="quick-hub-top">
              <span class="quick-hub-ico">📖</span>
              <span class="quick-hub-pill">11 表 · 36 閃卡</span>
            </div>
            <div class="quick-hub-title">必背比較表 &amp; 閃卡</div>
            <div class="quick-hub-sub">四大章節精華、30 英文縮寫、18 大陷阱與互動翻轉閃卡</div>
            <div class="quick-hub-foot">打開必背表 →</div>
          </button>

          <button type="button" class="quick-hub-card hub-plaza" data-action="go-plaza">
            <div class="quick-hub-top">
              <span class="quick-hub-ico">🏆</span>
              <span class="quick-hub-pill brand">上榜榮譽牆</span>
            </div>
            <div class="quick-hub-title">合格者榮譽大廳</div>
            <div class="quick-hub-sub">參考考友刷題數與心得，考取後打造專屬小角色上榜留念</div>
            <div class="quick-hub-foot">逛逛大廳 →</div>
          </button>
        </div>
      </section>

      <!-- 4. Monthly Calendar Grid Study Plan (with 14-day List Toggle) -->
      <div class="sec-head">
        <div>
          <h2>📅 0 基礎動態考取學習行事曆（依考日自動排程）</h2>
          <p class="sec-sub">${esc(dyn.paceSummary)}</p>
        </div>
        <div class="plan-view-switch" role="tablist" aria-label="切換月曆或清單檢視">
          <button type="button" class="plan-switch-btn ${state.planView === "calendar" ? "active" : ""}" data-action="set-plan-view" data-val="calendar" role="tab" aria-selected="${state.planView === "calendar"}">📅 月曆檢視</button>
          <button type="button" class="plan-switch-btn ${state.planView === "list" ? "active" : ""}" data-action="set-plan-view" data-val="list" role="tab" aria-selected="${state.planView === "list"}">📋 14 關清單</button>
        </div>
      </div>

      ${state.planView === "calendar"
        ? buildCalendarHtml()
        : phases.map((ph) => {
            const list = ep.plan14Days.filter((d) => d.phase === ph.id);
            const phDone = list.filter((d) => prog.daysDone[d.day]).length;
            return `
              <div class="phase-group">
                <div class="phase-title-bar">
                  <span>${esc(ph.name)}</span>
                  <span style="font-size:12.5px;color:${phDone === list.length ? "var(--ok)" : "var(--ink-3)"};font-variant-numeric:tabular-nums;">已完成 ${phDone}/${list.length} 關</span>
                </div>
                <div class="day-list">
                  ${list.map(renderDayCard).join("")}
                </div>
              </div>
            `;
          }).join("")
      }

      <!-- Collapsible Exam Specs & 115-116 Schedules (from user shared PDF + official) -->
      <details class="sched-details">
        <summary>
          <span>📋 iPAS 初級簡章規格（雙科各 50 題／75 分鐘／均 ≥ 70 且單科 ≥ 60）與 115–116 梯次表</span>
          <span style="font-size:13px;font-family:var(--font-sans);color:var(--brand-2);">點此展開 ▾</span>
        </summary>
        <div style="margin-top:16px;">
          <div class="spec-grid">
            ${ep.specs.map((sp) => `
              <div class="spec-card">
                <div class="spec-lbl">${esc(sp.label)}</div>
                <div class="spec-val">${esc(sp.value)}</div>
                <div class="spec-note">${esc(sp.note)}</div>
              </div>
            `).join("")}
          </div>

          <h3 style="font-family:var(--font-serif);margin:14px 0 8px;">115 年度 iPAS 淨零碳規劃管理師（初級）官方考試梯次</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>場次</th><th>報名機構</th><th>報名期間</th><th>測驗日期</th><th>狀態與操作</th></tr></thead>
              <tbody>
                ${ep.schedule115.map((row) => {
                  const isTarget = prog.targetExam === row.id;
                  return `
                    <tr class="${isTarget ? "sched-highlight" : ""}">
                      <td data-label="場次"><strong>115 年${esc(row.round)}</strong></td>
                      <td data-label="報名機構">${esc(row.org)}</td>
                      <td data-label="報名期間" style="font-variant-numeric:tabular-nums;">${esc(row.reg)}</td>
                      <td data-label="測驗日期" style="font-variant-numeric:tabular-nums;"><strong>${esc(row.dateLabel)}</strong></td>
                      <td data-label="狀態與操作">
                        ${row.hasExam
                          ? `<button class="btn btn-primary btn-sm" data-action="start-session" data-sid="${row.id}" data-mode="practice">練習</button>
                             <button class="btn btn-secondary btn-sm" data-action="start-session" data-sid="${row.id}" data-mode="mock">模擬考</button>`
                          : `<button class="btn ${isTarget ? "btn-primary" : "btn-amber"} btn-sm" data-action="set-target-exam" data-eid="${row.id}">${isTarget ? "🎯 目前目標" : "設為目標"}</button>`
                        }
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <h3 style="font-family:var(--font-serif);margin:18px 0 8px;">116 年度 iPAS 初級預估考試梯次（實際日期依官方簡章公告為準）</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>場次</th><th>辦理單位</th><th>預定報名期間</th><th>測驗日期</th><th>適用參考書</th><th>目標設定</th></tr></thead>
              <tbody>
                ${ep.schedule116.map((row) => {
                  const isTarget = prog.targetExam === row.id;
                  return `
                    <tr class="${isTarget ? "sched-highlight" : ""}">
                      <td data-label="場次"><strong>116 年${esc(row.round)}</strong></td>
                      <td data-label="辦理單位">${esc(row.org)}</td>
                      <td data-label="預定報名期間" style="font-variant-numeric:tabular-nums;">${esc(row.reg)}</td>
                      <td data-label="測驗日期" style="font-variant-numeric:tabular-nums;"><strong>${esc(row.dateLabel)}</strong></td>
                      <td data-label="適用參考書"><span class="tag">${esc(row.book)}</span></td>
                      <td data-label="目標設定"><button class="btn ${isTarget ? "btn-primary" : "btn-secondary"} btn-sm" data-action="set-target-exam" data-eid="${row.id}">${isTarget ? "🎯 目前目標" : "設為目標"}</button></td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </details>

      <div style="margin-top:26px;padding-top:16px;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;font-size:12.5px;color:var(--ink-3);">
        <div>站內精選 262 題詳解（高仿真模擬卷＋官方公版樣題＋115-2 官方真題）＋ 無限動態出題工廠 · 學習進度自動存於本機瀏覽器。</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-ghost btn-sm" data-action="export-progress">⬇ 匯出學習紀錄</button>
          <button class="btn btn-ghost btn-sm" data-action="import-progress">⬆ 匯入並合併學習紀錄</button>
        </div>
      </div>
    `;
  }

  // ==================== VIEW 2: UNIFIED STUDY HUB ====================
  function renderTableHtml(tbl) {
    const headers = tbl.headers || [];
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
          <tbody>${tbl.rows.map((r) => `<tr>${r.map((c, ci) => {
            const val = String(c == null ? "" : c).trim();
            const isEmpty = ci > 0 && (val === "—" || val === "-" || val === "");
            return `<td data-label="${esc(headers[ci] || "")}" class="${isEmpty ? "cell-empty" : ""}">${esc(c)}</td>`;
          }).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
    `;
  }

  function renderTimelineHtml(items) {
    if (!Array.isArray(items) || !items.length) return "";
    return `
      <div class="study-timeline">
        ${items.map((it) => `
          <div class="tl-item ${it.hot ? "tl-hot" : ""}">
            <div class="tl-dot" aria-hidden="true"></div>
            <div class="tl-card">
              <div class="tl-head">
                <span class="tl-tag">${esc(it.tag)}</span>
                <span class="tl-title">${esc(it.title)}</span>
                ${it.hot ? `<span class="tl-hot-badge">必考</span>` : ""}
              </div>
              <p class="tl-desc">${esc(it.desc)}</p>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderConceptCardsHtml(cards) {
    if (!Array.isArray(cards) || !cards.length) return "";
    return `
      <div class="concept-card-grid">
        ${cards.map((c) => `
          <div class="concept-card ${c.hot ? "concept-hot" : ""}">
            <div class="concept-head">
              <span class="concept-title">${esc(c.title)}</span>
              ${c.hot ? `<span class="tl-hot-badge">必考</span>` : ""}
            </div>
            <p class="concept-desc">${esc(c.desc)}</p>
          </div>
        `).join("")}
      </div>
    `;
  }

  // ==================== FLOATING EXAM CALCULATOR WIDGET ====================
  function evalCalcExpr(raw) {
    const expr = String(raw || "").replace(/×/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
    if (!expr || !/^[0-9+\-*/().]+$/.test(expr)) return NaN;
    let idx = 0;
    function parseExpr() {
      let val = parseTerm();
      while (idx < expr.length && (expr[idx] === "+" || expr[idx] === "-")) {
        const op = expr[idx++];
        const r = parseTerm();
        val = op === "+" ? val + r : val - r;
      }
      return val;
    }
    function parseTerm() {
      let val = parseFactor();
      while (idx < expr.length && (expr[idx] === "*" || expr[idx] === "/")) {
        const op = expr[idx++];
        const r = parseFactor();
        val = op === "*" ? val * r : (r === 0 ? NaN : val / r);
      }
      return val;
    }
    function parseFactor() {
      if (expr[idx] === "+") { idx++; return parseFactor(); }
      if (expr[idx] === "-") { idx++; return -parseFactor(); }
      if (expr[idx] === "(") {
        idx++;
        const v = parseExpr();
        if (expr[idx] === ")") idx++;
        return v;
      }
      const start = idx;
      while (idx < expr.length && ((expr[idx] >= "0" && expr[idx] <= "9") || expr[idx] === ".")) idx++;
      if (idx === start) return NaN;
      return Number(expr.slice(start, idx));
    }
    const res = parseExpr();
    return idx === expr.length && Number.isFinite(res) ? res : NaN;
  }

  function formatCalcNum(n) {
    if (!Number.isFinite(n)) return "錯誤";
    const rounded = Math.round(n * 1e8) / 1e8;
    return String(rounded);
  }

  function renderCalcWidget() {
    const el = $("#calcWidget");
    if (!el) return;
    const c = state.calc;
    if (!c.open) {
      el.style.display = "none";
      return;
    }
    el.style.display = "block";
    if (c.posX !== undefined && c.posY !== undefined) {
      el.style.left = c.posX + "px";
      el.style.top = c.posY + "px";
      el.style.right = "auto";
      el.style.bottom = "auto";
    }
    el.innerHTML = `
      <div class="calc-widget-head" data-calc-drag="1" title="按住標題列可拖曳移動計算機位置">
        <span class="calc-widget-title">⋮⋮ 🧮 iPAS 國考模擬計算機</span>
        <button type="button" class="calc-close-btn" data-action="close-calc" aria-label="關閉計算機">✕</button>
      </div>
      <div class="calc-screen">
        ${c.mem !== 0 ? `<span class="calc-mem-tag">M: ${esc(formatCalcNum(c.mem))}</span>` : ""}
        <div class="calc-expr">${esc(c.expr || "可直接輸入四則運算或按下方碳排速算鍵")}</div>
        <div class="calc-val">${esc(c.display)}</div>
      </div>
      <div class="calc-quick-strip">
        <button type="button" class="calc-qbtn" data-action="calc-key" data-k="div1000" title="將公斤 (kg) 換算為公噸 (t)">÷1000 (kg→t)</button>
        <button type="button" class="calc-qbtn" data-action="calc-key" data-k="mul1000" title="將公噸 (t) 換算為公斤 (kg)">×1000 (t→kg)</button>
        <button type="button" class="calc-qbtn" data-action="calc-key" data-k="round3" title="依台灣環境部規範四捨五入至小數第 3 位">四捨五入 3 位</button>
      </div>
      <div class="calc-keys">
        <button type="button" class="calc-key fn" data-action="calc-key" data-k="MC">MC</button>
        <button type="button" class="calc-key fn" data-action="calc-key" data-k="MR">MR</button>
        <button type="button" class="calc-key fn" data-action="calc-key" data-k="M+">M+</button>
        <button type="button" class="calc-key clr" data-action="calc-key" data-k="C">AC</button>

        <button type="button" class="calc-key fn" data-action="calc-key" data-k="(">(</button>
        <button type="button" class="calc-key fn" data-action="calc-key" data-k=")">)</button>
        <button type="button" class="calc-key fn" data-action="calc-key" data-k="BS">⌫</button>
        <button type="button" class="calc-key op" data-action="calc-key" data-k="÷">÷</button>

        <button type="button" class="calc-key" data-action="calc-key" data-k="7">7</button>
        <button type="button" class="calc-key" data-action="calc-key" data-k="8">8</button>
        <button type="button" class="calc-key" data-action="calc-key" data-k="9">9</button>
        <button type="button" class="calc-key op" data-action="calc-key" data-k="×">×</button>

        <button type="button" class="calc-key" data-action="calc-key" data-k="4">4</button>
        <button type="button" class="calc-key" data-action="calc-key" data-k="5">5</button>
        <button type="button" class="calc-key" data-action="calc-key" data-k="6">6</button>
        <button type="button" class="calc-key op" data-action="calc-key" data-k="-">−</button>

        <button type="button" class="calc-key" data-action="calc-key" data-k="1">1</button>
        <button type="button" class="calc-key" data-action="calc-key" data-k="2">2</button>
        <button type="button" class="calc-key" data-action="calc-key" data-k="3">3</button>
        <button type="button" class="calc-key op" data-action="calc-key" data-k="+">+</button>

        <button type="button" class="calc-key" data-action="calc-key" data-k="0">0</button>
        <button type="button" class="calc-key" data-action="calc-key" data-k="00">00</button>
        <button type="button" class="calc-key" data-action="calc-key" data-k=".">.</button>
        <button type="button" class="calc-key eq" data-action="calc-key" data-k="=">=</button>
      </div>
      ${c.history.length ? `
        <div class="calc-hist">
          <div class="calc-hist-lbl">最近計算歷程（點選可帶入結果）</div>
          ${c.history.slice(0, 3).map((h, i) => `
            <button type="button" class="calc-hist-item" data-action="calc-use-hist" data-i="${i}">
              <span>${esc(h.expr)}</span><strong>= ${esc(h.res)}</strong>
            </button>
          `).join("")}
        </div>
      ` : ""}
    `;
  }

  function handleCalcKey(k) {
    const c = state.calc;
    const ops = ["+", "-", "×", "÷"];
    if (k === "C") {
      c.expr = "";
      c.display = "0";
      c.justEvaluated = false;
    } else if (k === "BS") {
      if (c.justEvaluated) {
        c.expr = "";
        c.display = "0";
        c.justEvaluated = false;
      } else {
        c.expr = c.expr.slice(0, -1);
        c.display = c.expr || "0";
      }
    } else if (k === "MC") {
      c.mem = 0;
    } else if (k === "MR") {
      const mStr = formatCalcNum(c.mem);
      if (c.justEvaluated) { c.expr = mStr; c.justEvaluated = false; }
      else c.expr += mStr;
      c.display = c.expr || "0";
    } else if (k === "M+") {
      const v = evalCalcExpr(c.expr || c.display);
      if (Number.isFinite(v)) c.mem = Math.round((c.mem + v) * 1e8) / 1e8;
    } else if (k === "div1000" || k === "mul1000" || k === "round3") {
      const curVal = evalCalcExpr(c.expr || c.display);
      if (!Number.isFinite(curVal)) {
        c.display = "錯誤";
      } else {
        const nextVal = k === "div1000" ? curVal / 1000 : (k === "mul1000" ? curVal * 1000 : Math.round(curVal * 1000) / 1000);
        const label = k === "div1000" ? `(${formatCalcNum(curVal)}) ÷ 1000` : (k === "mul1000" ? `(${formatCalcNum(curVal)}) × 1000` : `四捨五入3位(${formatCalcNum(curVal)})`);
        const resStr = k === "round3" ? nextVal.toFixed(3) : formatCalcNum(nextVal);
        c.history.unshift({ expr: label, res: resStr });
        if (c.history.length > 5) c.history.pop();
        c.expr = resStr;
        c.display = resStr;
        c.justEvaluated = true;
      }
    } else if (k === "=") {
      const raw = c.expr || c.display;
      const val = evalCalcExpr(raw);
      const resStr = formatCalcNum(val);
      if (Number.isFinite(val)) {
        c.history.unshift({ expr: raw, res: resStr });
        if (c.history.length > 5) c.history.pop();
        c.expr = resStr;
        c.display = resStr;
        c.justEvaluated = true;
      } else {
        c.display = "錯誤";
        c.justEvaluated = true;
      }
    } else if (ops.includes(k)) {
      if (c.justEvaluated) c.justEvaluated = false;
      if (!c.expr && c.display !== "0" && c.display !== "錯誤") c.expr = c.display;
      if (!c.expr) {
        if (k === "-") c.expr = "-";
      } else if (ops.includes(c.expr.slice(-1))) {
        c.expr = c.expr.slice(0, -1) + k;
      } else {
        c.expr += k;
      }
      c.display = c.expr || "0";
    } else {
      if (c.justEvaluated) {
        c.expr = "";
        c.justEvaluated = false;
      }
      if (c.expr === "0" && k !== ".") c.expr = "";
      c.expr += k;
      c.display = c.expr || "0";
    }
    renderCalcWidget();
  }

  // ==================== INLINE CARBON FORMULA LABS (HB-4 & HB-5) ====================
  function renderFormulaLab(labId) {
    const activeTab = (state.flabTabs && state.flabTabs[labId]) || (labId === "ghg" ? "elec" : "alloc");
    if (labId === "ghg") {
      const tabs = [
        { id: "elec", label: "⚡ 電力＋T-REC" },
        { id: "ref", label: "❄️ 冷媒×GWP" },
        { id: "travel", label: "🚆 複合出差" },
        { id: "c2h2", label: "🔥 乙炔質量平衡" }
      ];
      let fieldsHtml = "";
      if (activeTab === "elec") {
        fieldsHtml = `
          <div class="flab-grid">
            <div class="flab-field"><label>全年總用電（度 kWh）</label><input type="number" data-flab="ghg" data-field="kwh" value="500000" min="0" step="1000" /></div>
            <div class="flab-field"><label>購入 T-REC 張數（1張=1000度）</label><input type="number" data-flab="ghg" data-field="trec" value="80" min="0" step="1" /></div>
            <div class="flab-field"><label>電力排碳係數（kg CO2e/度）</label><input type="number" data-flab="ghg" data-field="ef" value="0.495" min="0" step="0.001" /></div>
          </div>`;
      } else if (activeTab === "ref") {
        fieldsHtml = `
          <div class="flab-grid">
            <div class="flab-field"><label>冷媒／逸散種類（常用 GWP）</label>
              <select data-flab="ghg" data-field="gwp">
                <option value="2088" selected>R-410A（GWP = 2,088）</option>
                <option value="1430">R-134a（GWP = 1,430）</option>
                <option value="675">R-32（GWP = 675）</option>
                <option value="23500">SF6 六氟化硫（GWP = 23,500）</option>
                <option value="28">CH4 甲烷 AR5（GWP = 28）</option>
              </select>
            </div>
            <div class="flab-field"><label>年度逸散／填充量（kg）</label><input type="number" data-flab="ghg" data-field="kg" value="15" min="0" step="0.5" /></div>
          </div>`;
      } else if (activeTab === "travel") {
        fieldsHtml = `
          <div class="flab-grid">
            <div class="flab-field"><label>出差人數（人）</label><input type="number" data-flab="ghg" data-field="ppl" value="2" min="1" step="1" /></div>
            <div class="flab-field"><label>高鐵來回總里程（km）</label><input type="number" data-flab="ghg" data-field="hsrKm" value="600" min="0" step="10" /></div>
            <div class="flab-field"><label>高鐵係數（kg/人公里）</label><input type="number" data-flab="ghg" data-field="hsrEf" value="0.032" min="0" step="0.001" /></div>
            <div class="flab-field"><label>共乘計程車總里程（km）</label><input type="number" data-flab="ghg" data-field="taxiKm" value="20" min="0" step="1" /></div>
            <div class="flab-field"><label>計程車係數（kg/車公里）</label><input type="number" data-flab="ghg" data-field="taxiEf" value="0.21" min="0" step="0.01" /></div>
          </div>`;
      } else {
        fieldsHtml = `
          <div class="flab-grid">
            <div class="flab-field"><label>乙炔 C2H2 消耗量（kg）</label><input type="number" data-flab="ghg" data-field="c2h2Kg" value="130" min="0" step="1" /></div>
          </div>`;
      }
      return `
        <div class="formula-lab" data-lab-root="ghg" data-lab-tab="${esc(activeTab)}">
          <div class="formula-lab-head">
            <strong>🧪 第 4 堂互動演練｜ISO 14064-1 必考碳盤查公式計算器</strong>
            <button type="button" class="btn btn-secondary btn-sm" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.35);" data-action="open-calc">🧮 開啟浮動國考計算機</button>
          </div>
          <div class="formula-lab-tabs">
            ${tabs.map((t) => `<button type="button" class="flab-tab ${activeTab === t.id ? "active" : ""}" data-action="flab-tab" data-lab="ghg" data-tab="${t.id}">${t.label}</button>`).join("")}
          </div>
          <div class="formula-lab-body">
            ${fieldsHtml}
            <div class="flab-result" data-flab-out="ghg"></div>
          </div>
        </div>
      `;
    } else {
      const tabs = [
        { id: "alloc", label: "⚖️ 物理 vs 經濟分配" },
        { id: "tkm", label: "🚚 貨運延噸公里 (tkm)" },
        { id: "cbam", label: "🇪🇺 CBAM 外顯碳價折抵" }
      ];
      let fieldsHtml = "";
      if (activeTab === "alloc") {
        fieldsHtml = `
          <div class="flab-grid">
            <div class="flab-field"><label>共用製程總碳排（kg CO2e）</label><input type="number" data-flab="cfp" data-field="totalC" value="1000" min="0" step="50" /></div>
            <div class="flab-field"><label>甲產品重量（kg）</label><input type="number" data-flab="cfp" data-field="wA" value="400" min="0" step="10" /></div>
            <div class="flab-field"><label>乙產品重量（kg）</label><input type="number" data-flab="cfp" data-field="wB" value="600" min="0" step="10" /></div>
            <div class="flab-field"><label>甲產品總售價（萬元）</label><input type="number" data-flab="cfp" data-field="vA" value="80" min="0" step="5" /></div>
            <div class="flab-field"><label>乙產品總售價（萬元）</label><input type="number" data-flab="cfp" data-field="vB" value="20" min="0" step="5" /></div>
          </div>`;
      } else if (activeTab === "tkm") {
        fieldsHtml = `
          <div class="flab-grid">
            <div class="flab-field"><label>貨物重量（kg，系統自動換公噸）</label><input type="number" data-flab="cfp" data-field="cargoKg" value="500" min="0" step="50" /></div>
            <div class="flab-field"><label>運輸距離（km）</label><input type="number" data-flab="cfp" data-field="distKm" value="80" min="0" step="5" /></div>
            <div class="flab-field"><label>貨車排碳係數（kg CO2e/tkm）</label><input type="number" data-flab="cfp" data-field="tkmEf" value="0.131" min="0" step="0.001" /></div>
          </div>`;
      } else {
        fieldsHtml = `
          <div class="flab-grid">
            <div class="flab-field"><label>出口歐盟重量（公噸）</label><input type="number" data-flab="cfp" data-field="tons" value="100" min="0" step="10" /></div>
            <div class="flab-field"><label>每噸隱含排放（tCO2e/噸）</label><input type="number" data-flab="cfp" data-field="see" value="1.8" min="0" step="0.1" /></div>
            <div class="flab-field"><label>EU ETS 碳價（€/tCO2e）</label><input type="number" data-flab="cfp" data-field="euPrice" value="80" min="0" step="1" /></div>
            <div class="flab-field"><label>生產國已繳外顯碳價（€/t）</label><input type="number" data-flab="cfp" data-field="localPrice" value="10" min="0" step="1" /></div>
          </div>`;
      }
      return `
        <div class="formula-lab" data-lab-root="cfp" data-lab-tab="${esc(activeTab)}">
          <div class="formula-lab-head">
            <strong>🧪 第 5 堂互動演練｜ISO 14067 分配・延噸公里・CBAM 即時試算器</strong>
            <button type="button" class="btn btn-secondary btn-sm" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.35);" data-action="open-calc">🧮 開啟浮動國考計算機</button>
          </div>
          <div class="formula-lab-tabs">
            ${tabs.map((t) => `<button type="button" class="flab-tab ${activeTab === t.id ? "active" : ""}" data-action="flab-tab" data-lab="cfp" data-tab="${t.id}">${t.label}</button>`).join("")}
          </div>
          <div class="formula-lab-body">
            ${fieldsHtml}
            <div class="flab-result" data-flab-out="cfp"></div>
          </div>
        </div>
      `;
    }
  }

  function updateFormulaLabDom(labId) {
    const root = document.querySelector(`[data-lab-root="${labId}"]`);
    if (!root) return;
    const tab = root.dataset.labTab;
    const out = root.querySelector(`[data-flab-out="${labId}"]`);
    if (!out) return;
    const val = (f) => {
      const inp = root.querySelector(`[data-field="${f}"]`);
      const n = Number(inp ? inp.value : 0);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    };

    if (labId === "ghg") {
      if (tab === "elec") {
        const kwh = val("kwh"), trec = val("trec"), ef = val("ef");
        const greenKwh = trec * 1000;
        const greyKwh = Math.max(0, kwh - greenKwh);
        const locT = (kwh * ef) / 1000;
        const mktT = (greyKwh * ef) / 1000;
        out.innerHTML = `
          <div class="flab-result-main">市場別電力排放 ＝ ${mktT.toFixed(3)} 公噸 CO2e</div>
          <div class="flab-result-steps">
            ① 綠電扣減：${trec.toLocaleString()} 張 × 1,000 度 ＝ <strong>${greenKwh.toLocaleString()} 度</strong>（係數為 0）<br/>
            ② 剩餘灰電：${kwh.toLocaleString()} − ${greenKwh.toLocaleString()} ＝ <strong>${greyKwh.toLocaleString()} 度</strong><br/>
            ③ 市場別算式：${greyKwh.toLocaleString()} × ${ef} ÷ 1,000 ＝ <strong>${mktT.toFixed(3)} tCO2e</strong>（對照地點別未扣 T-REC ＝ ${locT.toFixed(3)} tCO2e）
          </div>`;
      } else if (tab === "ref") {
        const gwp = val("gwp"), kg = val("kg");
        const rawKg = kg * gwp;
        const tons = rawKg / 1000;
        out.innerHTML = `
          <div class="flab-result-main">類別 1 逸散排放 ＝ ${tons.toFixed(3)} 公噸 CO2e</div>
          <div class="flab-result-steps">
            算式：${kg} kg × GWP ${gwp.toLocaleString()} ＝ ${rawKg.toLocaleString()} kg CO2e<br/>
            切記單位換算：${rawKg.toLocaleString()} ÷ 1,000 ＝ <strong>${tons.toFixed(3)} 公噸 CO2e</strong>（四捨五入至小數第 3 位）
          </div>`;
      } else if (tab === "travel") {
        const ppl = val("ppl"), hsrKm = val("hsrKm"), hsrEf = val("hsrEf"), taxiKm = val("taxiKm"), taxiEf = val("taxiEf");
        const hsrKg = ppl * hsrKm * hsrEf;
        const taxiKg = taxiKm * taxiEf;
        const totT = (hsrKg + taxiKg) / 1000;
        out.innerHTML = `
          <div class="flab-result-main">類別 3 商務出差 ＝ ${totT.toFixed(3)} 公噸 CO2e（${(hsrKg + taxiKg).toFixed(2)} kg）</div>
          <div class="flab-result-steps">
            ① 高鐵（人公里須乘人數）：${ppl} 人 × ${hsrKm} km × ${hsrEf} ＝ <strong>${hsrKg.toFixed(2)} kg</strong><br/>
            ② 計程車共乘（車公里只算 1 車）：${taxiKm} km × ${taxiEf} ＝ <strong>${taxiKg.toFixed(2)} kg</strong><br/>
            ③ 合計換算：(${hsrKg.toFixed(2)} ＋ ${taxiKg.toFixed(2)}) ÷ 1,000 ＝ <strong>${totT.toFixed(3)} 公噸 CO2e</strong>
          </div>`;
      } else {
        const c2h2Kg = val("c2h2Kg");
        const co2Kg = c2h2Kg * (88 / 26);
        const co2T = co2Kg / 1000;
        out.innerHTML = `
          <div class="flab-result-main">乙炔焊接排放 ＝ ${co2T.toFixed(3)} 公噸 CO2e（${co2Kg.toFixed(2)} kg）</div>
          <div class="flab-result-steps">
            化學當量：1 莫耳 C2H2（分子量 26）完全氧化產生 2 莫耳 CO2（2 × 44 ＝ 88）<br/>
            算式：${c2h2Kg} kg × (88 ÷ 26) ÷ 1,000 ＝ <strong>${co2T.toFixed(3)} 公噸 CO2e</strong>
          </div>`;
      }
    } else {
      if (tab === "alloc") {
        const totalC = val("totalC"), wA = val("wA"), wB = val("wB"), vA = val("vA"), vB = val("vB");
        const wSum = wA + wB || 1, vSum = vA + vB || 1;
        const pRatioA = (wA / wSum) * 100, eRatioA = (vA / vSum) * 100;
        const pA = totalC * (wA / wSum), pB = totalC - pA;
        const eA = totalC * (vA / vSum), eB = totalC - eA;
        out.innerHTML = `
          <div class="flab-result-main">甲產品分攤：物理法 ${pA.toFixed(1)} kg vs 經濟法 ${eA.toFixed(1)} kg</div>
          <div class="flab-alloc-bars">
            <div class="flab-bar-row">
              <strong>物理重量分配</strong>：甲 ${pRatioA.toFixed(1)}%（${pA.toFixed(1)} kg，每公斤 ${wA ? (pA / wA).toFixed(2) : "—"} kg）｜乙 ${(100 - pRatioA).toFixed(1)}%（${pB.toFixed(1)} kg）
              <div class="flab-bar-track"><div class="flab-bar-a" style="width:${pRatioA.toFixed(1)}%"></div><div class="flab-bar-b" style="width:${(100 - pRatioA).toFixed(1)}%"></div></div>
            </div>
            <div class="flab-bar-row">
              <strong>經濟價值分配</strong>：甲 ${eRatioA.toFixed(1)}%（${eA.toFixed(1)} kg，每公斤 ${wA ? (eA / wA).toFixed(2) : "—"} kg）｜乙 ${(100 - eRatioA).toFixed(1)}%（${eB.toFixed(1)} kg）
              <div class="flab-bar-track"><div class="flab-bar-a" style="width:${eRatioA.toFixed(1)}%"></div><div class="flab-bar-b" style="width:${(100 - eRatioA).toFixed(1)}%"></div></div>
            </div>
          </div>`;
      } else if (tab === "tkm") {
        const cargoKg = val("cargoKg"), distKm = val("distKm"), ef = val("tkmEf");
        const tons = cargoKg / 1000;
        const tkm = tons * distKm;
        const cfpKg = tkm * ef;
        out.innerHTML = `
          <div class="flab-result-main">貨運碳足跡 ＝ ${cfpKg.toFixed(3)} kg CO2e（${tkm.toFixed(2)} 延噸公里）</div>
          <div class="flab-result-steps">
            ① 重量先換公噸：${cargoKg} kg ÷ 1,000 ＝ <strong>${tons.toFixed(3)} 公噸</strong><br/>
            ② 計算延噸公里：${tons.toFixed(3)} 噸 × ${distKm} km ＝ <strong>${tkm.toFixed(2)} tkm</strong><br/>
            ③ 乘上運輸係數：${tkm.toFixed(2)} × ${ef} ＝ <strong>${cfpKg.toFixed(3)} kg CO2e</strong>
          </div>`;
      } else {
        const tons = val("tons"), see = val("see"), euPrice = val("euPrice"), localPrice = val("localPrice");
        const emb = tons * see;
        const netPrice = Math.max(0, euPrice - localPrice);
        const totalEur = emb * netPrice;
        out.innerHTML = `
          <div class="flab-result-main">應繳 CBAM 淨額 ＝ € ${totalEur.toLocaleString(undefined, { maximumFractionDigits: 1 })} 歐元</div>
          <div class="flab-result-steps">
            ① 總隱含碳排：${tons} 噸 × ${see} ＝ <strong>${emb.toFixed(2)} tCO2e</strong>（對應 ${emb.toFixed(2)} 張 CBAM 憑證）<br/>
            ② 折抵外顯碳價：€${euPrice} − €${localPrice} ＝ <strong>€${netPrice}/tCO2e</strong>（僅已繳納之外顯碳價可折抵）<br/>
            ③ 淨繳納金額：${emb.toFixed(2)} × €${netPrice} ＝ <strong>€ ${totalEur.toLocaleString(undefined, { maximumFractionDigits: 1 })}</strong>
          </div>`;
      }
    }
  }

  function renderStudy() {
    $$("[data-study-tab]").forEach((b) => b.classList.toggle("active", b.dataset.studyTab === state.studyTab));
    const chapterSecIds = new Set(STUDY.chapters.flatMap((c) => c.sections.map((s) => s.id)));
    const totalSec = chapterSecIds.size;
    const doneSec = Object.keys(prog.studiedSec).filter((id) => chapterSecIds.has(id)).length;
    const hbTotal = HANDBOOK && Array.isArray(HANDBOOK.lessons) ? HANDBOOK.lessons.length : 0;
    const hbDone = hbTotal ? HANDBOOK.lessons.filter((l) => !!prog.studiedSec[l.id]).length : 0;
    $("#studyProgressNote").textContent = `0 基礎課程已讀 ${hbDone}/${hbTotal} 堂 · 核心重點已讀 ${doneSec}/${totalSec} 單元 · 閃卡已熟記 ${Object.keys(prog.fcDone).length}/${STUDY.preExam.flashcards.length} 張`;

    const box = $("#studyContent");
    const pe = STUDY.preExam;
    const studyTutorMount = $("#studyTutorMount");
    if (studyTutorMount) {
      studyTutorMount.innerHTML = renderStudyTutorBox(state.studyTab);
    }

    if (state.studyTab === "handbook") {
      if (!HANDBOOK || !Array.isArray(HANDBOOK.lessons)) {
        box.innerHTML = `<div class="tip-callout">0 基礎圖解課程資料尚未載入，請重新整理頁面。</div>`;
        return;
      }
      box.innerHTML = `
        <div class="hb-hero">
          <div class="hb-hero-top">
            <div style="flex:1;min-width:260px;">
              <span class="hb-kicker">INTERACTIVE VISUAL COURSE · 0 基礎圖解 6 堂課</span>
              <h3>🌱 ${esc(HANDBOOK.title)}</h3>
              <p class="hb-hero-sub">${esc(HANDBOOK.subtitle)}</p>
            </div>
            <div class="hb-actions">
              <button type="button" class="btn btn-primary btn-sm" data-action="open-calc">🧮 開啟國考模擬計算機</button>
              <button type="button" class="btn btn-secondary btn-sm" data-action="start-dynamic-calc" data-count="15">⚡ 直接刷 15 題動態計算</button>
            </div>
          </div>
          <div class="hb-stats-grid">
            ${(HANDBOOK.quickStats || []).map((s) => `
              <div class="hb-stat-item">
                <div class="hb-stat-lbl">${esc(s.label)}</div>
                <div class="hb-stat-val">${esc(s.value)}</div>
              </div>
            `).join("")}
          </div>
          <div class="hb-disclaimer">${esc(HANDBOOK.disclaimer)} · 目前進度：已讀完 <strong>${hbDone} / ${hbTotal}</strong> 堂</div>
        </div>

        <div class="hb-nav-pills" role="navigation" aria-label="互動課程快速跳轉">
          ${HANDBOOK.lessons.map((l) => {
            const read = !!prog.studiedSec[l.id];
            return `<button type="button" class="hb-nav-pill ${read ? "done" : ""}" data-action="scroll-to-anchor" data-target="${l.id}">${read ? "✓ " : ""}${esc(l.num)}：${esc(l.title.slice(0, 12))}${l.title.length > 12 ? "…" : ""}</button>`;
          }).join("")}
        </div>

        ${HANDBOOK.lessons.map((l) => {
          const read = !!prog.studiedSec[l.id];
          const pa = l.practiceAction;
          let practiceBtnHtml = "";
          if (pa) {
            const extraAttr = pa.arg ? `data-arg="${esc(pa.arg)}"` : (pa.count ? `data-count="${pa.count}"` : "");
            practiceBtnHtml = `<button type="button" class="btn btn-primary btn-sm" data-action="${esc(pa.action)}" ${extraAttr}>${esc(pa.label)} →</button>`;
          }
          const mq = l.miniQuiz;
          const mqPick = state.hbQuizPicks[l.id];
          const mqHtml = mq ? `
            <div class="hb-mini-quiz">
              <div class="hb-mq-title">🎯 本堂隨堂快檢（點選選項立即對答案）</div>
              <div class="hb-mq-q">${esc(mq.q)}</div>
              <div class="hb-mq-opts">
                ${mq.opts.map((opt, oi) => {
                  let cls = "";
                  if (mqPick !== undefined) {
                    if (oi === mq.ans) cls = "mq-ok";
                    else if (oi === mqPick) cls = "mq-err";
                  }
                  return `<button type="button" class="hb-mq-opt ${cls}" data-action="hb-mq-pick" data-lid="${esc(l.id)}" data-i="${oi}">(${LETTERS[oi]}) ${esc(opt)}</button>`;
                }).join("")}
              </div>
              ${mqPick !== undefined ? `
                <div class="hb-mq-exp">
                  <strong>${mqPick === mq.ans ? "✓ 答對了！" : `✗ 正解為 (${LETTERS[mq.ans]})`}</strong> ${esc(mq.exp)}
                </div>
              ` : ""}
            </div>
          ` : "";

          return `
            <article id="${esc(l.id)}" class="hb-lesson-card ${read ? "is-read" : ""}">
              <div class="hb-lesson-head">
                <div>
                  <div class="hb-lesson-badges">
                    <span class="hb-num-badge">${esc(l.num)}</span>
                    <span class="hb-meta-badge">${esc(l.badge)}</span>
                    <span class="hb-meta-badge">${esc(l.subjectTag)}</span>
                    <span class="hb-meta-badge">⏱ ${esc(l.readTime)}</span>
                  </div>
                  <h3 class="hb-lesson-title">${esc(l.title)}</h3>
                </div>
                <button type="button" class="check-toggle ${read ? "done" : ""}" data-action="toggle-sec" data-sec="${esc(l.id)}">
                  ${read ? "✓ 本堂已讀完" : "○ 標記本堂已讀"}
                </button>
              </div>
              <p class="hb-lesson-summary">${esc(l.summary)}</p>
              ${l.diagramSvg ? `
                <figure class="hb-diagram-card">
                  <div class="hb-diagram-head">${esc(l.diagramTitle || "視覺架構圖")}</div>
                  <div class="hb-diagram-svg">${l.diagramSvg}</div>
                  ${l.diagramCaption ? `<figcaption class="hb-diagram-cap">${esc(l.diagramCaption)}</figcaption>` : ""}
                </figure>
              ` : ""}
              ${l.analogy ? `
                <div class="hb-analogy-box">
                  <div class="hb-analogy-title">${esc(l.analogy.title)}</div>
                  <p class="hb-analogy-text">${esc(l.analogy.text)}</p>
                </div>
              ` : ""}
              ${(l.sections || []).map((sec) => `
                <div class="hb-section">
                  <h4>${esc(sec.heading)}</h4>
                  ${sec.table ? renderTableHtml(sec.table) : ""}
                  ${Array.isArray(sec.bullets) ? `<ul class="hb-bullets">${sec.bullets.map((b) => `<li>${b}</li>`).join("")}</ul>` : ""}
                </div>
              `).join("")}
              ${l.formulaLab ? renderFormulaLab(l.formulaLab) : ""}
              ${Array.isArray(l.pitfalls) && l.pitfalls.length ? `
                <div class="hb-pitfall-box">
                  <div class="hb-pitfall-title">⚠️ 新手最常踩的雷（考前務必避開）</div>
                  <ul>${l.pitfalls.map((p) => `<li>${p}</li>`).join("")}</ul>
                </div>
              ` : ""}
              ${mqHtml}
              <div class="hb-lesson-foot">
                <button type="button" class="check-toggle ${read ? "done" : ""}" data-action="toggle-sec" data-sec="${esc(l.id)}">
                  ${read ? "✓ 已完成本堂學習" : "○ 讀完了，標記本堂完成"}
                </button>
                ${practiceBtnHtml}
              </div>
            </article>
          `;
        }).join("")}
      `;
      updateFormulaLabDom("ghg");
      updateFormulaLabDom("cfp");
    } else if (state.studyTab === "tables") {
      const secCop = STUDY.chapters[0].sections.find((s) => s.id === "ch1-cop");
      const secTerms = STUDY.chapters[0].sections.find((s) => s.id === "ch1-terms");
      const secInit = STUDY.chapters[1].sections.find((s) => s.id === "ch2-initiatives");
      const secMkt = STUDY.chapters[1].sections.find((s) => s.id === "ch2-carbon-market");
      const secBdry = STUDY.chapters[2].sections.find((s) => s.id === "ch3-boundary");
      const secCfpBdry = STUDY.chapters[3].sections.find((s) => s.id === "ch4-boundary");

      box.innerHTML = `
        <div class="tip-callout" style="margin-top:0;margin-bottom:14px;">
          <strong>🎯 iPAS 考前必守 8 大黃金對照表 ＋ COP 歷程時間軸 ＋ 30 個必考英文縮寫：</strong>完整濃縮三份官方公版簡報與簡章 §2.5（L111–L122）最高頻考點，手機版免左右滑動即可快速背誦！
        </div>

        <div class="filter-row" style="margin-bottom:18px;gap:6px;">
          <button type="button" class="pill-btn" data-action="scroll-to-anchor" data-target="tbl-orgs">1. 主管與認證機關</button>
          <button type="button" class="pill-btn" data-action="scroll-to-anchor" data-target="tbl-cop">2. COP 時間軸</button>
          <button type="button" class="pill-btn" data-action="scroll-to-anchor" data-target="tbl-terms">3. 淨零名詞對照</button>
          <button type="button" class="pill-btn" data-action="scroll-to-anchor" data-target="tbl-init">4. 國際倡議比較</button>
          <button type="button" class="pill-btn" data-action="scroll-to-anchor" data-target="tbl-mkt">5. 碳市場比較</button>
          <button type="button" class="pill-btn" data-action="scroll-to-anchor" data-target="tbl-bdry">6. 邊界與控制法</button>
          <button type="button" class="pill-btn" data-action="scroll-to-anchor" data-target="tbl-cats">7. 類別 1–6 對照</button>
          <button type="button" class="pill-btn" data-action="scroll-to-anchor" data-target="tbl-lca">8. B2B vs B2C 碳足跡</button>
          <button type="button" class="pill-btn active" data-action="scroll-to-anchor" data-target="tbl-acronyms">🔤 30 英文縮寫</button>
        </div>

        <section id="tbl-orgs" class="chapter-block">
          <div class="chapter-block-head">
            <div><span class="tag tag-hot">必考配對</span><h3 style="font-family:var(--font-serif);font-size:18px;margin:4px 0 0;">1. 國內外主管機關、認證單位與國際倡議組織對照表</h3></div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>政策／規範／名詞</th><th>對應主管機關或制定組織</th></tr></thead>
              <tbody>${pe.orgs.map((o) => `<tr><td data-label="政策／規範／名詞"><strong>${esc(o.item)}</strong></td><td data-label="對應主管機關或制定組織">${esc(o.org)}</td></tr>`).join("")}</tbody>
            </table>
          </div>
        </section>

        <section id="tbl-cop" class="chapter-block">
          <div class="chapter-block-head">
            <div><span class="tag tag-hot">L11101 必背</span><h3 style="font-family:var(--font-serif);font-size:18px;margin:4px 0 0;">2. 國際氣候公約演進時間軸（1987 蒙特婁 → 2025 COP30 貝倫）</h3></div>
          </div>
          ${secCop && secCop.timeline ? renderTimelineHtml(secCop.timeline) : ""}
          ${secCop && secCop.tip ? `<div class="tip-callout"><strong>💡 最新趨勢提示：</strong>${esc(secCop.tip)}</div>` : ""}
        </section>

        <section id="tbl-terms" class="chapter-block">
          <div class="chapter-block-head">
            <div><span class="tag tag-hot">L11103 必背</span><h3 style="font-family:var(--font-serif);font-size:18px;margin:4px 0 0;">3. 淨零排放・碳中和・負碳・碳匯・碳洩漏核心名詞對照表</h3></div>
          </div>
          ${secTerms && secTerms.table ? renderTableHtml(secTerms.table) : ""}
        </section>

        <section id="tbl-init" class="chapter-block">
          <div class="chapter-block-head">
            <div><span class="tag tag-hot">L11201 超高頻</span><h3 style="font-family:var(--font-serif);font-size:18px;margin:4px 0 0;">4. 國際七大永續倡議與揭露準則比較（GRI / SASB / TCFD / IFRS S2 / CDP / SBTi / RE100）</h3></div>
          </div>
          ${secInit && secInit.table ? renderTableHtml(secInit.table) : ""}
        </section>

        <section id="tbl-mkt" class="chapter-block">
          <div class="chapter-block-head">
            <div><span class="tag tag-hot">L11204 必考</span><h3 style="font-family:var(--font-serif);font-size:18px;margin:4px 0 0;">5. 強制性碳市場（ETS）vs 自願性碳市場（VCM）＆ 臺灣碳權交易所</h3></div>
          </div>
          ${secMkt && secMkt.table ? renderTableHtml(secMkt.table) : ""}
        </section>

        <section id="tbl-bdry" class="chapter-block">
          <div class="chapter-block-head">
            <div><span class="tag tag-hot">L12102 超高頻</span><h3 style="font-family:var(--font-serif);font-size:18px;margin:4px 0 0;">6. 組織邊界設定三大控制法 ＆ 金管會 vs 環境部盤查邊界對照</h3></div>
          </div>
          ${secBdry && secBdry.table ? renderTableHtml(secBdry.table) : ""}
        </section>

        <section id="tbl-cats" class="chapter-block">
          <div class="chapter-block-head">
            <div><span class="tag tag-hot">L12102 必背</span><h3 style="font-family:var(--font-serif);font-size:18px;margin:4px 0 0;">7. ISO 14064-1:2018（類別 1–6）vs GHG Protocol（範疇 1–3）排放源對照表</h3></div>
          </div>
          ${secBdry && secBdry.table2 ? renderTableHtml(secBdry.table2) : ""}
          <div class="tip-callout"><strong>💡 秒判口訣：</strong>一直二電三運四買五賣六他！（類別 3 管所有運輸出差通勤；類別 4 管買進來用的原物料與廢棄物；類別 5 管賣出去用的產品、出租資產與投資！）</div>
        </section>

        <section id="tbl-lca" class="chapter-block">
          <div class="chapter-block-head">
            <div><span class="tag tag-hot">L12202 必考</span><h3 style="font-family:var(--font-serif);font-size:18px;margin:4px 0 0;">8. 產品碳足跡系統邊界（B2B 搖籃到大門 vs B2C 搖籃到墳墓）</h3></div>
          </div>
          ${secCfpBdry && secCfpBdry.table ? renderTableHtml(secCfpBdry.table) : ""}
        </section>

        <section id="tbl-acronyms" class="chapter-block">
          <div class="chapter-block-head">
            <div><span class="tag tag-hot">考場速查</span><h3 style="font-family:var(--font-serif);font-size:18px;margin:4px 0 0;">🔤 30 個 iPAS 必考英文縮寫快速詞典</h3></div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>英文縮寫</th><th>英文全名</th><th>中文意義與必考重點</th></tr></thead>
              <tbody>${(pe.acronyms || []).map((a) => `<tr><td data-label="英文縮寫"><strong><code>${esc(a.abbr)}</code></strong></td><td data-label="英文全名" style="font-size:12.5px;color:var(--ink-3);">${esc(a.full)}</td><td data-label="中文意義與必考重點">${esc(a.desc)}</td></tr>`).join("")}</tbody>
            </table>
          </div>
        </section>
      `;
    } else if (state.studyTab === "sprint") {
      const targetLbl = getTargetExamInfo().item.dateLabel;
      box.innerHTML = `
        <div class="sec-head" style="margin-top:0;">
          <div>
            <h2>⚡ 115 年最新改版與高頻新考點（${esc(targetLbl)} 考前必看）</h2>
            <p class="sec-sub">整合 115 年簡章評鑑細目、公版教材勘誤與最新命題趨勢</p>
          </div>
          <button class="btn btn-primary btn-sm" data-action="start-dynamic-calc" data-count="15">🧮 立即啟動動態計算工廠 (15題)</button>
        </div>
        <div class="card-grid-2">
          ${pe.newIn115.map((c) => `
            <div class="study-card">
              <div style="margin-bottom:8px;"><span class="tag tag-hot">${esc(c.tag)}</span></div>
              <h3>${esc(c.title)}</h3>
              <ul class="study-list">${c.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
            </div>
          `).join("")}
        </div>

        <div class="sec-head">
          <div>
            <h2>🎯 0 基礎考場排除法 4 招（每卷穩拿 5–10 題常識送分題）</h2>
            <p class="sec-sub">就算遇到沒背過的新題目，用這四招也能直接刪掉 2–3 個錯誤選項</p>
          </div>
        </div>
        <div class="card-grid-2">
          ${(pe.examTips || []).map((tip) => `
            <div class="study-card" style="background:var(--surface-tint);border-color:var(--brand-2);">
              <h3 style="margin-bottom:6px;color:var(--brand);">${esc(tip.title)}</h3>
              <p style="margin:0;font-size:14px;color:var(--ink-2);line-height:1.65;">${esc(tip.desc)}</p>
            </div>
          `).join("")}
        </div>

        <div class="sec-head">
          <div>
            <h2>⚠️ ${pe.traps.length} 大超高頻易混淆陷阱破解（碳費 vs 碳稅、CBAM 六大類、Sustainalytics、投顧）</h2>
            <p class="sec-sub">避開這些高頻文字與觀念陷阱，立刻多拿 15–20 分</p>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${pe.traps.map((t, i) => `
            <div class="trap-card">
              <div class="trap-title">${i + 1}. ${esc(t.topic)}</div>
              <div class="trap-pair">
                <div class="trap-wrong"><span class="trap-lbl">✗ 常見誤區／陷阱選項</span>${esc(t.wrong)}</div>
                <div class="trap-right"><span class="trap-lbl">✓ 正確觀念／必背答案</span>${esc(t.right)}</div>
              </div>
            </div>
          `).join("")}
        </div>

        <div class="sec-head">
          <div>
            <h2>🔢 ${pe.mustMemorizeNumbers.length} 個考前必背關鍵數字速查表（年限・溫度・百分比・金額）</h2>
            <p class="sec-sub">時程、溫控、水資源、碳排倍數與金融門檻一頁掃描</p>
          </div>
        </div>
        <div class="card-grid-3">
          ${pe.mustMemorizeNumbers.map((n) => `
            <div class="num-card">
              <div class="num-val">${esc(n.num)}</div>
              <div class="num-desc">${esc(n.desc)}</div>
            </div>
          `).join("")}
        </div>

        <div class="sec-head">
          <div>
            <h2>🧠 ${pe.mnemonics.length} 個一秒記憶口訣大全</h2>
            <p class="sec-sub">考場秒殺多重敘述題與順序題</p>
          </div>
        </div>
        <div class="card-grid-3">
          ${pe.mnemonics.map((m) => `
            <div class="mnem-card">
              <div style="font-size:12.5px;color:var(--ink-3);font-weight:600;">${esc(m.label)}</div>
              <div class="mnem-code">${esc(m.code)}</div>
              <div style="font-size:13.5px;color:var(--ink-2);">${esc(m.detail)}</div>
            </div>
          `).join("")}
        </div>

        ${(pe.quickMatch && pe.quickMatch.length) ? `
          <div class="sec-head">
            <div>
              <h2>⚡ 考前 10 秒連連看速查卡（進考場前最後掃一眼）</h2>
              <p class="sec-sub">歷屆出題率最高的單句配對，看到題幹秒鎖正解</p>
            </div>
          </div>
          <div class="quick-match-grid">
            ${pe.quickMatch.map((qm) => `
              <div class="quick-match-card">
                <div class="qm-q">${esc(qm.q)}</div>
                <div class="qm-a">${esc(qm.a)}</div>
              </div>
            `).join("")}
          </div>
        ` : ""}
      `;
    } else if (state.studyTab === "flashcards") {
      const modeSwitchHtml = `
        <div style="display:flex;justify-content:center;gap:8px;margin-bottom:18px;flex-wrap:wrap;">
          <button class="pill-btn ${state.fcMode === "cards" ? "active" : ""}" data-action="fc-mode" data-arg="cards">🃏 36 張翻轉閃卡</button>
          <button class="pill-btn ${state.fcMode === "blitz" ? "active" : ""}" data-action="fc-mode" data-arg="blitz">⚡ 60 秒快問快答（主管機關・英文縮寫）</button>
        </div>
      `;

      if (state.fcMode === "blitz") {
        const bz = state.blitz;
        if (!bz) {
          box.innerHTML = modeSwitchHtml + `
            <div class="flashcard-stage" style="text-align:center;">
              <div style="font-size:12.5px;font-weight:700;color:var(--brand-2);letter-spacing:0.06em;margin-bottom:6px;">60-SECOND BLITZ DRILL</div>
              <h3 style="font-family:var(--font-serif);font-size:22px;margin:0 0 8px;">⚡ 60 秒快問快答挑戰（4 選 1 秒殺訓練）</h3>
              <p style="font-size:14px;color:var(--ink-2);margin:0 0 20px;line-height:1.6;">碎片時間 1 分鐘把最愛考的「主管機關」與「30 個英文縮寫」刷到反射作答！</p>
              <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
                <button class="btn btn-primary" data-action="start-blitz" data-arg="mixed">🔥 綜合極速挑戰（10 題 / 60 秒）</button>
                <button class="btn btn-amber" data-action="start-blitz" data-arg="orgs">🏛 主管機關專攻（10 題 / 60 秒）</button>
                <button class="btn btn-secondary" data-action="start-blitz" data-arg="acronyms">🔤 英文縮寫專攻（10 題 / 60 秒）</button>
              </div>
            </div>
          `;
        } else if (bz.done) {
          const pct = bz.items.length ? Math.round((bz.okCount / bz.items.length) * 100) : 0;
          const missed = bz.items.filter((it) => it.picked !== it.ansIdx);
          box.innerHTML = modeSwitchHtml + `
            <div class="flashcard-stage">
              <div style="text-align:center;margin-bottom:18px;">
                <span class="tag ${pct >= 80 ? "tag-ch" : "tag-hot"}" style="margin-bottom:8px;">${bz.timeUp ? "⏱ 時間到！" : "🏁 挑戰完成！"}</span>
                <h3 style="font-family:var(--font-serif);font-size:24px;margin:4px 0;">答對 ${bz.okCount} / ${bz.items.length} 題（${pct}%）</h3>
                <p style="font-size:13.5px;color:var(--ink-2);margin:4px 0 14px;">最高連對：<strong>${bz.maxStreak} 題</strong> · 用時：<strong>${60 - bz.secondsLeft} 秒</strong></p>
                <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-primary" data-action="start-blitz" data-arg="${esc(bz.pool)}">🔁 再挑戰一回</button>
                  <button class="btn btn-secondary" data-action="fc-mode" data-arg="blitz">更換題型</button>
                  <button class="btn btn-ghost" data-action="open-study-tab" data-arg="tables">📊 回去看對照表</button>
                </div>
              </div>
              ${missed.length ? `
                <div style="border-top:1px solid var(--border);padding-top:14px;">
                  <div style="font-weight:700;font-size:14px;color:var(--err);margin-bottom:10px;">📌 本回答錯／未答題目速記（${missed.length} 題）：</div>
                  <div style="display:flex;flex-direction:column;gap:8px;">
                    ${missed.map((it) => `
                      <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:8px;padding:10px 13px;font-size:13.5px;">
                        <div style="font-weight:700;color:var(--ink);">${esc(it.prompt)}</div>
                        <div style="color:var(--ok);margin-top:3px;">✓ 正解：${esc(it.opts[it.ansIdx])}</div>
                      </div>
                    `).join("")}
                  </div>
                </div>
              ` : `<div class="tip-callout" style="margin:0;text-align:center;">🎉 全數答對！這組考點已經內化成反射動作了！</div>`}
            </div>
          `;
        } else {
          const item = bz.items[bz.idx];
          const answered = item.picked !== null;
          box.innerHTML = modeSwitchHtml + `
            <div class="flashcard-stage">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="tag tag-ch">${esc(item.cat)}</span>
                  <strong style="font-size:14.5px;font-variant-numeric:tabular-nums;">第 ${bz.idx + 1} / ${bz.items.length} 題</strong>
                  ${bz.streak >= 2 ? `<span class="tag tag-hot">🔥 連對 ${bz.streak}</span>` : ""}
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <span id="blitzTimer" class="quiz-timer ${bz.secondsLeft <= 15 ? "warn" : ""}">⏱ ${formatTime(bz.secondsLeft)}</span>
                  <button class="btn btn-ghost btn-sm" data-action="fc-mode" data-arg="blitz">結束</button>
                </div>
              </div>
              <div style="background:var(--surface-tint);border:1px solid var(--border);border-radius:var(--radius-md);padding:18px 20px;margin-bottom:14px;">
                <div style="font-size:12.5px;color:var(--ink-3);margin-bottom:4px;">${esc(item.sub)}</div>
                <div style="font-size:18px;font-weight:700;color:var(--ink);line-height:1.5;">${esc(item.prompt)}</div>
              </div>
              <div class="opt-list">
                ${item.opts.map((o, oi) => {
                  let cls = "opt-btn";
                  if (answered) {
                    if (oi === item.ansIdx) cls += " correct";
                    else if (oi === item.picked) cls += " wrong";
                  }
                  return `
                    <button class="${cls}" data-action="blitz-pick" data-i="${oi}" ${answered ? "disabled" : ""}>
                      <span class="opt-key">${LETTERS[oi]}</span>
                      <span class="opt-text">${esc(o)}</span>
                    </button>
                  `;
                }).join("")}
              </div>
              ${answered ? `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;gap:10px;flex-wrap:wrap;">
                  <span style="font-size:14px;font-weight:700;color:${item.picked === item.ansIdx ? "var(--ok)" : "var(--err)"};">
                    ${item.picked === item.ansIdx ? "✓ 答對！反應超快！" : `✗ 答錯！正解為 (${LETTERS[item.ansIdx]}) ${esc(item.opts[item.ansIdx])}`}
                  </span>
                  <button class="btn btn-primary btn-sm" data-action="blitz-next">${bz.idx >= bz.items.length - 1 ? "查看成績 →" : "下一題 →"}</button>
                </div>
              ` : ""}
            </div>
          `;
        }
      } else {
        const totalFc = pe.flashcards.length;
        const doneFc = Object.keys(prog.fcDone).length;
        const realIdx = state.fcOrder[state.fcIndex];
        const card = pe.flashcards[realIdx];
        const isDone = !!prog.fcDone[realIdx];
        box.innerHTML = modeSwitchHtml + `
          <div class="flashcard-stage">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
              <div>
                <strong style="font-size:16px;">🃏 考前翻轉閃卡</strong>
                <span style="font-size:13px;color:var(--ink-3);margin-left:8px;">第 ${state.fcIndex + 1} / ${totalFc} 張 · 已熟記 ${doneFc}/${totalFc}</span>
              </div>
              <div style="display:flex;gap:6px;">
                <button class="btn btn-ghost btn-sm" data-action="fc-shuffle">🔀 隨機洗牌</button>
                <button class="btn btn-ghost btn-sm" data-action="fc-reset">重置熟記</button>
              </div>
            </div>
            <div class="flashcard-box ${state.fcFlipped ? "fc-box-back" : ""}" data-action="fc-flip">
              <div class="fc-side-tag">${esc(card.cat)} · ${state.fcFlipped ? "✓ 解答與關鍵重點（點擊翻回題目）" : "❓ 考前快問（點擊翻看答案）"}</div>
              <div class="fc-text">${esc(state.fcFlipped ? card.back : card.front)}</div>
            </div>
            <div class="fc-controls">
              <button class="btn btn-secondary" data-action="fc-prev">← 上一張</button>
              <button class="btn ${isDone ? "btn-primary" : "btn-amber"}" data-action="fc-toggle-done" data-idx="${realIdx}">
                ${isDone ? "✓ 已標記熟記" : "☆ 標記為已熟記"}
              </button>
              <button class="btn btn-secondary" data-action="fc-next">下一張 →</button>
            </div>
          </div>
        `;
      }
    } else {
      // Chapter study guide (ch1..ch4)
      const ch = STUDY.chapters.find((c) => c.id === state.studyTab) || STUDY.chapters[0];
      const chIdx = CH_IDS.indexOf(ch.id);
      box.innerHTML = `
        <div class="study-card" style="margin-bottom:18px;background:var(--surface-tint);border-color:var(--brand-2);">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
            <div>
              <div style="font-size:12.5px;font-weight:700;color:var(--brand);margin-bottom:3px;">第${ch.num}章 · 官方命題配重 ${esc(ch.weight)}</div>
              <h2 style="font-family:var(--font-serif);margin:0 0 4px;font-size:22px;">${esc(ch.title)}</h2>
              <div style="font-size:14px;color:var(--ink-2);">${esc(ch.subtitle)}</div>
            </div>
            <button class="btn btn-primary" data-action="practice-ch" data-ch="${chIdx}">立即刷本主題模擬題 →</button>
          </div>
        </div>
        ${ch.sections.map((sec) => {
          const done = !!prog.studiedSec[sec.id];
          return `
            <section class="chapter-block">
              <div class="chapter-block-head">
                <div>
                  <span class="tag tag-hot" style="margin-bottom:6px;">${esc(sec.freq)}</span>
                  <h3 style="font-family:var(--font-serif);font-size:18px;margin:4px 0 0;">${esc(sec.title)}</h3>
                </div>
                <button class="check-toggle ${done ? "done" : ""}" data-action="toggle-sec" data-sec="${sec.id}">
                  ${done ? "✓ 已讀完" : "○ 標記已讀"}
                </button>
              </div>
              ${sec.timeline ? renderTimelineHtml(sec.timeline) : ""}
              ${sec.cards ? renderConceptCardsHtml(sec.cards) : ""}
              ${sec.bullets ? `<ul class="study-list">${sec.bullets.map((b) => `<li>${b}</li>`).join("")}</ul>` : ""}
              ${(sec.table && !sec.timeline) ? renderTableHtml(sec.table) : ""}
              ${sec.table2 ? renderTableHtml(sec.table2) : ""}
              ${sec.tip ? `<div class="tip-callout"><strong>💡 考場記憶提示：</strong>${esc(sec.tip)}</div>` : ""}
            </section>
          `;
        }).join("")}
      `;
    }
  }

  // ==================== VIEW 3: PRACTICE LOBBY & QUIZ ENGINE ====================
  function clearQuizTimer() {
    if (state.quiz && state.quiz.timerId) {
      clearInterval(state.quiz.timerId);
      state.quiz.timerId = null;
    }
  }

  function pruneBankQueryProgress(maxCount = 5) {
    if (!prog.quizResume) return;
    const qKeys = Object.keys(prog.quizResume).filter((k) => k.indexOf("bank:q:") === 0);
    if (qKeys.length <= maxCount) return;
    qKeys.sort((a, b) => ((prog.quizResume[b] && prog.quizResume[b].ts) || 0) - ((prog.quizResume[a] && prog.quizResume[a].ts) || 0));
    qKeys.slice(maxCount).forEach((oldKey) => {
      delete prog.quizResume[oldKey];
      if (prog.quizPicks && prog.quizPicks[oldKey]) delete prog.quizPicks[oldKey];
    });
  }

  function startMockCountdown() {
    clearQuizTimer();
    const qz = state.quiz;
    if (!qz || qz.mode !== "mock" || qz.submitted) return;
    qz.timerId = setInterval(() => {
      if (!state.quiz || state.quiz !== qz || qz.submitted) { clearQuizTimer(); return; }
      qz.secondsLeft = Math.max(0, qz.secondsLeft - 1);
      qz.elapsed++;
      const tEl = $("#quizTimer");
      if (tEl) {
        tEl.textContent = `⏱ ${formatTime(qz.secondsLeft)}`;
        tEl.classList.toggle("warn", qz.secondsLeft <= 600);
      }
      if (qz.secondsLeft === 0) submitMockExam(true);
    }, 1000);
  }

  function saveLastActiveQuiz(skipSave = false) {
    const qz = state.quiz;
    if (!qz || !Array.isArray(qz.items) || !qz.items.length) return;
    if (qz.mode === "mock" && qz.submitted) {
      prog.lastActiveQuiz = null;
      if (!skipSave) saveProgress();
      renderResumeQuizDock();
      return;
    }
    const idSet = new Set(qz.items.map((q) => q.id));
    let answeredCount = 0;
    const picksObj = qz.picks || {};
    Object.keys(picksObj).forEach((qid) => {
      if (idSet.has(qid) && picksObj[qid]) answeredCount++;
    });
    const totalCount = qz.items.length;
    if (qz.mode === "practice" && answeredCount >= totalCount) {
      prog.lastActiveQuiz = null;
      if (!skipSave) saveProgress();
      renderResumeQuizDock();
      return;
    }
    prog.lastActiveQuiz = {
      mode: qz.mode,
      title: qz.title,
      sessionId: qz.sessionId || null,
      quizKey: qz.quizKey || null,
      allowSkipMastered: !!qz.allowSkipMastered,
      itemIds: qz.items.map((q) => q.id),
      idx: qz.idx,
      picks: (qz.mode === "mock" || !qz.quizKey) ? Object.assign({}, picksObj) : null,
      secondsLeft: qz.mode === "mock" ? qz.secondsLeft : null,
      elapsed: qz.mode === "mock" ? qz.elapsed : 0,
      answeredCount,
      totalCount,
      updatedAt: Date.now()
    };
    if (!skipSave) saveProgress();
    renderResumeQuizDock();
  }

  function renderResumeQuizDock() {
    const dock = $("#resumeQuizDock");
    if (!dock) return;
    const saved = prog.lastActiveQuiz;
    const inActiveQuiz = state.view === "practice" && !!state.quiz;
    const isCompletedPractice = saved && saved.mode === "practice" && saved.totalCount > 0 && saved.answeredCount >= saved.totalCount;
    if (!saved || !Array.isArray(saved.itemIds) || !saved.itemIds.length || inActiveQuiz || isCompletedPractice) {
      dock.style.display = "none";
      return;
    }
    const isMock = saved.mode === "mock";
    const ansCnt = Number(saved.answeredCount) || 0;
    const totCnt = Number(saved.totalCount) || saved.itemIds.length;
    const shortTitle = String(saved.title || "未完成測驗").replace(/（[^）]*）$/, "");
    const topLabel = isMock ? "⏱ 模擬續考" : "▶ 繼續答題";
    const metaLabel = isMock
      ? `${ansCnt}/${totCnt} 題 · 剩 ${formatTime(Math.max(0, Number(saved.secondsLeft) || 0))}`
      : `${ansCnt}/${totCnt} 題 · ${shortTitle}`;
    const tuckArrow = state.resumeDockTucked ? "◀" : "›";
    const tuckTitle = state.resumeDockTucked ? "展開未完成測驗捷徑" : "收合至螢幕右側邊緣";

    dock.classList.toggle("is-mock", isMock);
    dock.classList.toggle("is-tucked", !!state.resumeDockTucked);
    dock.style.display = "flex";
    dock.innerHTML = `
      <button type="button" class="resume-dock-tuck" data-action="toggle-resume-dock-tuck" title="${esc(tuckTitle)}" aria-label="${esc(tuckTitle)}">
        <span class="resume-dock-dot" aria-hidden="true"></span>
        <span>${tuckArrow}</span>
      </button>
      <div class="resume-dock-body">
        <button type="button" class="resume-dock-main" data-action="resume-active-quiz" title="點擊回到：${esc(saved.title || "未完成測驗")}">
          <span class="resume-dock-top">${topLabel}</span>
          <span class="resume-dock-meta">${esc(metaLabel)}</span>
        </button>
        <button type="button" class="resume-dock-dismiss" data-action="dismiss-resume-dock" title="關閉未完成測驗提醒" aria-label="關閉未完成測驗提醒">✕</button>
      </div>
    `;
  }

  function resumeLastActiveQuiz() {
    if (state.quiz) {
      state.resumeDockTucked = false;
      switchView("practice");
      requestAnimationFrame(() => scrollToCard("#quizWorkspace .question-card"));
      return;
    }
    const saved = prog.lastActiveQuiz;
    if (!saved || !Array.isArray(saved.itemIds) || !saved.itemIds.length) {
      renderResumeQuizDock();
      return;
    }
    const items = saved.itemIds.map((id) => DB.byId.get(id)).filter(Boolean);
    if (!items.length) {
      prog.lastActiveQuiz = null;
      saveProgress();
      renderResumeQuizDock();
      return;
    }
    clearQuizTimer();
    const picks = {};
    if (saved.mode === "practice" && saved.quizKey) {
      const savedMap = (prog.quizPicks && prog.quizPicks[saved.quizKey]) || {};
      items.forEach((q) => {
        if (savedMap[q.id]) picks[q.id] = savedMap[q.id];
      });
    } else if (saved.picks && typeof saved.picks === "object") {
      items.forEach((q) => {
        if (saved.picks[q.id]) picks[q.id] = saved.picks[q.id];
      });
    }
    const restored = {
      title: saved.title || (saved.mode === "mock" ? "全真模擬考" : "題庫練習"),
      mode: saved.mode === "mock" ? "mock" : "practice",
      sessionId: saved.sessionId || null,
      quizKey: saved.quizKey || null,
      items,
      allowSkipMastered: saved.mode === "practice" && !!saved.allowSkipMastered,
      idx: 0,
      picks,
      submitted: false,
      secondsLeft: saved.mode === "mock" ? Math.max(1, Number(saved.secondsLeft) || 90 * 60) : 90 * 60,
      elapsed: saved.mode === "mock" ? (Number(saved.elapsed) || 0) : 0,
      timerId: null,
      reviewFilter: "all"
    };
    const visible = getActiveQuizItems(restored);
    const savedIdx = Number(saved.idx);
    if (Number.isFinite(savedIdx) && savedIdx >= 0 && savedIdx < visible.length) {
      restored.idx = savedIdx;
    } else if (visible.length) {
      const firstUnans = visible.findIndex((q) => !picks[q.id]);
      restored.idx = firstUnans !== -1 ? firstUnans : 0;
    }
    state.quiz = restored;
    state.resumeDockTucked = false;
    if (restored.mode === "mock") {
      startMockCountdown();
    }
    switchView("practice");
    requestAnimationFrame(() => scrollToCard("#quizWorkspace .question-card"));
  }

  function saveQuizResume() {
    const qz = state.quiz;
    if (!qz) return;
    if (qz.mode === "practice" && qz.quizKey) {
      if (!prog.quizResume) prog.quizResume = {};
      prog.quizResume[qz.quizKey] = { idx: qz.idx, ts: Date.now() };
      if (qz.quizKey.indexOf("bank:q:") === 0) {
        pruneBankQueryProgress(5);
      }
    }
    saveLastActiveQuiz(true);
    saveProgress();
  }

  function getActiveQuizItems(qz) {
    if (!qz) return [];
    if (qz.mode === "mock" && qz.submitted && qz.reviewFilter === "wrong") {
      return qz.items.filter((q) => !qz.picks[q.id] || !isAnswerCorrect(q, qz.picks[q.id]));
    }
    if (qz.mode === "practice" && qz.allowSkipMastered && prog.skipMastered) {
      return qz.items.filter((q) => {
        if (qz.picks[q.id]) return true;
        const rec = getEffectiveAnswered(q);
        return !(rec && rec.ok);
      });
    }
    return qz.items;
  }

  function startQuiz({ title, mode, items, sessionId = null, quizKey = null, fresh = false, skipDedupe = false, timeLimitMin = 75, isDualMock = false }) {
    clearQuizTimer();
    registerDynamicQuestions(items || []);
    const dedupedItems = (mode === "practice" && !skipDedupe) ? dedupeQuestions(items || []) : (items || []);
    if (!dedupedItems.length) {
      alert("目前篩選條件下沒有題目！");
      return;
    }
    const picks = {};
    const allowSkipMastered = mode === "practice" && !fresh && !dedupedItems.some((q) => q.isGenerated);

    if (mode === "practice" && !fresh && quizKey) {
      const savedMap = (prog.quizPicks && prog.quizPicks[quizKey]) || {};
      dedupedItems.forEach((q) => {
        if (savedMap[q.id]) picks[q.id] = savedMap[q.id];
      });
    }

    const tempQuiz = {
      title, mode, sessionId, quizKey, items: dedupedItems, allowSkipMastered,
      isDualMock: Boolean(isDualMock),
      idx: 0, picks, submitted: false,
      secondsLeft: Math.max(5, Number(timeLimitMin) || 75) * 60, elapsed: 0, timerId: null, reviewFilter: "all"
    };

    if (mode === "practice" && !fresh) {
      const visible = getActiveQuizItems(tempQuiz);
      const savedIdx = quizKey && prog.quizResume && prog.quizResume[quizKey] ? Number(prog.quizResume[quizKey].idx) : -1;
      if (savedIdx >= 0 && savedIdx < visible.length && !picks[visible[savedIdx].id]) {
        tempQuiz.idx = savedIdx;
      } else {
        const firstUnanswered = visible.findIndex((q) => !picks[q.id]);
        if (firstUnanswered !== -1) {
          tempQuiz.idx = firstUnanswered;
        } else if (savedIdx >= 0 && savedIdx < visible.length) {
          tempQuiz.idx = savedIdx;
        }
      }
    }

    state.quiz = tempQuiz;
    state.resumeDockTucked = false;
    saveQuizResume();
    if (mode === "mock") {
      startMockCountdown();
    }
    trackEvent("quiz_start", {
      quiz_mode: mode,
      quiz_title: title,
      question_count: dedupedItems.length,
      session_id: sessionId || quizKey || "custom",
      resumed: tempQuiz.idx > 0
    });
    switchView("practice");
  }

  function getMissionMeta(arg) {
    if (arg === "ch1-25") {
      const items = dedupeQuestions(DB.questions.filter((q) => q.chIdx === 0)).slice(0, 25);
      return { quizKey: "mission:ch1-25", title: `第 1 關｜L111 極端氣候與 COP 精選（${items.length} 題）`, items };
    }
    if (arg === "ch2-30") {
      const items = dedupeQuestions(DB.questions.filter((q) => q.chIdx === 1)).slice(0, 30);
      return { quizKey: "mission:ch2-30", title: `第 2 關｜L112 倡議・CBAM・碳中和精選（${items.length} 題）`, items };
    }
    if (arg === "ch3-30") {
      const items = dedupeQuestions(DB.questions.filter((q) => q.chIdx === 2)).slice(0, 30);
      return { quizKey: "mission:ch3-30", title: `第 3 關｜L121 ISO 14064-1 碳盤查精選（${items.length} 題）`, items };
    }
    if (arg === "ch4-30") {
      const items = dedupeQuestions(DB.questions.filter((q) => q.chIdx === 3)).slice(0, 30);
      return { quizKey: "mission:ch4-30", title: `第 4 關｜L122 ISO 14067 碳足跡與 LCA 精選（${items.length} 題）`, items };
    }
    if (arg === "samples-all") {
      const items = DB.questions.filter((q) => q.sessionType === "sample");
      return { quizKey: "mission:samples-all", title: `官方參考樣題＆三份公版教材精選（${items.length} 題）`, items };
    }
    return null;
  }

  function launchMissionQuiz(arg) {
    const meta = getMissionMeta(arg);
    if (!meta) return;
    startQuiz({ title: meta.title, mode: "practice", items: meta.items, quizKey: meta.quizKey });
  }

  function scrollToCard(selector) {
    const el = $(selector) || $("#quizWorkspace");
    if (!el) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const header = $(".topbar");
    const offset = (header ? header.offsetHeight : 0) + 10;
    const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);
    window.scrollTo({ top: y, behavior: "smooth" });
  }

  function submitMockExam(auto = false) {
    const qz = state.quiz;
    if (!qz || qz.submitted) return;
    const unanswered = qz.items.filter((q) => !qz.picks[q.id]).length;
    if (!auto && unanswered > 0) {
      if (!confirm(`還有 ${unanswered} 題尚未作答，確定要現在交卷並計分嗎？`)) return;
    }
    clearQuizTimer();
    qz.submitted = true;
    let correctCnt = 0;
    qz.items.forEach((q) => {
      const pick = qz.picks[q.id];
      const ok = pick ? isAnswerCorrect(q, pick) : false;
      if (ok) correctCnt++;
      if (pick) {
        prog.answered[q.id] = { pick, ok, ts: Date.now() };
        if (!ok) prog.mistakes[q.id] = true;
      }
    });
    const score = Math.round((correctCnt / qz.items.length) * 100);
    if (qz.isDualMock) {
      const l11Items = qz.items.filter((q) => q.subject === "L11");
      const l12Items = qz.items.filter((q) => q.subject === "L12");
      const l11Ok = l11Items.filter((q) => qz.picks[q.id] && isAnswerCorrect(q, qz.picks[q.id])).length;
      const l12Ok = l12Items.filter((q) => qz.picks[q.id] && isAnswerCorrect(q, qz.picks[q.id])).length;
      const l11Score = l11Items.length ? Math.round((l11Ok / l11Items.length) * 100) : 0;
      const l12Score = l12Items.length ? Math.round((l12Ok / l12Items.length) * 100) : 0;
      const avgScore = Math.round((l11Score + l12Score) / 2);
      qz.dualResult = {
        l11Ok, l11Total: l11Items.length, l11Score,
        l12Ok, l12Total: l12Items.length, l12Score,
        avgScore,
        certified: avgScore >= 70 && l11Score >= 60 && l12Score >= 60
      };
    }
    if (qz.sessionId) {
      const prev = prog.bestMock[qz.sessionId];
      if (prev === undefined || score > prev) prog.bestMock[qz.sessionId] = score;
    }
    if (!Array.isArray(prog.mockRecords)) prog.mockRecords = [];
    prog.mockRecords.push({
      title: qz.title,
      score: qz.dualResult ? qz.dualResult.avgScore : score,
      ts: Date.now()
    });
    prog.lastActiveQuiz = null;
    saveProgress();
    renderResumeQuizDock();
    trackEvent("mock_exam_submit", {
      session_id: qz.sessionId || "random_mock",
      quiz_title: qz.title,
      score,
      passed: score >= 70,
      correct_count: correctCnt,
      total_count: qz.items.length,
      elapsed_sec: qz.elapsed
    });
    renderPractice();
    requestAnimationFrame(() => scrollToCard("#quizWorkspace .report-card"));
  }

  function clearBlitzTimer() {
    if (state.blitz && state.blitz.timerId) {
      clearInterval(state.blitz.timerId);
      state.blitz.timerId = null;
    }
  }

  function startBlitz(pool) {
    clearBlitzTimer();
    const pe = STUDY.preExam;
    const orgItems = pe.orgs.map((o) => ({
      cat: "🏛 主管機關配對",
      sub: "請問以下政策／規範對應的主管機關或制定組織為何？",
      prompt: o.item,
      correct: o.org,
      distractorPool: pe.orgs.map((x) => x.org)
    }));
    const acrItems = (pe.acronyms || []).map((a) => ({
      cat: "🔤 英文縮寫速配",
      sub: `英文全名：${a.full}`,
      prompt: `「${a.abbr}」代表下列哪一項永續規範或倡議？`,
      correct: a.desc,
      distractorPool: (pe.acronyms || []).map((x) => x.desc)
    }));

    let source = [];
    if (pool === "orgs") source = shuffleArray(orgItems).slice(0, 10);
    else if (pool === "acronyms") source = shuffleArray(acrItems).slice(0, 10);
    else source = shuffleArray([...shuffleArray(orgItems).slice(0, 5), ...shuffleArray(acrItems).slice(0, 5)]);

    const items = source.map((raw) => {
      const others = shuffleArray([...new Set(raw.distractorPool.filter((v) => v !== raw.correct))]).slice(0, 3);
      const opts = shuffleArray([raw.correct, ...others]);
      return {
        cat: raw.cat,
        sub: raw.sub,
        prompt: raw.prompt,
        opts,
        ansIdx: opts.indexOf(raw.correct),
        picked: null
      };
    });

    state.fcMode = "blitz";
    state.blitz = {
      pool,
      items,
      idx: 0,
      okCount: 0,
      streak: 0,
      maxStreak: 0,
      secondsLeft: 60,
      done: false,
      timeUp: false,
      timerId: null
    };
    trackEvent("blitz_start", { pool, question_count: items.length });
    state.blitz.timerId = setInterval(() => {
      if (!state.blitz || state.blitz.done) { clearBlitzTimer(); return; }
      state.blitz.secondsLeft = Math.max(0, state.blitz.secondsLeft - 1);
      const el = $("#blitzTimer");
      if (el) {
        el.textContent = `⏱ ${formatTime(state.blitz.secondsLeft)}`;
        el.classList.toggle("warn", state.blitz.secondsLeft <= 15);
      }
      if (state.blitz.secondsLeft <= 0) {
        clearBlitzTimer();
        state.blitz.done = true;
        state.blitz.timeUp = true;
        trackEvent("blitz_complete", {
          pool: state.blitz.pool,
          score_pct: Math.round((state.blitz.okCount / state.blitz.items.length) * 100),
          ok_count: state.blitz.okCount,
          total_count: state.blitz.items.length,
          max_streak: state.blitz.maxStreak,
          time_up: true
        });
        renderStudy();
      }
    }, 1000);
    renderStudy();
  }

  function getWeakestChapterInfo() {
    const stats = CH_IDS.map((chId, idx) => {
      const qs = dedupeQuestions(DB.questions.filter((q) => q.chIdx === idx));
      const done = qs.filter((q) => !!getEffectiveAnswered(q));
      const ok = done.filter((q) => getEffectiveAnswered(q).ok);
      const mis = qs.filter((q) => isEffectiveMistake(q));
      const acc = done.length ? Math.round((ok.length / done.length) * 100) : null;
      return { chId, idx, num: STUDY.chapters[idx].num, name: CH_NAMES[idx], total: qs.length, doneCount: done.length, acc, misCount: mis.length };
    });
    const attempted = stats.filter((s) => s.doneCount > 0);
    if (!attempted.length) {
      return { hasHistory: false, target: stats[0], stats };
    }
    attempted.sort((a, b) => (a.acc - b.acc) || (b.misCount - a.misCount));
    return { hasHistory: true, target: attempted[0], stats };
  }

  function startWeakestDrill() {
    const info = getWeakestChapterInfo();
    if (!info.hasHistory) {
      const items = [];
      for (let c = 0; c < 4; c++) {
        items.push(...shuffleArray(HIGH_FREQ_QS.filter((q) => q.chIdx === c)).slice(0, 5));
      }
      startQuiz({ title: "🎯 弱科診斷測驗（四大章節高頻各 5 題）", mode: "practice", items: dedupeQuestions(shuffleArray(items)), fresh: true });
      return;
    }
    const t = info.target;
    const chQs = dedupeQuestions(DB.questions.filter((q) => q.chIdx === t.idx));
    const p1 = shuffleArray(chQs.filter((q) => isEffectiveMistake(q)));
    const p2 = shuffleArray(chQs.filter((q) => !isEffectiveMistake(q) && getEffectiveAnswered(q) && !getEffectiveAnswered(q).ok));
    const p3 = shuffleArray(chQs.filter((q) => !getEffectiveAnswered(q) && q.freq >= 2));
    const p4 = shuffleArray(chQs.filter((q) => !getEffectiveAnswered(q) && q.freq < 2));
    const p5 = shuffleArray(chQs.filter((q) => getEffectiveAnswered(q) && getEffectiveAnswered(q).ok));
    const combined = [...p1, ...p2, ...p3, ...p4, ...p5];
    const seen = new Set();
    const picked = [];
    for (const q of combined) {
      if (!seen.has(q.dedupeKey)) {
        seen.add(q.dedupeKey);
        picked.push(q);
        if (picked.length >= 20) break;
      }
    }
    startQuiz({
      title: `🎯 最弱章節補強：第${t.num}章 ${t.name}（目前 ${t.acc}%）`,
      mode: "practice",
      items: picked,
      fresh: true
    });
  }

  function renderAiGenPanel() {
    const panel = $("#aiGenPanel");
    if (!panel) return;
    if (!state.aiGenOpen) {
      panel.style.display = "none";
      return;
    }
    panel.style.display = "block";
    const userKey = getUserByokKey();
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <strong style="font-size:14.5px;color:var(--ink);">🤖 AI 依官方簡章與三份公版簡報即時生成模擬考題</strong>
        <button type="button" class="btn btn-ghost btn-sm" data-action="toggle-ai-gen-panel">收合 ▴</button>
      </div>
      <p style="margin:6px 0 0;font-size:13px;color:var(--ink-2);">
        AI 會檢索本站對應單元的簡章評鑑細目與公版教材重點，現場撰寫全新高仿真單選題（含 4 選項、標準答案與詳解），生成後立即進入測驗介面作答！
      </p>
      <div class="ai-gen-controls">
        <select id="aiGenTopicSel" class="select-input" aria-label="選擇命題主題">
          <option value="L111" ${state.aiGenTopic === "L111" ? "selected" : ""}>考科一 L111｜COP 歷程・能源治理・淨零名詞</option>
          <option value="L112" ${state.aiGenTopic === "L112" ? "selected" : ""}>考科一 L112｜國際倡議・CBAM・碳交易・ISO 14068-1</option>
          <option value="L121" ${state.aiGenTopic === "L121" ? "selected" : ""}>考科二 L121｜ISO 14064-1 組織盤查・邊界・量化計算</option>
          <option value="L122" ${state.aiGenTopic === "L122" ? "selected" : ""}>考科二 L122｜ISO 14067 產品碳足跡・PCR・LCA</option>
          <option value="MIX" ${state.aiGenTopic === "MIX" ? "selected" : ""}>綜合 L11＋L12｜跨科高頻情境混題</option>
        </select>
        <select id="aiGenCountSel" class="select-input" aria-label="生成題數">
          <option value="3" ${Number(state.aiGenCount) === 3 ? "selected" : ""}>生成 3 題（快速練手感）</option>
          <option value="5" ${Number(state.aiGenCount) === 5 ? "selected" : ""}>生成 5 題（標準隨堂測驗）</option>
        </select>
        <select id="aiGenDiffSel" class="select-input" aria-label="命題風格">
          <option value="scenario" ${state.aiGenDifficulty === "scenario" ? "selected" : ""}>實務情境應用題（最貼近 115 真題）</option>
          <option value="trap" ${state.aiGenDifficulty === "trap" ? "selected" : ""}>高頻法規與數字陷阱題</option>
          <option value="calc" ${state.aiGenDifficulty === "calc" ? "selected" : ""}>含碳排／碳足跡算式題</option>
        </select>
        <button type="button" class="btn btn-primary btn-sm" data-action="run-ai-generate" ${state.aiGenLoading ? "disabled" : ""}>
          ${state.aiGenLoading ? "⏳ AI 正在依公版教材命題中…" : "✨ 立即生成並開始測驗"}
        </button>
      </div>
      ${state.aiGenError ? `<div class="ai-gen-status err">⚠️ ${esc(state.aiGenError)}</div>` : ""}
      <div class="ai-gen-status">
        ${userKey
          ? `🔑 目前已啟用您的個人 Gemini Key（直連 Google，不限站方配額）。`
          : `💡 若站方免費 AI 額度尚未啟用或用完，您可在下方開啟「🔑 使用自己的 Gemini API Key」（免費層即可用，僅暫存於目前分頁）。`}
      </div>
      ${renderByokSection("aigen", "panel")}
    `;
  }

  function renderPractice() {
    const qWrap = $("#quizWorkspace");
    const lobby = $("#practiceLobby");
    syncUpdateBannerVisibility();

    if (state.quiz) {
      qWrap.style.display = "block";
      lobby.style.display = "none";
      renderActiveQuiz();
      return;
    }

    qWrap.style.display = "none";
    lobby.style.display = "block";

    renderAiGenPanel();

    const mistakeCount = getUniqueMistakeCount();
    const starCount = Object.keys(prog.stars).length;
    const mEl = $("#metaMistakes");
    if (mEl) mEl.textContent = `錯題 ${mistakeCount} 題 · 收藏 ${starCount} 題`;

    const wkBtn = $("#weakestDrillBtn");
    if (wkBtn) {
      const wk = getWeakestChapterInfo();
      wkBtn.textContent = wk.hasHistory
        ? `🎯 補強最弱：${CH_CODES[wk.target.idx]} (${wk.target.acc}%)`
        : "🎯 弱科診斷測驗 (20題)";
    }

    $("#chapterStrip").innerHTML = CH_IDS.map((chId, idx) => {
      const qs = dedupeQuestions(DB.questions.filter((q) => q.chIdx === idx));
      const done = qs.filter((q) => !!getEffectiveAnswered(q));
      const ok = done.filter((q) => getEffectiveAnswered(q).ok);
      const chAcc = done.length ? `${Math.round((ok.length / done.length) * 100)}% 正確率` : "尚未練習";
      const btnLbl = done.length > 0 && done.length < qs.length ? `繼續刷 (${done.length}/${qs.length})` : "刷本主題題";
      const subjCls = CH_SUBJECTS[idx] === "L11" ? "subj-badge-l11" : "subj-badge-l12";
      return `
        <div class="ch-card">
          <div class="ch-card-head">
            <span class="subj-badge ${subjCls}">${CH_SUBJECTS[idx]} · ${CH_CODES[idx]}</span>
            <span class="ch-count">${qs.length} 題精選</span>
          </div>
          <div class="ch-title">${esc(CH_NAMES[idx])}</div>
          <div class="ch-acc">已答 ${done.length} 題 · ${chAcc}</div>
          <div style="display:flex;gap:6px;margin-top:4px;">
            <button class="btn btn-primary btn-sm" style="flex:1" data-action="practice-ch" data-ch="${idx}">${esc(btnLbl)}</button>
            <button class="btn btn-ghost btn-sm" data-action="open-study-tab" data-arg="${chId}">看重點</button>
          </div>
        </div>
      `;
    }).join("");

    const filteredSessions = DB.sessions.filter((s) => {
      if (state.yearFilter === "all") return true;
      return s.type === state.yearFilter;
    });

    $("#sessionGrid").innerHTML = filteredSessions.map((s) => {
      const qs = DB.questions.filter((q) => q.session === s.id);
      const total = qs.length;
      const done = qs.filter((q) => !!getEffectiveAnswered(q)).length;
      const donePct = total ? Math.round((done / total) * 100) : 0;
      const best = prog.bestMock[s.id];
      const subjCls = s.subject === "L11" ? "subj-badge-l11" : "subj-badge-l12";
      const typeLabel = s.type === "sim" ? "高仿真模擬" : (s.type === "sample" ? "官方公版樣題" : "官方真題參考");
      const mockMin = total >= 45 ? 75 : Math.max(25, Math.round(total * 1.5));
      return `
        <div class="session-card">
          <div class="session-top">
            <div class="session-title" style="font-size:15.5px;">${esc(s.title || s.id)}</div>
            <span class="subj-badge ${subjCls}">${esc(s.subject)}</span>
          </div>
          <div class="session-info">
            <span>🏷️ ${esc(typeLabel)}</span>
            <span>📅 ${esc(s.date)}</span>
            <span class="verified-dot">✓ ${total} 題詳解</span>
          </div>
          <div class="session-prog">
            <div class="bar-track"><div class="bar-fill" style="width:${donePct}%"></div></div>
            <span>${done}/${total}${best !== undefined ? ` · 模擬 ${best}分` : ""}</span>
          </div>
          <div class="session-btns">
            <button class="btn btn-primary btn-sm" data-action="start-session" data-sid="${s.id}" data-mode="practice">${done > 0 && done < total ? `繼續 (${done}/${total})` : "逐題練習"}</button>
            <button class="btn btn-secondary btn-sm" data-action="start-session" data-sid="${s.id}" data-mode="mock">計時 ${mockMin}分</button>
          </div>
        </div>
      `;
    }).join("");
  }

  // =========================================================
  // B-1.5.13 Single-Question RAG AI Tutor (Gemini 3.1 Flash-Lite)
  // =========================================================
  let TUTOR_RAG_CORPUS = null;
  const TUTOR_STOPWORDS = new Set([
    "下列", "何者", "錯誤", "正確", "敘述", "有關", "關於", "企業", "公司", "永續",
    "發展", "以下", "選項", "答案", "以上", "皆是", "皆非", "並非", "不是", "屬於",
    "包含", "包括", "規定", "要求", "進行", "推動", "指標", "標準", "準則", "揭露",
    "資訊", "報告", "報告書", "管理", "評估", "分析", "制度", "措施", "相關", "主要"
  ]);

  function isAiTutorEnabled() {
    const cfg = window.__IPAS_CONFIG__;
    return !!(cfg && cfg.features && cfg.features.aiTutor === true);
  }

  function getAiTutorEndpoint() {
    const cfg = window.__IPAS_CONFIG__;
    return (cfg && cfg.aiTutorEndpoint) || "/api/tutor";
  }

  function stripHtmlTags(html) {
    return String(html || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\s+/g, " ")
      .trim();
  }

  function ensureTutorRagCorpus() {
    if (TUTOR_RAG_CORPUS) return TUTOR_RAG_CORPUS;
    const corpus = [];
    if (STUDY && Array.isArray(STUDY.chapters)) {
      STUDY.chapters.forEach((ch) => {
        (ch.sections || []).forEach((sec) => {
          const parts = [];
          if (Array.isArray(sec.bullets)) {
            sec.bullets.forEach((b) => parts.push(stripHtmlTags(b)));
          }
          if (sec.table && Array.isArray(sec.table.rows)) {
            const hdr = Array.isArray(sec.table.headers) ? sec.table.headers.join("｜") : "";
            const rows = sec.table.rows.slice(0, 6).map((r) => r.map(stripHtmlTags).join("：")).join("；");
            parts.push((hdr ? hdr + " — " : "") + rows);
          }
          if (sec.tip) parts.push("口訣／考點提示：" + stripHtmlTags(sec.tip));
          const fullText = parts.join(" ").trim();
          corpus.push({
            id: "sec:" + sec.id,
            chapter: ch.id,
            title: `必背重點｜${sec.title}`,
            searchTitle: (sec.title + " " + ch.title).toLowerCase(),
            searchText: fullText.toLowerCase(),
            text: fullText.length > 500 ? fullText.slice(0, 500) + "…" : fullText
          });
        });
      });
    }
    if (STUDY && STUDY.preExam) {
      const pe = STUDY.preExam;
      if (Array.isArray(pe.traps)) {
        pe.traps.forEach((t, idx) => {
          const txt = `常見誤解：${stripHtmlTags(t.wrong)} → 正確觀念：${stripHtmlTags(t.right)}`;
          corpus.push({
            id: "trap:" + idx,
            chapter: "",
            title: `常見考題陷阱｜${stripHtmlTags(t.topic)}`,
            searchTitle: stripHtmlTags(t.topic).toLowerCase(),
            searchText: txt.toLowerCase(),
            text: txt.length > 480 ? txt.slice(0, 480) + "…" : txt
          });
        });
      }
      if (Array.isArray(pe.mnemonics)) {
        pe.mnemonics.forEach((m, idx) => {
          const txt = `口訣「${stripHtmlTags(m.code)}」：${stripHtmlTags(m.detail)}`;
          corpus.push({
            id: "mn:" + idx,
            chapter: "",
            title: `速記口訣｜${stripHtmlTags(m.label)}`,
            searchTitle: (stripHtmlTags(m.label) + " " + stripHtmlTags(m.code)).toLowerCase(),
            searchText: txt.toLowerCase(),
            text: txt.length > 420 ? txt.slice(0, 420) + "…" : txt
          });
        });
      }
      if (Array.isArray(pe.acronyms)) {
        pe.acronyms.forEach((a, idx) => {
          const txt = `${a.abbr}（${a.full}）：${stripHtmlTags(a.desc)}`;
          corpus.push({
            id: "acr:" + idx,
            chapter: "",
            title: `必背縮寫｜${a.abbr}`,
            searchTitle: String(a.abbr || "").toLowerCase(),
            searchText: txt.toLowerCase(),
            text: txt.length > 360 ? txt.slice(0, 360) + "…" : txt
          });
        });
      }
      if (Array.isArray(pe.orgs) && pe.orgs.length) {
        const txt = pe.orgs.map((o) => `${stripHtmlTags(o.item)}→${stripHtmlTags(o.org)}`).join("；");
        corpus.push({
          id: "orgs:all",
          chapter: "",
          title: "必背主管機關對照表",
          searchTitle: "主管機關 金管會 環境部 國發會 經濟部 財政部 證交所 碳權交易所",
          searchText: txt.toLowerCase(),
          text: txt.length > 500 ? txt.slice(0, 500) + "…" : txt
        });
      }
    }
    if (HANDBOOK && Array.isArray(HANDBOOK.lessons)) {
      HANDBOOK.lessons.forEach((l) => {
        const parts = [l.summary];
        if (l.analogy && l.analogy.text) parts.push(l.analogy.text);
        (l.sections || []).forEach((s) => {
          if (Array.isArray(s.bullets)) s.bullets.forEach((b) => parts.push(stripHtmlTags(b)));
        });
        if (Array.isArray(l.pitfalls)) l.pitfalls.forEach((p) => parts.push(stripHtmlTags(p)));
        const fullText = parts.join(" ").trim();
        corpus.push({
          id: "hb:" + l.id,
          chapter: "",
          title: `0基礎白話講義｜${l.num} ${l.title}`,
          searchTitle: `${l.num} ${l.title} ${l.subjectTag} ${l.badge}`.toLowerCase(),
          searchText: fullText.toLowerCase(),
          text: fullText.length > 500 ? fullText.slice(0, 500) + "…" : fullText
        });
      });
    }
    TUTOR_RAG_CORPUS = corpus;
    return corpus;
  }

  function extractRagTokens(rawText) {
    const txt = String(rawText || "");
    const tokens = new Map();
    // 1. High-value alphanumeric/acronym/standard tokens (GRI, IFRS, S1, S2, TCFD, TNFD, CBAM, 2-5, ISO 14064, 2050...)
    const alphaMatches = txt.match(/[A-Za-z][A-Za-z0-9\-]{1,12}|\b2-[1-9]\d?\b|\b3-[1-3]\b|\b1406\d\b|\b20\d{2}\b/g) || [];
    alphaMatches.forEach((m) => {
      const k = m.toLowerCase();
      if (k.length >= 2) tokens.set(k, Math.max(tokens.get(k) || 0, 5));
    });
    // 2. Chinese 2-char and 3-char domain terms
    const cjkRuns = txt.match(/[\u4e00-\u9fff]{2,}/g) || [];
    cjkRuns.forEach((run) => {
      for (let i = 0; i <= run.length - 2; i++) {
        const bi = run.slice(i, i + 2);
        if (!TUTOR_STOPWORDS.has(bi)) {
          tokens.set(bi, Math.max(tokens.get(bi) || 0, 2));
        }
        if (i <= run.length - 3) {
          const tri = run.slice(i, i + 3);
          if (!TUTOR_STOPWORDS.has(tri)) {
            tokens.set(tri, Math.max(tokens.get(tri) || 0, 3));
          }
        }
      }
    });
    return tokens;
  }

  function buildTutorRagContext(q, extraQuery) {
    const corpus = ensureTutorRagCorpus();
    const queryText = [q.q, (q.opts || []).join(" "), q.exp, q.note, extraQuery || ""].join(" ");
    const tokens = extractRagTokens(queryText);

    const scored = [];
    corpus.forEach((chunk) => {
      let score = chunk.chapter && chunk.chapter === q.chapter ? 2 : 0;
      tokens.forEach((w, tok) => {
        if (chunk.searchTitle.indexOf(tok) !== -1) score += w * 2.2;
        else if (chunk.searchText.indexOf(tok) !== -1) score += w;
      });
      if (score >= 4) scored.push({ chunk, score });
    });

    scored.sort((a, b) => b.score - a.score);
    const results = [];
    const seenTypes = new Set();
    for (let i = 0; i < scored.length && results.length < 2; i++) {
      const c = scored[i].chunk;
      // Avoid 2 tiny acronym cards when a rich section exists
      const kind = c.id.split(":")[0];
      if (kind === "acr" && seenTypes.has("acr") && scored.length > 2) continue;
      seenTypes.add(kind);
      results.push({ title: c.title, text: c.text });
    }

    // Add up to 1 sibling / related past exam question for cross-exam reinforcement
    if (Array.isArray(q.alsoIn) && q.alsoIn.length) {
      const sibId = q.alsoIn[0];
      const sib = DB.byId.get(sibId);
      if (sib) {
        const sibAns = sib.ans.map((a) => `(${a})`).join("或");
        const sibSnippet = `題目：${sib.q}｜正解：${sibAns}｜解析重點：${String(sib.exp || "").slice(0, 260)}`;
        results.push({
          title: `歷屆同考點｜${sib.year}年第${sib.round}次 #${sib.num}`,
          text: sibSnippet.length > 480 ? sibSnippet.slice(0, 480) + "…" : sibSnippet
        });
      }
    }
    return results;
  }

  function getTutorState(qid) {
    if (!state.tutorByQid[qid]) {
      state.tutorByQid[qid] = {
        open: false,
        loading: false,
        activeMode: "",
        customDraft: "",
        error: "",
        responses: {}, // keyed by mode or "custom:<text>"
        lastKey: "",
        remainingToday: null
      };
    }
    return state.tutorByQid[qid];
  }

  const BYOK_STORAGE_KEY = "ipas_byok_gemini_key";
  const BYOK_DEFAULT_MODEL = "gemini-3.1-flash-lite";
  const STUDY_TAB_LABELS = {
    handbook: "🌱 0 基礎白話講義（6堂全攻略）",
    tables: "📊 必背比較表＋30 英文縮寫",
    sprint: "⚡ 考前衝刺（115趨勢・16陷阱・14口訣）",
    flashcards: "🃏 36 張翻轉閃卡與快問快答",
    ch1: "L111 極端氣候與 COP 歷程",
    ch2: "L112 國際倡議・CBAM・碳中和",
    ch3: "L121 ISO 14064-1 組織型碳盤查",
    ch4: "L122 ISO 14067 產品碳足跡與 LCA"
  };

  function getUserByokKey() {
    try {
      return String(window.sessionStorage.getItem(BYOK_STORAGE_KEY) || "").trim();
    } catch (e) {
      return "";
    }
  }

  function setUserByokKey(key) {
    try {
      const k = String(key || "").trim();
      if (k) window.sessionStorage.setItem(BYOK_STORAGE_KEY, k);
      else window.sessionStorage.removeItem(BYOK_STORAGE_KEY);
    } catch (e) {}
  }

  function clearUserByokKey() {
    setUserByokKey("");
  }

  function getStudyTutorState(tabId) {
    const key = tabId || "tables";
    if (!state.studyTutorByTab[key]) {
      state.studyTutorByTab[key] = {
        open: false,
        loading: false,
        activeMode: "",
        customDraft: "",
        error: "",
        responses: {},
        lastKey: "",
        remainingToday: null
      };
    }
    return state.studyTutorByTab[key];
  }

  function buildStudyRagContext(tabId, customQuery) {
    const corpus = ensureTutorRagCorpus();
    const cleanQ = String(customQuery || "").trim();

    // Custom question: strict retrieval across study corpus + 1,360 past questions (Zero-Match Gate!)
    if (cleanQ) {
      const tokens = extractRagTokens(cleanQ);
      if (tokens.size === 0) return [];
      const scored = [];
      corpus.forEach((chunk) => {
        let score = chunk.chapter && chunk.chapter === tabId ? 1.5 : 0;
        let hit = false;
        tokens.forEach((w, tok) => {
          if (chunk.searchTitle.indexOf(tok) !== -1) {
            score += w * 2.4;
            hit = true;
          } else if (chunk.searchText.indexOf(tok) !== -1) {
            score += w;
            hit = true;
          }
        });
        if (hit && score >= 4) scored.push({ chunk, score });
      });
      scored.sort((a, b) => b.score - a.score);
      const out = scored.slice(0, 2).map((x) => ({ title: x.chunk.title, text: x.chunk.text }));

      // Also retrieve top 1-2 matching past exam questions for grounded exam evidence
      const qScored = [];
      UNIQUE_ALL_QS.forEach((q) => {
        const qHay = (q.q + " " + q.opts.join(" ") + " " + q.exp).toLowerCase();
        let score = q.chapter === tabId ? 1 : 0;
        let hit = false;
        tokens.forEach((w, tok) => {
          if (qHay.indexOf(tok) !== -1) {
            score += w;
            hit = true;
          }
        });
        if (hit && score >= 5) qScored.push({ q, score });
      });
      qScored.sort((a, b) => b.score - a.score || b.q.freq - a.q.freq);
      const maxQs = out.length >= 2 ? 1 : 2;
      qScored.slice(0, maxQs).forEach((item) => {
        const q = item.q;
        const ansLbl = q.ans.map((a) => `(${a})`).join("或");
        const txt = `題幹：${q.q}｜正解：${ansLbl}｜詳解：${String(q.exp || "").slice(0, 260)}`;
        out.push({
          title: `歷屆真題｜${q.year}年第${q.round}次 #${q.num}`,
          text: txt.length > 480 ? txt.slice(0, 480) + "…" : txt
        });
      });
      return out;
    }

    // Preset mode: anchor strictly to active study tab
    const out = [];
    if (tabId === "ch1" || tabId === "ch2" || tabId === "ch3" || tabId === "ch4") {
      const chChunks = corpus.filter((c) => c.chapter === tabId);
      chChunks.slice(0, 3).forEach((c) => out.push({ title: c.title, text: c.text }));
      const chTrap = corpus.find((c) => c.id.indexOf("trap:") === 0 && chChunks.some((cc) => cc.searchText.indexOf(c.searchTitle.slice(0, 3)) !== -1));
      if (chTrap && out.length < 4) out.push({ title: chTrap.title, text: chTrap.text });
    } else if (tabId === "sprint") {
      const traps = (STUDY.preExam.traps || []).slice(0, 8).map((t) => `${stripHtmlTags(t.topic)}：誤「${stripHtmlTags(t.wrong)}」→正「${stripHtmlTags(t.right)}」`).join("；");
      const mns = (STUDY.preExam.mnemonics || []).slice(0, 8).map((m) => `${stripHtmlTags(m.label)}「${stripHtmlTags(m.code)}」：${stripHtmlTags(m.detail)}`).join("；");
      const new115 = (STUDY.preExam.newIn115 || []).map((n) => `${stripHtmlTags(n.title)}：${(n.points || []).map(stripHtmlTags).join("、")}`).join("；");
      out.push({ title: "考前衝刺｜115 年新考點精華", text: new115.slice(0, 520) });
      out.push({ title: "考前衝刺｜高頻考題陷阱（精選）", text: traps.slice(0, 520) });
      out.push({ title: "考前衝刺｜必背速記口訣（精選）", text: mns.slice(0, 520) });
    } else if (tabId === "flashcards") {
      const fcSample = (STUDY.preExam.flashcards || []).slice(0, 12).map((f) => `Q:${stripHtmlTags(f.front)}→A:${stripHtmlTags(f.back)}`).join("；");
      out.push({ title: "必背閃卡｜高頻核心觀念", text: fcSample.slice(0, 540) });
      const orgChunk = corpus.find((c) => c.id === "orgs:all");
      if (orgChunk) out.push({ title: orgChunk.title, text: orgChunk.text });
    } else {
      // tables (default)
      const orgChunk = corpus.find((c) => c.id === "orgs:all");
      if (orgChunk) out.push({ title: orgChunk.title, text: orgChunk.text });
      ["sec:ch1-roadmap", "sec:ch2-frameworks", "sec:ch4-bonds-loans"].forEach((id) => {
        const hit = corpus.find((c) => c.id === id);
        if (hit && out.length < 4) out.push({ title: hit.title, text: hit.text });
      });
    }
    return out;
  }

  function buildByokDirectPrompt(payload) {
    const clean = (val, maxLen) => {
      const s = String(val == null ? "" : val).replace(/\r\n/g, "\n").trim();
      return s.length > maxLen ? s.slice(0, maxLen) + "…" : s;
    };
    const ragList = Array.isArray(payload.ragContext) ? payload.ragContext.slice(0, 4) : [];
    const ragBlock = ragList.length
      ? ragList.map((item, i) => `【站內資料 ${i + 1}：${clean(item.title, 80)}】\n${clean(item.text, 540)}`).join("\n\n")
      : "（以題幹與本站詳解為主）";

    if (payload.scope === "study") {
      const sc = payload.studyContext || {};
      const map = {
        compare_concepts: "任務：請根據以上站內資料，挑出這個學習單元「最容易搞混的 2～3 組核心觀念或制度」，用條列一句話精準點出差異與區分關鍵字。",
        top_traps: "任務：請根據以上站內資料，整理這個單元歷屆測驗「最常設下的 3 個考題陷阱（錯誤說法 → 正確觀念）」，幫考生考前避雷。",
        mnemonic: "任務：請根據以上站內資料，把最難背的主管機關、年份門檻或分類規則，整理成 2～3 組超好記的簡短口訣與對應意思。",
        mini_quiz: "任務：請完全根據以上站內資料，自創 1 題貼近官方風格的四選一模擬小測驗（A/B/C/D），並在最下方空一行附上「✅ 解答與一句話解析」，絕不可捏造資料外的規定。",
        custom: `任務：請嚴格根據上方檢索到的站內資料，用白話且精準的方式回答考生的疑問。\n考生提問：「${clean(payload.customPrompt, 120)}」`
      };
      return [
        `[考生目前閱讀單元]`,
        `單元名稱：${clean(sc.tabTitle, 50)}（${clean(sc.tabId, 20)}）`,
        `[檢索到的本站必背重點與歷屆真題]\n${ragBlock}`,
        `[本次請你協助的任務]\n${map[payload.mode] || map.custom}`
      ].join("\n\n");
    }

    const q = payload.question || {};
    const optsLines = (Array.isArray(q.opts) ? q.opts : []).slice(0, 4).map((t, i) => `(${LETTERS[i]}) ${clean(t, 220)}`).join("\n");
    const ansLabel = Array.isArray(q.ans) && q.ans.length ? q.ans.map((a) => `(${a})`).join(" 或 ") : "（未提供）";
    const taskMap = {
      plain: "任務：請用最白話、零基礎也能秒懂的生活例子或比喻，重新講解這題的核心觀念與為什麼要選標準答案，最後給一句超好背的記憶口訣。",
      wrong_opts: "任務：請逐一拆解四個選項（A、B、C、D），明確指出正確選項為何對、其餘錯誤選項各自錯在哪一個關鍵字或陷阱，幫助考生下次不被誤導。",
      compare: "任務：請結合「檢索到的本站必背重點」，幫考生做跨觀念對照整理（容易混淆的標準條文／邊界／單位／年份門檻），指出 iPAS 最常怎麼出變化題。",
      variant: "任務：因為 iPAS 考過的原題不會重複出，請根據本題核心考點「全新設計 1 題情境不同的高仿真四選一單選變體題」（含完整題幹、(A)(B)(C)(D) 四個選項），並在下方空兩行附上「✅ 正確答案與白話解析」，幫助考生測試是否真正融會貫通！",
      custom: `任務：請針對考生的追問給予精準、白話且不偏題的解答。\n考生追問：「${clean(payload.customPrompt, 120)}」`
    };
    return [
      `[考題基本資料]`,
      `題號：${clean(q.sessionLabel, 40)}（${clean(q.id, 20)}）｜章節：${clean(q.chapterName, 30)}`,
      `題幹：${clean(q.stem, 420)}`,
      `選項：\n${optsLines}`,
      `官方標準答案：${ansLabel}｜${q.userPick ? `考生選擇：(${q.userPick})` : "考生未選答"}`,
      q.note ? `官方修正／送分公告：${clean(q.note, 220)}` : "",
      `[本站核對詳解]\n${clean(q.exp, 800)}`,
      `[檢索到的本站必背重點與歷屆相似題]\n${ragBlock}`,
      `[本次請你協助的任務]\n${taskMap[payload.mode] || taskMap.custom}`
    ].filter(Boolean).join("\n\n");
  }

  async function callGeminiDirectByok(userKey, payload) {
    const sysInstruction = [
      "你是經濟部「iPAS 淨零碳規劃管理師（初級）」的專屬 RAG AI 備考助教與模擬命題老師。",
      "1. 絕對以提供的試題、標準答案、官方簡章（L111–L122）與三份公版簡報必背重點為最高依據，絕不可推翻標準答案或捏造未提供的法條與數字。",
      "2. 超出資料範圍且無法確定時，請明確說明「此細節超出本站收錄範圍，建議核對 iPAS 官網或主管機關最新公告」。",
      "3. 僅回答 iPAS 淨零碳規劃管理師（COP、CBAM、台灣 2050 淨零、碳費、ISO 14064-1、ISO 14067、ISO 14068-1、LCA、PCR、碳排計算）相關問題。",
      "4. 全程用親切精準的臺灣繁體中文、條列重點，控制在 240～420 字以內，最後一行務必附上「📎 參考依據：」。"
    ].join("\n");

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${BYOK_DEFAULT_MODEL}:generateContent`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": userKey
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sysInstruction }] },
        contents: [{ role: "user", parts: [{ text: buildByokDirectPrompt(payload) }] }],
        generationConfig: {
          maxOutputTokens: 700,
          temperature: payload.mode === "mini_quiz" ? 0.55 : 0.3,
          thinkingConfig: { thinkingLevel: "MINIMAL", includeThoughts: false }
        }
      })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        throw new Error("您的個人 Gemini API Key 無效或未啟用，請檢查金鑰是否複製完整（應以 AIza 開頭）。");
      }
      if (res.status === 429) {
        throw new Error("您的個人 Gemini API Key 已達每分鐘／每日配額上限，請稍候再試。");
      }
      throw new Error(`直連 Google Gemini 失敗（HTTP ${res.status}），請稍後再試。`);
    }
    const cand = data && Array.isArray(data.candidates) ? data.candidates[0] : null;
    const parts = cand && cand.content && Array.isArray(cand.content.parts) ? cand.content.parts : [];
    const text = parts.filter((p) => p && typeof p.text === "string" && !p.thought).map((p) => p.text).join("").trim();
    if (!text) throw new Error("Gemini 未能產生回覆，請換個說法再試一次。");
    return { ok: true, answer: text, cached: false, byok: true };
  }

  function renderByokSection(scope, scopeId) {
    const userKey = getUserByokKey();
    const masked = userKey ? `${userKey.slice(0, 6)}••••${userKey.slice(-4)}` : "";
    return `
      <div class="tutor-byok-wrap">
        <div class="tutor-byok-row">
          ${
            userKey
              ? `<span class="tutor-byok-active">🔑 已啟用個人 Key（${esc(masked)}・直連 Google）</span>
                 <button type="button" class="tutor-byok-link" data-action="tutor-byok-clear" data-scope="${esc(scope)}" data-scope-id="${esc(scopeId)}">🗑 清除金鑰</button>`
              : `<button type="button" class="tutor-byok-link" data-action="tutor-byok-toggle" data-scope="${esc(scope)}" data-scope-id="${esc(scopeId)}">🔑 想多問？用自己的 Gemini API Key（BYOK）</button>`
          }
          <button type="button" class="tutor-help-btn" data-action="tutor-byok-help" data-scope="${esc(scope)}" data-scope-id="${esc(scopeId)}" aria-label="自帶 API Key 安全與責任說明" title="查看安全與責任說明">?</button>
        </div>
        ${
          state.tutorByokHelpOpen
            ? `<div class="tutor-byok-help">
                <div class="tutor-byok-help-title">🛡️ 自帶 API Key（BYOK）安全與本站責任說明</div>
                <ul class="tutor-byok-help-list">
                  <li><strong>本站絕不經手、不儲存您的金鑰</strong>：金鑰只暫存在您目前分頁（<strong>關閉分頁自動銷毀</strong>），發問時由您的瀏覽器<strong>直接連線 Google</strong>，不會經過本站伺服器。</li>
                  <li><strong>費用與保管由您自行負責</strong>：使用個人金鑰產生的額度或費用歸屬您的 Google 帳號；建議至 <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio</a> 申請<strong>免綁信用卡的免費層金鑰</strong>，並<strong>切勿在公用電腦輸入</strong>。</li>
                  <li><strong>不輸入也完全免費</strong>：不設定時預設使用本站每日免費額度（每人 15 次／天），一般刷題已足夠。</li>
                </ul>
              </div>`
            : ""
        }
        ${
          !userKey && state.tutorByokOpen
            ? `<div class="tutor-byok-form">
                <input id="tutorByokInput" class="tutor-input" type="password" autocomplete="off" spellcheck="false" placeholder="貼上您的 Gemini API Key（AIza...，僅存此分頁）" data-scope="${esc(scope)}" data-scope-id="${esc(scopeId)}" />
                <button type="button" class="btn btn-secondary btn-sm tutor-send-btn" data-action="tutor-byok-save" data-scope="${esc(scope)}" data-scope-id="${esc(scopeId)}">套用</button>
              </div>`
            : ""
        }
        ${state.tutorByokMsg ? `<div class="tutor-byok-msg">${esc(state.tutorByokMsg)}</div>` : ""}
      </div>
    `;
  }

  function formatTutorAnswerHtml(text) {
    const safe = esc(String(text || "").trim());
    if (!safe) return "";
    const withBold = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    const lines = withBold.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    return lines
      .map((line) => {
        if (line.indexOf("📎") === 0) {
          return `<div class="tutor-ref-line">${line}</div>`;
        }
        if (/^([•·\-*]|\d+\.|[①②③④⑤])\s*/.test(line)) {
          return `<div class="tutor-bullet">${line.replace(/^[-*]\s+/, "• ")}</div>`;
        }
        return `<p class="tutor-para">${line}</p>`;
      })
      .join("");
  }

  function renderAiTutorBox(cur, pick) {
    if (!isAiTutorEnabled() || !cur) return "";
    const ts = getTutorState(cur.id);
    const ragPreview = buildTutorRagContext(cur, ts.customDraft);
    const curResp = ts.lastKey ? ts.responses[ts.lastKey] : null;
    const presetDefs = [
      { mode: "variant", label: "⚡ 生成 1 題相似變體題" },
      { mode: "plain", label: "💡 白話例子重講" },
      { mode: "wrong_opts", label: "🔍 拆解 4 選項錯在哪" },
      { mode: "compare", label: "📊 對照必背表與變化題" }
    ];

    if (!ts.open) {
      return `
        <div id="aiTutorBox" class="tutor-box collapsed" data-qid="${esc(cur.id)}">
          <button type="button" class="tutor-toggle-bar" data-action="tutor-toggle" data-qid="${esc(cur.id)}">
            <span class="tutor-toggle-left">
              <span class="tutor-new-pill">NEW!</span>
              <span class="tutor-robot-ico" aria-hidden="true">🤖</span>
              <span class="tutor-badge">AI 助教</span>
              <span class="tutor-toggle-text">還是有點卡關？點這裡請 AI 隨堂助教白話講解</span>
            </span>
            <span class="tutor-chevron">展開 ▾</span>
          </button>
        </div>
      `;
    }

    const srcTags = ragPreview.length
      ? ragPreview.map((r) => `<span class="tutor-src-chip">${esc(r.title)}</span>`).join("")
      : `<span class="tutor-src-chip">本題題幹與核對詳解</span>`;

    let bodyHtml = "";
    if (ts.loading) {
      bodyHtml = `
        <div class="tutor-loading">
          <span class="tutor-spinner" aria-hidden="true"></span>
          <span>AI 助教正在檢索本站必背重點並整理白話說明…</span>
        </div>
      `;
    } else if (ts.error) {
      bodyHtml = `<div class="tutor-error">⚠️ ${esc(ts.error)}</div>`;
    } else if (curResp) {
      const metaParts = [];
      if (curResp.byok) metaParts.push("🔑 個人 Key 直連 Google");
      else {
        if (curResp.cached) metaParts.push("⚡ 邊緣快取秒回");
        if (typeof ts.remainingToday === "number") metaParts.push(`今日剩餘 ${ts.remainingToday} 次`);
      }
      bodyHtml = `
        <div class="tutor-answer-card">
          <div class="tutor-answer-meta">
            <span>🤖 ${esc(curResp.label || "AI 隨堂助教回覆")}</span>
            ${metaParts.length ? `<span class="tutor-meta-right">${esc(metaParts.join(" · "))}</span>` : ""}
          </div>
          <div class="tutor-answer-body">${formatTutorAnswerHtml(curResp.answer)}</div>
        </div>
      `;
    } else {
      bodyHtml = `<div class="tutor-empty-hint">點選上方快捷提問，或在下方輸入 120 字以內的疑問，助教會結合本站必背表為您講解。</div>`;
    }

    return `
      <div id="aiTutorBox" class="tutor-box open" data-qid="${esc(cur.id)}">
        <button type="button" class="tutor-toggle-bar" data-action="tutor-toggle" data-qid="${esc(cur.id)}">
          <span class="tutor-toggle-left">
            <span class="tutor-new-pill">NEW!</span>
            <span class="tutor-robot-ico" aria-hidden="true">🤖</span>
            <span class="tutor-badge">AI 助教</span>
            <span class="tutor-toggle-text">單題隨堂助教</span>
          </span>
          <span class="tutor-chevron">收合 ▴</span>
        </button>
        <div class="tutor-panel">
          <div class="tutor-presets">
            ${presetDefs
              .map((p) => {
                const isAct = ts.activeMode === p.mode && !!curResp;
                return `<button type="button" class="tutor-preset-btn ${isAct ? "active" : ""}" data-action="tutor-ask" data-qid="${esc(cur.id)}" data-mode="${p.mode}" ${ts.loading ? "disabled" : ""}>${esc(p.label)}</button>`;
              })
              .join("")}
          </div>
          <div class="tutor-custom-row">
            <input id="tutorCustomInput" class="tutor-input" type="text" maxlength="120" placeholder="有哪個名詞看不懂？輸入 120 字內追問（例如：為什麼不是碳稅？）" value="${esc(ts.customDraft)}" data-qid="${esc(cur.id)}" ${ts.loading ? "disabled" : ""} />
            <button type="button" class="btn btn-primary btn-sm tutor-send-btn" data-action="tutor-custom" data-qid="${esc(cur.id)}" ${ts.loading ? "disabled" : ""}>送出</button>
          </div>
          <div class="tutor-rag-sources">
            <span class="tutor-src-lbl">📚 已檢索本站資料：</span>
            ${srcTags}
          </div>
          ${bodyHtml}
          ${renderByokSection("quiz", cur.id)}
          <div class="tutor-disclaimer">AI 助教依本站核對題庫與必背重點生成，僅供輔助理解，請以主辦機關官方公告為準；請勿輸入個資。</div>
        </div>
      </div>
    `;
  }

  function renderStudyTutorBox(tabId) {
    if (!isAiTutorEnabled()) return "";
    const tid = tabId || "tables";
    const tabTitle = STUDY_TAB_LABELS[tid] || "必背重點";
    const ts = getStudyTutorState(tid);
    const ragPreview = buildStudyRagContext(tid, ts.customDraft);
    const curResp = ts.lastKey ? ts.responses[ts.lastKey] : null;
    const presetDefs = [
      { mode: "compare_concepts", label: "🧠 比較易混觀念" },
      { mode: "top_traps", label: "🎯 本單元 3 大陷阱" },
      { mode: "mnemonic", label: "🎵 超好背速記口訣" },
      { mode: "mini_quiz", label: "📝 出 1 題情境小測驗" }
    ];

    if (!ts.open) {
      return `
        <div id="studyTutorBox" class="tutor-box collapsed study-tutor-box" data-tab="${esc(tid)}">
          <button type="button" class="tutor-toggle-bar" data-action="study-tutor-toggle" data-tab="${esc(tid)}">
            <span class="tutor-toggle-left">
              <span class="tutor-new-pill">NEW!</span>
              <span class="tutor-robot-ico" aria-hidden="true">🤖</span>
              <span class="tutor-badge">AI 助教</span>
              <span class="tutor-toggle-text">讀「${esc(tabTitle)}」有疑問？點這裡問 AI 必背重點助教</span>
            </span>
            <span class="tutor-chevron">展開 ▾</span>
          </button>
        </div>
      `;
    }

    const srcTags = ragPreview.length
      ? ragPreview.map((r) => `<span class="tutor-src-chip">${esc(r.title)}</span>`).join("")
      : `<span class="tutor-src-chip">尚無命中淨零考點（請輸入 CBAM／ISO 14064／ISO 14067／ISO 14068／PCR／LCA／碳費等關鍵字）</span>`;

    let bodyHtml = "";
    if (ts.loading) {
      bodyHtml = `
        <div class="tutor-loading">
          <span class="tutor-spinner" aria-hidden="true"></span>
          <span>AI 助教正在檢索「${esc(tabTitle)}」與歷屆真題…</span>
        </div>
      `;
    } else if (ts.error) {
      bodyHtml = `<div class="tutor-error">⚠️ ${esc(ts.error)}</div>`;
    } else if (curResp) {
      const metaParts = [];
      if (curResp.byok) metaParts.push("🔑 個人 Key 直連 Google");
      else {
        if (curResp.cached) metaParts.push("⚡ 邊緣快取秒回");
        if (typeof ts.remainingToday === "number") metaParts.push(`今日剩餘 ${ts.remainingToday} 次`);
      }
      bodyHtml = `
        <div class="tutor-answer-card">
          <div class="tutor-answer-meta">
            <span>🤖 ${esc(curResp.label || "AI 必背重點助教")}</span>
            ${metaParts.length ? `<span class="tutor-meta-right">${esc(metaParts.join(" · "))}</span>` : ""}
          </div>
          <div class="tutor-answer-body">${formatTutorAnswerHtml(curResp.answer)}</div>
        </div>
      `;
    } else {
      bodyHtml = `<div class="tutor-empty-hint">點上方快捷鍵立即整理「${esc(tabTitle)}」考點，或輸入 120 字內的永續名詞疑問（僅回答永續測驗範圍，單輪精簡回覆）。</div>`;
    }

    return `
      <div id="studyTutorBox" class="tutor-box open study-tutor-box" data-tab="${esc(tid)}">
        <button type="button" class="tutor-toggle-bar" data-action="study-tutor-toggle" data-tab="${esc(tid)}">
          <span class="tutor-toggle-left">
            <span class="tutor-new-pill">NEW!</span>
            <span class="tutor-robot-ico" aria-hidden="true">🤖</span>
            <span class="tutor-badge">AI 助教</span>
            <span class="tutor-toggle-text">必背重點助教｜${esc(tabTitle)}</span>
          </span>
          <span class="tutor-chevron">收合 ▴</span>
        </button>
        <div class="tutor-panel">
          <div class="tutor-presets">
            ${presetDefs
              .map((p) => {
                const isAct = ts.activeMode === p.mode && !!curResp;
                return `<button type="button" class="tutor-preset-btn ${isAct ? "active" : ""}" data-action="study-tutor-ask" data-tab="${esc(tid)}" data-mode="${p.mode}" ${ts.loading ? "disabled" : ""}>${esc(p.label)}</button>`;
              })
              .join("")}
          </div>
          <div class="tutor-custom-row">
            <input id="studyTutorInput" class="tutor-input" type="text" maxlength="120" placeholder="輸入 120 字內考點疑問（例如：範疇二跟範疇三差在哪？50億何時確信？）" value="${esc(ts.customDraft)}" data-tab="${esc(tid)}" ${ts.loading ? "disabled" : ""} />
            <button type="button" class="btn btn-primary btn-sm tutor-send-btn" data-action="study-tutor-custom" data-tab="${esc(tid)}" ${ts.loading ? "disabled" : ""}>送出</button>
          </div>
          <div class="tutor-rag-sources">
            <span class="tutor-src-lbl">📚 已檢索本站資料：</span>
            ${srcTags}
          </div>
          ${bodyHtml}
          ${renderByokSection("study", tid)}
          <div class="tutor-disclaimer">僅回答 iPAS 淨零碳規劃管理師相關考點（與答題頁共用每日免費額度）；請以經濟部 iPAS 官方簡章公告為準，勿輸入個資。</div>
        </div>
      </div>
    `;
  }

  function patchAiTutorDom(cur) {
    const box = $("#aiTutorBox");
    if (!box || !cur || box.dataset.qid !== cur.id) return;
    const pick = state.quiz && state.quiz.picks ? state.quiz.picks[cur.id] : "";
    const tmp = document.createElement("div");
    tmp.innerHTML = renderAiTutorBox(cur, pick);
    if (tmp.firstElementChild) {
      box.replaceWith(tmp.firstElementChild);
    }
  }

  function patchStudyTutorDom(tabId) {
    const mount = $("#studyTutorMount");
    if (!mount) return;
    mount.innerHTML = renderStudyTutorBox(tabId || state.studyTab);
  }

  function refreshActiveTutorPanels(scope, scopeId) {
    if (scope === "study") {
      patchStudyTutorDom(scopeId || state.studyTab);
    } else if (scope === "aigen") {
      renderAiGenPanel();
    } else if (scopeId) {
      const cur = DB.byId.get(scopeId);
      if (cur) patchAiTutorDom(cur);
    }
  }

  // ==================== AI TOPIC QUIZ GENERATOR (Worker /api/generate + BYOK) ====================
  function getAiGenerateEndpoint() {
    const cfg = window.__IPAS_CONFIG__;
    return (cfg && cfg.aiGenerateEndpoint) || "/api/generate";
  }

  function buildTopicRagForGen(topic) {
    const mapIdx = { L111: [0], L112: [1], L121: [2], L122: [3], MIX: [0, 1, 2, 3] };
    const idxs = mapIdx[topic] || [0, 1, 2, 3];
    const chunks = [];
    idxs.forEach((ci) => {
      const ch = STUDY.chapters[ci];
      if (!ch) return;
      ch.sections.forEach((sec) => {
        const parts = [];
        if (sec.bullets) parts.push(sec.bullets.map(stripHtmlTags).join(" "));
        if (sec.table && sec.table.rows) parts.push(sec.table.rows.map((r) => r.join("：")).join("；"));
        if (sec.tip) parts.push("提示：" + sec.tip);
        chunks.push({ title: `${ch.code} ${sec.title}`, text: parts.join(" ").slice(0, 620) });
      });
    });
    return chunks.slice(0, 5);
  }

  function parseAiGeneratedQuestions(rawText, topic) {
    let cleaned = String(rawText || "").trim();
    const fence = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) cleaned = fence[1].trim();
    const arrMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrMatch) cleaned = arrMatch[0];
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed) || !parsed.length) throw new Error("AI 回傳題目格式為空");
    const topicToCh = { L111: 0, L112: 1, L121: 2, L122: 3 };
    const out = [];
    parsed.forEach((it, idx) => {
      if (!it || !it.q || !Array.isArray(it.opts) || it.opts.length !== 4) return;
      const ansLetter = String(it.ans || "A").trim().toUpperCase().replace(/[^ABCD]/g, "").slice(0, 1) || "A";
      let chIdx = topicToCh[topic];
      if (chIdx === undefined) {
        const syl = String(it.syllabus || "");
        if (syl.startsWith("L111")) chIdx = 0;
        else if (syl.startsWith("L112")) chIdx = 1;
        else if (syl.startsWith("L121")) chIdx = 2;
        else if (syl.startsWith("L122")) chIdx = 3;
        else chIdx = idx % 4;
      }
      const id = `AI-${topic}-${Date.now().toString(36).slice(-4)}-${idx + 1}`;
      out.push({
        id,
        session: "ai-gen",
        sessionTitle: "AI 隨堂命題",
        sessionType: "ai",
        isGenerated: true,
        isAiGenerated: true,
        subject: CH_SUBJECTS[chIdx],
        syllabus: String(it.syllabus || CH_CODES[chIdx]),
        year: 115,
        round: 0,
        org: "AI 隨堂命題",
        date: "即時生成",
        num: idx + 1,
        chIdx,
        chapter: CH_IDS[chIdx],
        chapterName: CH_NAMES[chIdx],
        q: String(it.q).trim(),
        opts: it.opts.map((o) => String(o).replace(/^\([ABCD]\)\s*/i, "").trim()),
        ans: [ansLetter],
        note: "",
        exp: String(it.exp || "依官方簡章與公版教材重點命題。").trim(),
        freq: 1,
        alsoIn: [],
        dedupeKey: id
      });
    });
    if (!out.length) throw new Error("AI 產出題目未能通過格式檢查，請再試一次。");
    return out;
  }

  async function runAiTopicGenerate() {
    if (state.aiGenLoading) return;
    const topicEl = $("#aiGenTopicSel");
    const countEl = $("#aiGenCountSel");
    const diffEl = $("#aiGenDiffSel");
    state.aiGenTopic = topicEl ? topicEl.value : state.aiGenTopic;
    state.aiGenCount = countEl ? Number(countEl.value) : state.aiGenCount;
    state.aiGenDifficulty = diffEl ? diffEl.value : state.aiGenDifficulty;

    state.aiGenLoading = true;
    state.aiGenError = "";
    renderAiGenPanel();

    const ragContext = buildTopicRagForGen(state.aiGenTopic);
    const payload = {
      topic: state.aiGenTopic,
      count: state.aiGenCount,
      difficulty: state.aiGenDifficulty,
      ragContext
    };

    try {
      const userKey = getUserByokKey();
      let items = [];
      if (userKey) {
        const diffDesc = {
          scenario: "貼近 115 年 iPAS 真題的企業實務情境應用題",
          trap: "專攻法規門檻、例外項目與易混淆名詞的高頻陷阱題",
          calc: "包含完整數據與合理係數的碳盤查／碳足跡／CBAM 計算題（答案算式須精確驗算無誤）"
        }[state.aiGenDifficulty] || "實務情境應用題";
        const prompt = [
          `請擔任經濟部「iPAS 淨零碳規劃管理師（初級）」命題委員，嚴格根據以下三份公版教材與簡章重點，全新創作 ${state.aiGenCount} 題「${diffDesc}」（主題：${state.aiGenTopic}）。`,
          `規定：`,
          `1. 必須只輸出純 JSON 陣列（不要任何額外前後說明），每個元素格式為：{"syllabus":"L11202","q":"題幹","opts":["選項A文字","選項B文字","選項C文字","選項D文字"],"ans":"B","exp":"清楚的白話解析與算式"}。`,
          `2. 四個選項文字請勿加上 (A)/(B) 前綴；正確答案平均分散於 A/B/C/D。`,
          `3. 全程使用臺灣繁體中文與現行法規（環境部、ISO 14064-1:2018、ISO 14067:2018、ISO 14068-1:2023）。`,
          `[參考公版教材與簡章重點]`,
          ragContext.map((r, i) => `(${i + 1}) ${r.title}: ${r.text}`).join("\n")
        ].join("\n\n");
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${BYOK_DEFAULT_MODEL}:generateContent`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": userKey },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { maxOutputTokens: 2400, temperature: 0.7, responseMimeType: "application/json" }
          })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(`個人 Gemini API Key 呼叫失敗（HTTP ${res.status}），請檢查金鑰或配額。`);
        const cand = data && Array.isArray(data.candidates) ? data.candidates[0] : null;
        const parts = cand && cand.content && Array.isArray(cand.content.parts) ? cand.content.parts : [];
        const text = parts.filter((p) => p && typeof p.text === "string" && !p.thought).map((p) => p.text).join("").trim();
        items = parseAiGeneratedQuestions(text, state.aiGenTopic);
      } else {
        const res = await fetch(getAiGenerateEndpoint(), {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-IPAS-Client": "web" },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || `AI 命題服務尚未啟用或忙碌中（HTTP ${res.status}）。您可在下方輸入自己的免費 Gemini API Key 立即使用！`);
        }
        items = Array.isArray(data.questions)
          ? parseAiGeneratedQuestions(JSON.stringify(data.questions), state.aiGenTopic)
          : parseAiGeneratedQuestions(data.raw || "", state.aiGenTopic);
      }

      state.aiGenLoading = false;
      state.aiGenError = "";
      startQuiz({
        title: `🤖 AI 即時模擬出題｜${state.aiGenTopic}（${items.length} 題）`,
        mode: "practice",
        items,
        fresh: true,
        skipDedupe: true
      });
    } catch (e) {
      state.aiGenLoading = false;
      state.aiGenError = (e && e.message) || "AI 生成試題失敗，請稍後再試或改用動態計算工廠。";
      renderAiGenPanel();
    }
  }

  async function askAiTutor(qid, mode, customPrompt) {
    const cur = DB.byId.get(qid);
    if (!cur || !isAiTutorEnabled()) return;
    const ts = getTutorState(qid);
    if (ts.loading) return;

    const cleanCustom = String(customPrompt || "").trim().slice(0, 120);
    if (mode === "custom" && cleanCustom.length < 2) {
      ts.open = true;
      ts.error = "請先輸入至少 2 個字的提問內容再送出。";
      patchAiTutorDom(cur);
      return;
    }

    const cacheKey = mode === "custom" ? "custom:" + cleanCustom : (mode === "variant" ? "variant:" + Date.now() : mode);
    const modeLabels = {
      variant: "⚡ 全新相似變體模擬題",
      plain: "💡 白話例子重講",
      wrong_opts: "🔍 拆解 4 選項錯在哪",
      compare: "📊 對照必背表與變化題",
      custom: `💬 追問：${cleanCustom}`
    };

    ts.open = true;
    ts.activeMode = mode;
    ts.error = "";
    if (mode === "custom") ts.customDraft = cleanCustom;

    if (mode !== "variant" && ts.responses[cacheKey]) {
      ts.lastKey = cacheKey;
      patchAiTutorDom(cur);
      return;
    }

    ts.loading = true;
    patchAiTutorDom(cur);

    const pick = state.quiz && state.quiz.picks ? (state.quiz.picks[cur.id] || "") : "";
    const ragContext = buildTutorRagContext(cur, mode === "custom" ? cleanCustom : "");
    const payload = {
      scope: "quiz",
      mode,
      customPrompt: mode === "custom" ? cleanCustom : "",
      question: {
        id: cur.id,
        sessionLabel: `${cur.year}年第${cur.round}次 #${cur.num}`,
        chapterName: cur.chapterName,
        stem: cur.q,
        opts: cur.opts,
        ans: cur.ans,
        userPick: pick,
        exp: cur.exp,
        note: cur.note || ""
      },
      ragContext
    };

    try {
      const userKey = getUserByokKey();
      let data;
      if (userKey) {
        data = await callGeminiDirectByok(userKey, payload);
      } else {
        const res = await fetch(getAiTutorEndpoint(), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-IPAS-Client": "web"
          },
          body: JSON.stringify(payload)
        });
        data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || `AI 助教暫時無法回應（HTTP ${res.status}），請稍後再試。`);
        }
      }
      ts.responses[cacheKey] = {
        answer: data.answer,
        cached: !!data.cached,
        byok: !!data.byok,
        label: modeLabels[mode] || "AI 隨堂助教回覆"
      };
      ts.lastKey = cacheKey;
      if (typeof data.remainingToday === "number") {
        ts.remainingToday = data.remainingToday;
      }
      if (mode === "custom") ts.customDraft = "";
      if (typeof trackEvent === "function") {
        trackEvent("ai_tutor_ask", { scope: "quiz", mode, qid: cur.id, cached: !!data.cached, byok: !!data.byok });
      }
    } catch (e) {
      ts.error = (e && e.message) || "無法連線至 AI 助教，請稍後再試。";
    } finally {
      ts.loading = false;
      patchAiTutorDom(cur);
    }
  }

  async function askStudyTutor(tabId, mode, customPrompt) {
    if (!isAiTutorEnabled()) return;
    const tid = tabId || state.studyTab || "tables";
    const tabTitle = STUDY_TAB_LABELS[tid] || "必背重點";
    const ts = getStudyTutorState(tid);
    if (ts.loading) return;

    const cleanCustom = String(customPrompt || "").trim().slice(0, 120);
    if (mode === "custom" && cleanCustom.length < 2) {
      ts.open = true;
      ts.error = "請先輸入至少 2 個字的永續考點疑問再送出。";
      patchStudyTutorDom(tid);
      return;
    }

    const ragContext = buildStudyRagContext(tid, mode === "custom" ? cleanCustom : "");
    // Guardrail #2: Zero-Match Local Gate (blocks off-topic prompts with ZERO API calls!)
    if (mode === "custom" && ragContext.length === 0) {
      ts.open = true;
      ts.activeMode = mode;
      ts.customDraft = cleanCustom;
      ts.error = "這個問題未命中本站 iPAS 淨零考點喔！請改問與 COP、CBAM、碳費、ISO 14064-1、ISO 14067、ISO 14068-1、PCR 或 LCA 相關的重點（本次未消耗額度）。";
      patchStudyTutorDom(tid);
      return;
    }

    const cacheKey = mode === "custom" ? "custom:" + cleanCustom : (mode === "mini_quiz" ? "mini_quiz:" + Date.now() : mode);
    const modeLabels = {
      compare_concepts: "🧠 比較易混觀念",
      top_traps: "🎯 本單元 3 大陷阱",
      mnemonic: "🎵 超好背速記口訣",
      mini_quiz: "📝 單元情境小測驗",
      custom: `💬 提問：${cleanCustom}`
    };

    ts.open = true;
    ts.activeMode = mode;
    ts.error = "";
    if (mode === "custom") ts.customDraft = cleanCustom;

    if (mode !== "mini_quiz" && ts.responses[cacheKey]) {
      ts.lastKey = cacheKey;
      patchStudyTutorDom(tid);
      return;
    }

    ts.loading = true;
    patchStudyTutorDom(tid);

    const payload = {
      scope: "study",
      mode,
      customPrompt: mode === "custom" ? cleanCustom : "",
      studyContext: { tabId: tid, tabTitle },
      ragContext
    };

    try {
      const userKey = getUserByokKey();
      let data;
      if (userKey) {
        data = await callGeminiDirectByok(userKey, payload);
      } else {
        const res = await fetch(getAiTutorEndpoint(), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-IPAS-Client": "web"
          },
          body: JSON.stringify(payload)
        });
        data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok) {
          throw new Error((data && data.error) || `AI 助教暫時無法回應（HTTP ${res.status}），請稍後再試。`);
        }
      }
      ts.responses[cacheKey] = {
        answer: data.answer,
        cached: !!data.cached,
        byok: !!data.byok,
        label: modeLabels[mode] || "AI 必背重點助教"
      };
      ts.lastKey = cacheKey;
      if (typeof data.remainingToday === "number") {
        ts.remainingToday = data.remainingToday;
      }
      if (mode === "custom") ts.customDraft = "";
      if (typeof trackEvent === "function") {
        trackEvent("ai_tutor_ask", { scope: "study", mode, tab: tid, cached: !!data.cached, byok: !!data.byok });
      }
    } catch (e) {
      ts.error = (e && e.message) || "無法連線至 AI 助教，請稍後再試。";
    } finally {
      ts.loading = false;
      patchStudyTutorDom(tid);
    }
  }

  function renderActiveQuiz() {
    const wrap = $("#quizWorkspace");
    const qz = state.quiz;
    const activeItems = getActiveQuizItems(qz);
    if (qz.idx >= activeItems.length) qz.idx = Math.max(0, activeItems.length - 1);
    const cur = activeItems[qz.idx];
    const skippedMasteredCnt = (qz.mode === "practice" && qz.allowSkipMastered)
      ? qz.items.filter((q) => !qz.picks[q.id] && getEffectiveAnswered(q) && getEffectiveAnswered(q).ok).length
      : 0;

    let reportHtml = "";
    if (qz.mode === "mock" && qz.submitted) {
      let okTotal = 0;
      const chStats = CH_NAMES.map((name) => ({ name, total: 0, ok: 0 }));
      qz.items.forEach((q) => {
        const pick = qz.picks[q.id];
        const ok = pick ? isAnswerCorrect(q, pick) : false;
        if (ok) okTotal++;
        chStats[q.chIdx].total++;
        if (ok) chStats[q.chIdx].ok++;
      });
      const score = Math.round((okTotal / qz.items.length) * 100);
      const dr = qz.dualResult || null;
      const passed = dr ? dr.certified : score >= 70;
      const wrongTotal = qz.items.length - okTotal;
      let verdictMsg = passed ? "✓ 達 70 分及格標準！（單科成績可保留 3 年度）" : "✗ 未達 70 分及格門檻，建議檢討錯題並用動態工廠特訓";
      let dualBoxesHtml = "";
      if (dr) {
        const l11Cls = dr.l11Score >= 70 ? "pass" : (dr.l11Score >= 60 ? "warn" : "fail");
        const l12Cls = dr.l12Score >= 70 ? "pass" : (dr.l12Score >= 60 ? "warn" : "fail");
        const avgCls = dr.certified ? "pass" : "fail";
        if (dr.certified) {
          verdictMsg = "🎉 恭喜通過雙科獲證標準！（兩科平均 ≥ 70 分且單科皆 ≥ 60 分）";
        } else if (dr.l11Score >= 70 || dr.l12Score >= 70) {
          const kept = dr.l11Score >= 70 ? "考科一（L11）" : "考科二（L12）";
          verdictMsg = `⚠ 尚未一次獲證，但 ${kept} 已達 70 分可「保留及格成績 3 年度」，下次只需補考未過科目！`;
        } else {
          verdictMsg = "✗ 未達雙科平均 70 分且單科 ≥ 60 分門檻，建議加強最弱主題與動態計算工廠";
        }
        dualBoxesHtml = `
          <div class="dual-score-grid">
            <div class="dual-score-box ${l11Cls}">
              <div class="ds-lbl">考科一 L11（淨零基礎概論）</div>
              <div class="ds-val">${dr.l11Score} 分</div>
              <div style="font-size:12px;color:var(--ink-2);">答對 ${dr.l11Ok}/${dr.l11Total} 題 ${dr.l11Score >= 70 ? "✓ 單科及格" : (dr.l11Score >= 60 ? "達 60 低標" : "未達 60 低標")}</div>
            </div>
            <div class="dual-score-box ${l12Cls}">
              <div class="ds-lbl">考科二 L12（盤查規範與碳足跡）</div>
              <div class="ds-val">${dr.l12Score} 分</div>
              <div style="font-size:12px;color:var(--ink-2);">答對 ${dr.l12Ok}/${dr.l12Total} 題 ${dr.l12Score >= 70 ? "✓ 單科及格" : (dr.l12Score >= 60 ? "達 60 低標" : "未達 60 低標")}</div>
            </div>
            <div class="dual-score-box ${avgCls}">
              <div class="ds-lbl">雙科平均（簡章獲證判定）</div>
              <div class="ds-val">${dr.avgScore} 分</div>
              <div style="font-size:12px;color:var(--ink-2);">${dr.certified ? "🏆 符合經濟部獲證資格" : "需平均 ≥ 70 且每科 ≥ 60"}</div>
            </div>
          </div>
        `;
      }
      reportHtml = `
        <div class="report-card">
          <div class="report-top">
            <div>
              <div style="font-size:13px;color:var(--ink-3);margin-bottom:4px;">iPAS 模擬測驗成績報告 · ${esc(qz.title)}</div>
              <div class="score-big ${passed ? "pass" : "fail"}">${dr ? `平均 ${dr.avgScore}` : score} 分</div>
              <span class="verdict-badge ${passed ? "pass" : "fail"}">${esc(verdictMsg)}</span>
            </div>
            <div style="display:flex;gap:14px;flex-wrap:wrap;text-align:center;">
              <div class="stat-mini"><div class="stat-mini-val" style="color:var(--ok)">${okTotal}</div><div class="stat-mini-lbl">答對題數</div></div>
              <div class="stat-mini"><div class="stat-mini-val" style="color:var(--err)">${wrongTotal}</div><div class="stat-mini-lbl">答錯/未答</div></div>
              <div class="stat-mini"><div class="stat-mini-val">${formatTime(qz.elapsed)}</div><div class="stat-mini-lbl">作答耗時</div></div>
            </div>
          </div>
          ${dualBoxesHtml}
          <div style="font-size:13.5px;font-weight:700;margin-bottom:10px;">簡章四大評鑑主題落點分析（L111–L122）</div>
          <div class="ch-breakdown">
            ${chStats.map((c) => {
              const p = c.total ? Math.round((c.ok / c.total) * 100) : 0;
              return `
                <div class="ch-break-item">
                  <div class="ch-break-row"><span>${esc(c.name)}</span><span style="font-variant-numeric:tabular-nums;">${c.ok}/${c.total} (${p}%)</span></div>
                  <div class="bar-track" style="margin:0;height:6px;"><div class="bar-fill" style="width:${p}%;background:${p >= 70 ? "var(--ok)" : "var(--err)"}"></div></div>
                </div>
              `;
            }).join("")}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn ${qz.reviewFilter === "wrong" ? "btn-primary" : "btn-secondary"} btn-sm" data-action="set-review-filter" data-val="wrong">只檢討本次錯題 (${wrongTotal})</button>
            <button class="btn ${qz.reviewFilter === "all" ? "btn-primary" : "btn-secondary"} btn-sm" data-action="set-review-filter" data-val="all">檢討全部題目 (${qz.items.length})</button>
            <button class="btn btn-amber btn-sm" data-action="start-weakest">🎯 針對最弱章節補強 (20題)</button>
            <button class="btn btn-ghost btn-sm" data-action="exit-quiz">回到試卷列表</button>
            <button class="btn btn-ghost btn-sm" data-action="go-path">回到動態路徑</button>
          </div>
        </div>
      `;
    }

    const skipBtnLabel = prog.skipMastered
      ? `✨ 略過他處已答對：開${skippedMasteredCnt ? `（已略過 ${skippedMasteredCnt} 題）` : ""}`
      : `✨ 略過他處已答對：關${skippedMasteredCnt ? `（${skippedMasteredCnt} 題可略過）` : ""}`;

    const answeredCnt = qz.items.filter((q) => qz.picks[q.id]).length;
    const activeAnsweredCnt = activeItems.filter((q) => qz.picks[q.id]).length;
    const okCnt = activeItems.filter((q) => qz.picks[q.id] && isAnswerCorrect(q, qz.picks[q.id])).length;
    const errCnt = activeItems.filter((q) => qz.picks[q.id] && !isAnswerCorrect(q, qz.picks[q.id])).length;

    const headerHtml = `
      <div class="quiz-header-bar">
        <div class="quiz-title-group">
          <button class="btn btn-ghost btn-sm" data-action="exit-quiz">← 試卷列表</button>
          <span class="quiz-mode-tag ${qz.mode === "mock" ? "mock" : ""}">${qz.mode === "mock" ? (qz.submitted ? "模擬考檢討" : "實戰模擬考") : "逐題練習"}</span>
          <strong style="font-size:15px;">${esc(qz.title)}</strong>
          <span style="font-size:13px;color:var(--ink-3);font-variant-numeric:tabular-nums;">第 ${activeItems.length ? qz.idx + 1 : 0} / ${activeItems.length} 題</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${qz.mode === "practice" && qz.allowSkipMastered ? `<button class="btn ${prog.skipMastered ? "btn-primary" : "btn-ghost"} btn-sm" data-action="toggle-skip-mastered" title="開啟後自動略過您已在其他練習答對過的題目，專攻新題與錯題">${esc(skipBtnLabel)}</button>` : ""}
          ${qz.mode === "practice" ? `<button class="btn btn-ghost btn-sm" data-action="restart-quiz" title="清空本回練習畫面從第 1 題重練（不影響全站總刷題數與錯題本）">🔄 從頭重練</button>` : ""}
          <button class="btn ${cur && isCalcQuestion(cur) ? "btn-amber" : "btn-ghost"} btn-sm" data-action="toggle-calc" title="開啟或關閉 iPAS 國考模擬計算機">🧮 國考計算機</button>
          <button class="btn btn-ghost btn-sm" data-action="open-study-tab" data-arg="tables">📊 查必背表</button>
          ${qz.mode === "mock" && !qz.submitted ? `
            <span id="quizTimer" class="quiz-timer ${qz.secondsLeft <= 600 ? "warn" : ""}">⏱ ${formatTime(qz.secondsLeft)}</span>
            <button class="btn btn-primary btn-sm" data-action="submit-mock">交卷計分 (${answeredCnt}/${qz.items.length})</button>
          ` : ""}
        </div>
      </div>
    `;

    if (!cur) {
      if (qz.mode === "practice" && qz.allowSkipMastered && prog.skipMastered) {
        wrap.innerHTML = headerHtml + `
          <div class="empty-state">
            <h3 style="margin:0 0 8px;">🎉 本回全部 ${qz.items.length} 題您都已在其他練習答對過了！</h3>
            <p style="margin:0 0 14px;color:var(--ink-3);font-size:14px;">如果想把這份題組完整二刷一遍，隨時可以關閉「略過他處已答對」開關。</p>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
              <button class="btn btn-primary" data-action="toggle-skip-mastered">顯示全部 ${qz.items.length} 題重新複習</button>
              <button class="btn btn-secondary" data-action="exit-quiz">回到試卷列表</button>
            </div>
          </div>`;
        return;
      }
      wrap.innerHTML = reportHtml + `<div class="empty-state"><h3 style="margin:0 0 8px;">太棒了！本次全數答對 🎉</h3><button class="btn btn-primary" data-action="set-review-filter" data-val="all">檢視全部題目</button></div>`;
      return;
    }

    const pick = qz.picks[cur.id];
    const showFeedback = (qz.mode === "practice" && !!pick) || (qz.mode === "mock" && qz.submitted);
    const isStarred = !!prog.stars[cur.id];
    const prevGlobalRec = (qz.mode === "practice" && !pick) ? getEffectiveAnswered(cur) : null;
    const dupSessionsList = Array.isArray(cur.dupSessions) && cur.dupSessions.length >= 2 ? cur.dupSessions : [];
    const showDupBadge = dupSessionsList.length >= 2 && (qz.mode !== "mock" || qz.submitted);

    const optsHtml = cur.opts.map((optText, i) => {
      const letKey = LETTERS[i];
      let cls = "opt-btn";
      if (showFeedback) {
        if (cur.ans.includes(letKey)) cls += " correct";
        else if (pick === letKey) cls += " wrong";
      } else if (pick === letKey) cls += " selected";
      return `
        <button class="${cls}" data-action="pick-opt" data-key="${letKey}" ${showFeedback ? "disabled" : ""}>
          <span class="opt-key">${letKey}</span>
          <span class="opt-text">${esc(optText)}</span>
        </button>
      `;
    }).join("");

    let expHtml = "";
    if (showFeedback) {
      const isOk = pick ? isAnswerCorrect(cur, pick) : false;
      const verdictText = !pick
        ? `未作答 · 官方標準答案：${formatAnsLabel(cur)}`
        : isOk
          ? `✓ 答對！官方標準答案：${formatAnsLabel(cur)}`
          : `✗ 答錯（你選 ${pick}）· 官方標準答案：${formatAnsLabel(cur)}`;
      expHtml = `
        <div class="exp-box">
          <div class="exp-head">
            <span class="exp-verdict ${isOk ? "ok" : "err"}">${esc(verdictText)}</span>
            ${isEffectiveMistake(cur) ? `<button class="btn btn-ghost btn-sm" data-action="remove-mistake" data-qid="${cur.id}">✓ 移出錯題本</button>` : ""}
          </div>
          ${cur.note ? `<div class="q-errata-banner" style="margin:0 0 10px;">📌 ${esc(cur.note)}</div>` : ""}
          <div class="exp-body">${formatExpHtml(cur.exp)}</div>
          ${cur.alsoIn.length ? `<div class="exp-siblings">🔁 相同考點亦出現於歷屆：${cur.alsoIn.map((x) => x.replace("-", "年第").replace("-", "次 #")).join("、")}</div>` : ""}
          ${renderAiTutorBox(cur, pick)}
        </div>
      `;
    }

    const qCardHtml = `
      <div class="question-card">
        <div class="q-meta-row">
          <div class="q-tags">
            <span class="subj-badge ${cur.subject === "L11" ? "subj-badge-l11" : "subj-badge-l12"}">${esc(cur.subject || "L11")}</span>
            ${cur.syllabus ? `<span class="syllabus-pill">${esc(cur.syllabus)}</span>` : ""}
            ${cur.isAiGenerated ? `<span class="subj-badge subj-badge-ai">🤖 AI 即時生成</span>` : (cur.isGenerated ? `<span class="subj-badge subj-badge-gen">⚡ 動態算式生成</span>` : `<span class="tag">${esc(cur.sessionTitle || cur.session)} #${cur.num}</span>`)}
            <span class="tag tag-ch">${esc(cur.chapterName)}</span>
            ${showDupBadge ? `<span class="tag tag-hot">🔥 歷屆出現 ${dupSessionsList.length} 次：${esc(dupSessionsList.join("、"))}</span>` : ""}
            ${prevGlobalRec ? `<span class="tag ${prevGlobalRec.ok ? "tag-hist-ok" : "tag-hist-err"}" title="此紀錄來自您先前的其他練習，本回保持空白讓您獨立驗收">${prevGlobalRec.ok ? "✓ 曾於他處答對" : "⚠ 曾於他處答錯"}</span>` : ""}
            ${showFeedback && cur.note ? `<span class="tag tag-errata">📌 官方修正/送分</span>` : ""}
          </div>
          <button class="btn btn-ghost btn-sm" data-action="toggle-star" data-qid="${cur.id}">${isStarred ? "★ 已收藏" : "☆ 收藏"}</button>
        </div>
        ${isCalcQuestion(cur) ? `
          <div class="calc-hint-bar">
            <span>🧮 <strong>計算題小提醒：</strong>考場可攜帶國考計算機，算完記得檢查單位（kg → 公噸 <code>÷ 1,000</code>）與四捨五入位數！</span>
            <button type="button" class="btn btn-amber btn-sm" data-action="open-calc">開啟計算機小工具</button>
          </div>
        ` : ""}
        <div class="q-stem">${qz.idx + 1}. ${esc(cur.q)}</div>
        <div class="opt-list">${optsHtml}</div>
        ${expHtml}
        <div class="quiz-nav-footer">
          <div style="display:flex;gap:8px;">
            <button class="btn btn-secondary" data-action="prev-q" ${qz.idx === 0 ? "disabled" : ""}>← 上一題</button>
            <button class="btn btn-primary" data-action="next-q" ${qz.idx >= activeItems.length - 1 ? "disabled" : ""}>下一題 →</button>
          </div>
          <span class="kbd-hint">快捷鍵：A–D / 1–4 作答 · ← / → 換題 · S 收藏</span>
        </div>
      </div>
    `;

    const matrixHtml = `
      <aside class="matrix-card">
        <div class="matrix-head">
          <span>題號導覽</span>
          <span style="font-size:12px;color:var(--ink-3);font-variant-numeric:tabular-nums;">${activeAnsweredCnt}/${activeItems.length} 已答</span>
        </div>
        <div class="matrix-stats">
          <div class="mstat"><strong>${activeItems.length - activeAnsweredCnt}</strong>未答</div>
          <div class="mstat ok"><strong>${qz.mode === "mock" && !qz.submitted ? "—" : okCnt}</strong>答對</div>
          <div class="mstat err"><strong>${qz.mode === "mock" && !qz.submitted ? "—" : errCnt}</strong>答錯</div>
        </div>
        <div class="matrix-grid">
          ${activeItems.map((q, i) => {
            const p = qz.picks[q.id];
            const prevG = (qz.mode === "practice" && !p) ? getEffectiveAnswered(q) : null;
            let cls = "m-cell";
            if (i === qz.idx) cls += " current";
            if (p) {
              if (qz.mode === "mock" && !qz.submitted) cls += " answered";
              else cls += isAnswerCorrect(q, p) ? " ok" : " err";
            } else if (qz.mode === "mock" && qz.submitted) cls += " err";
            if (prog.stars[q.id]) cls += " starred";
            const tip = `${q.session} #${q.num}${prevG ? (prevG.ok ? "（曾於他處答對）" : "（曾於他處答錯）") : ""}`;
            return `<button class="${cls}" data-action="jump-q" data-i="${i}" title="${esc(tip)}">${i + 1}</button>`;
          }).join("")}
        </div>
      </aside>
    `;

    wrap.innerHTML = reportHtml + headerHtml + `<div class="quiz-layout"><div>${qCardHtml}</div>${matrixHtml}</div>`;
  }

  function handlePickOption(letKey) {
    const qz = state.quiz;
    if (!qz) return;
    const activeItems = getActiveQuizItems(qz);
    const cur = activeItems[qz.idx];
    if (!cur) return;
    if (qz.mode === "practice" && qz.picks[cur.id]) return;
    if (qz.mode === "mock" && qz.submitted) return;

    qz.picks[cur.id] = letKey;
    if (qz.mode === "practice") {
      const ok = isAnswerCorrect(cur, letKey);
      prog.answered[cur.id] = { pick: letKey, ok, ts: Date.now() };
      if (!ok) prog.mistakes[cur.id] = true;
      if (qz.quizKey) {
        if (!prog.quizPicks) prog.quizPicks = {};
        if (!prog.quizPicks[qz.quizKey]) prog.quizPicks[qz.quizKey] = {};
        prog.quizPicks[qz.quizKey][cur.id] = letKey;
      }
      saveProgress();
      saveQuizResume();
      trackEvent("question_answer", {
        question_id: cur.id,
        session_id: cur.session,
        chapter: cur.chapter,
        is_correct: ok
      });
    } else if (qz.mode === "mock") {
      saveLastActiveQuiz();
    }
    renderActiveQuiz();
    if (qz.mode === "practice" && window.innerWidth <= 768) {
      requestAnimationFrame(() => scrollExplanationIntoView());
    }
  }

  function scrollExplanationIntoView() {
    const expEl = $("#quizWorkspace .exp-box");
    const footEl = $("#quizWorkspace .quiz-nav-footer");
    if (!expEl) return;
    const header = $(".topbar");
    const topbarH = header ? header.offsetHeight : 54;
    const bottomNavH = window.innerWidth <= 640 ? 74 : 18;
    const expRect = expEl.getBoundingClientRect();
    const footRect = footEl ? footEl.getBoundingClientRect() : expRect;
    const expTopDoc = expRect.top + window.scrollY;
    const footBottomDoc = footRect.bottom + window.scrollY;
    const visibleBottomOffset = window.innerHeight - bottomNavH - 18;
    // Frame the explanation box in the middle while keeping prev/next buttons right above the mobile bottom bar
    let targetY = footBottomDoc - visibleBottomOffset;
    const maxTopY = expTopDoc - topbarH - 12;
    if (targetY > maxTopY) targetY = maxTopY;
    if (targetY > window.scrollY + 8) {
      window.scrollTo({ top: Math.max(0, Math.round(targetY)), behavior: "smooth" });
    }
  }

  // ==================== VIEW 4: SEARCH & MISTAKE BANK ====================
  function getRawFilteredBankQuestions() {
    const qStr = state.bankQuery.trim().toLowerCase();
    return DB.questions.filter((q) => {
      if (state.bankFilter === "mistakes" && !isEffectiveMistake(q)) return false;
      if (state.bankFilter === "stars" && !prog.stars[q.id]) return false;
      if (state.bankFilter === "highfreq" && !isCalcQuestion(q)) return false;
      if (state.bankFilter === "calc" && !isCalcQuestion(q)) return false;
      if (state.bankFilter === "calc" && !q.note) return false;
      if (state.bankYear !== "all" && q.sessionType !== state.bankYear) return false;
      if (state.bankCh !== "all" && q.chapter !== state.bankCh) return false;
      if (qStr) {
        const hay = `${q.q} ${q.opts.join(" ")} ${q.exp} ${q.session} ${q.syllabus || ""} ${q.subject || ""}`.toLowerCase();
        if (!hay.includes(qStr)) return false;
      }
      return true;
    });
  }

  function getFilteredBankQuestions() {
    const raw = getRawFilteredBankQuestions();
    return state.bankDedupe ? dedupeQuestions(raw) : raw;
  }

  function getBankDrillMeta(list) {
    const term = state.bankQuery.trim();
    const dFlag = state.bankDedupe ? 1 : 0;
    const isDynamicList = state.bankFilter === "mistakes" || state.bankFilter === "stars";
    let quizKey = null;
    if (!isDynamicList) {
      if (!term && state.bankFilter === "highfreq" && state.bankYear === "all" && state.bankCh === "all" && state.bankDedupe) {
        quizKey = "highfreq:all";
      } else if (!term) {
        quizKey = `bank:${state.bankFilter}|y=${state.bankYear}|c=${state.bankCh}|d=${dFlag}`;
      } else {
        const normTerm = term.toLowerCase().slice(0, 40);
        quizKey = `bank:q:${normTerm}|f=${state.bankFilter}|y=${state.bankYear}|c=${state.bankCh}|d=${dFlag}`;
      }
    }
    let title = `題庫篩選測驗（${list.length} 題）`;
    if (term) {
      title = `搜題測驗「${term.slice(0, 20)}」（${list.length} 題）`;
    } else if (state.bankFilter === "all" && state.bankYear === "all" && state.bankCh === "all") {
      title = `全部題庫測驗（${list.length} 題）`;
    } else if (state.bankFilter === "mistakes") {
      title = `錯題本測驗（${list.length} 題）`;
    } else if (state.bankFilter === "stars") {
      title = `收藏夾測驗（${list.length} 題）`;
    } else if (state.bankFilter === "highfreq") {
      title = `計算題精選測驗（${list.length} 題）`;
    } else if (state.bankFilter === "calc") {
      title = `計算題精選測驗（${list.length} 題）`;
    }
    let doneCount = 0;
    if (quizKey && prog.quizPicks && prog.quizPicks[quizKey]) {
      const savedMap = prog.quizPicks[quizKey];
      list.forEach((q) => {
        if (savedMap[q.id]) doneCount++;
      });
    }
    return { quizKey, title, fresh: isDynamicList, doneCount };
  }

  function triggerBankResultsFocus() {
    const head = $("#bankResultsHead");
    if (!head) return;
    head.classList.remove("flash");
    void head.offsetWidth;
    head.classList.add("flash");
    const rect = head.getBoundingClientRect();
    if (rect.top < 72 || rect.top > window.innerHeight * 0.72) {
      const y = Math.max(0, window.scrollY + rect.top - 78);
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  }

  function renderBank() {
    // 1. Render Top 3 Review Hero Cards: Mistakes, Stars, High-Freq
    const heroEl = $("#bankHeroCards");
    if (heroEl) {
      const misCnt = getUniqueMistakeCount();
      const starCnt = getUniqueStarCount();
      const hfCnt = HIGH_FREQ_QS.length;
      const isMisActive = state.bankActivated && state.bankFilter === "mistakes";
      const isStarActive = state.bankActivated && state.bankFilter === "stars";
      const isHfActive = state.bankActivated && state.bankFilter === "highfreq";
      heroEl.innerHTML = `
        <article class="bank-hero-card hero-mistakes ${isMisActive ? "active" : ""}">
          <div>
            <div class="bank-hero-top">
              <div>
                <div class="bank-hero-kicker">
                  <span>MISTAKE NOTEBOOK</span>
                  ${isMisActive ? `<span class="bank-hero-active-pill">✓ 顯示中</span>` : ""}
                </div>
                <h3 class="bank-hero-title">📕 我的自動錯題本</h3>
              </div>
              <div class="bank-hero-badge">
                <span class="bank-hero-count">${misCnt}</span>
                <span class="bank-hero-unit">題待消滅</span>
              </div>
            </div>
            <p class="bank-hero-desc" style="margin-top:8px;">
              ${misCnt > 0
                ? "答錯題自動收錄並合併跨屆重複，反覆特訓到全對即可移出，考前補弱最有效。"
                : "目前錯題本是空的！開始練習考古題時，答錯的題目會自動歸檔到這裡。"}
            </p>
          </div>
          <div class="bank-hero-actions">
            <button type="button" class="btn btn-err btn-sm" data-action="start-mistakes" ${misCnt === 0 ? "disabled" : ""}>⚡ 錯題特訓${misCnt > 0 ? ` (${misCnt})` : ""}</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="focus-bank-filter" data-filter="mistakes">${isMisActive ? "✓ 檢視中" : "查看清單 ↓"}</button>
          </div>
        </article>

        <article class="bank-hero-card hero-stars ${isStarActive ? "active" : ""}">
          <div>
            <div class="bank-hero-top">
              <div>
                <div class="bank-hero-kicker">
                  <span>BOOKMARKED</span>
                  ${isStarActive ? `<span class="bank-hero-active-pill">✓ 顯示中</span>` : ""}
                </div>
                <h3 class="bank-hero-title">⭐ 我的題目收藏夾</h3>
              </div>
              <div class="bank-hero-badge">
                <span class="bank-hero-count">${starCnt}</span>
                <span class="bank-hero-unit">題已收藏</span>
              </div>
            </div>
            <p class="bank-hero-desc" style="margin-top:8px;">
              ${starCnt > 0
                ? "手動標記星號的必考重點與易混淆題，考前 10 分鐘搭通勤速讀掃瞄最省時。"
                : "作答或搜題時點擊「☆ 收藏」，就能把容易搞混的陷阱題收到這張精華卡。"}
            </p>
          </div>
          <div class="bank-hero-actions">
            <button type="button" class="btn btn-amber btn-sm" data-action="start-stars" ${starCnt === 0 ? "disabled" : ""}>⚡ 收藏測驗${starCnt > 0 ? ` (${starCnt})` : ""}</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="focus-bank-filter" data-filter="stars">${isStarActive ? "✓ 檢視中" : "查看清單 ↓"}</button>
          </div>
        </article>

        <article class="bank-hero-card hero-highfreq ${isHfActive ? "active" : ""}">
          <div>
            <div class="bank-hero-top">
              <div>
                <div class="bank-hero-kicker">
                  <span>DYNAMIC CALC ENGINE</span>
                  ${isHfActive ? `<span class="bank-hero-active-pill">✓ 顯示中</span>` : ""}
                </div>
                <h3 class="bank-hero-title">🧮 碳排計算＆動態出題</h3>
              </div>
              <div class="bank-hero-badge">
                <span class="bank-hero-count">∞</span>
                <span class="bank-hero-unit">無限生成</span>
              </div>
            </div>
            <p class="bank-hero-desc" style="margin-top:8px;">
              收錄 ${hfCnt} 題站內計算精選，更可隨時一鍵啟動無限動態計算工廠（每次全新數字與係數表）！
            </p>
          </div>
          <div class="bank-hero-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="start-dynamic-calc" data-count="15">🧮 動態算式 (15題)</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="focus-bank-filter" data-filter="calc">${state.bankFilter === "calc" ? "✓ 檢視中" : "站內計算題 ↓"}</button>
          </div>
        </article>
      `;
    }

    // 2. Sync Search Input, Clear Button, Errata Pill & Empty Search Hint
    const searchInp = $("#bankSearchInput");
    if (searchInp && searchInp.value !== state.bankQuery) {
      searchInp.value = state.bankQuery;
    }
    const clearBtn = $("#bankClearBtn");
    if (clearBtn) {
      const hasTyped = searchInp ? searchInp.value.length > 0 : state.bankQuery.length > 0;
      clearBtn.style.display = hasTyped ? "inline-flex" : "none";
    }
    const allBtn = $("#bankAllBtn");
    if (allBtn) {
      allBtn.classList.toggle("active", state.bankActivated && state.bankFilter === "all");
    }
    const errataBtn = $("#bankCalcFilterBtn");
    if (errataBtn) {
      errataBtn.classList.toggle("active", state.bankActivated && state.bankFilter === "calc");
    }
    const hintEl = $("#bankSearchHint");
    if (hintEl) {
      hintEl.style.display = state.bankEmptySearchHint ? "block" : "none";
    }

    // 3. Do NOT show any questions until user clicks Search or a Hero Card / Errata
    const secEl = $("#bankResultsSection");
    if (!state.bankActivated) {
      if (secEl) secEl.style.display = "none";
      $("#bankResults").innerHTML = "";
      $("#bankPager").innerHTML = "";
      return;
    }
    if (secEl) secEl.style.display = "block";

    const rawList = getRawFilteredBankQuestions();
    const list = state.bankDedupe ? dedupeQuestions(rawList) : rawList;
    const mergedCnt = rawList.length - list.length;
    const perPage = 25;
    const totalPages = Math.max(1, Math.ceil(list.length / perPage));
    if (state.bankPage > totalPages) state.bankPage = totalPages;
    const slice = list.slice((state.bankPage - 1) * perPage, state.bankPage * perPage);

    const term = state.bankQuery.trim();
    const filterTitleMap = {
      all: { full: (state.bankYear !== "all" || state.bankCh !== "all") ? "🔎 條件篩選結果" : "📋 全部題庫瀏覽", short: "" },
      mistakes: { full: "📕 我的錯題本清單", short: "錯題本" },
      stars: { full: "⭐ 我的收藏夾清單", short: "收藏夾" },
      highfreq: { full: "🔥 高頻重複必考題清單（≥2 次）", short: "高頻重複題" },
      errata: { full: "📌 官方修正／送分題清單", short: "官方修正題" }
    };
    const fMeta = filterTitleMap[state.bankFilter] || filterTitleMap.all;

    const headEl = $("#bankResultsHead");
    if (headEl) {
      headEl.classList.toggle("is-search", !!term);
      headEl.classList.toggle("is-mistakes", !term && state.bankFilter === "mistakes");
      headEl.classList.toggle("is-stars", !term && state.bankFilter === "stars");
    }

    const titleEl = $("#bankResultsTitle");
    if (titleEl) {
      const mainHeading = term
        ? `🔎 ${fMeta.short ? fMeta.short + "搜尋結果" : "搜尋結果"}：「${esc(term)}」`
        : fMeta.full;
      const scopeTags = [];
      if (state.bankYear !== "all") scopeTags.push(`<span class="bank-title-tag">${esc(state.bankYear)} 年</span>`);
      if (state.bankCh !== "all") {
        const ci = CH_IDS.indexOf(state.bankCh);
        if (ci >= 0) scopeTags.push(`<span class="bank-title-tag">${esc(CH_NAMES[ci])}</span>`);
      }
      if (state.bankSpeedRead) {
        scopeTags.push(`<span class="bank-title-tag" style="background:var(--amber-bg);color:var(--amber);border-color:var(--amber-border);">📱 通勤速讀中</span>`);
      }
      titleEl.innerHTML = `${mainHeading}${scopeTags.join("")}`;
    }

    $("#bankCountInfo").textContent = state.bankDedupe
      ? (mergedCnt > 0
        ? `共找到 ${list.length} 題不重複（已整合 ${mergedCnt} 題跨屆重複，原始 ${rawList.length} 題）`
        : `共找到 ${list.length} 題不重複`)
      : `共找到 ${list.length} 題（含跨屆重複）`;

    const drillBtn = $("#bankDrillBtn");
    if (drillBtn) {
      const dm = getBankDrillMeta(list);
      drillBtn.disabled = list.length === 0;
      if (list.length === 0) {
        drillBtn.textContent = "▶ 進行測驗";
      } else if (dm.doneCount > 0 && dm.doneCount < list.length) {
        drillBtn.textContent = `▶ 繼續測驗（已答 ${dm.doneCount} / ${list.length} 題）`;
      } else if (dm.doneCount >= list.length) {
        drillBtn.textContent = `▶ 進行測驗（已完成 ${list.length} 題）`;
      } else {
        drillBtn.textContent = `▶ 進行測驗（${list.length} 題）`;
      }
    }

    // 4. Sync Display Mode Switches (preserve inner .mini-switch span)
    const ddBtn = $("#dedupeToggleBtn");
    if (ddBtn) {
      ddBtn.classList.toggle("on", !!state.bankDedupe);
      ddBtn.setAttribute("aria-checked", state.bankDedupe ? "true" : "false");
    }
    const srBtn = $("#speedReadToggleBtn");
    if (srBtn) {
      srBtn.classList.toggle("on", !!state.bankSpeedRead);
      srBtn.setAttribute("aria-checked", state.bankSpeedRead ? "true" : "false");
    }

    const resEl = $("#bankResults");
    if (!slice.length) {
      let emptyMsg = "找不到符合條件的題目，請調整搜尋關鍵字或篩選條件。";
      let showResetBtn = true;
      if (!term && state.bankYear === "all" && state.bankCh === "all") {
        if (state.bankFilter === "mistakes") {
          emptyMsg = "目前錯題本是空的 🎉 刷題時答錯的題目會自動收錄進來！";
          showResetBtn = false;
        } else if (state.bankFilter === "stars") {
          emptyMsg = "目前收藏夾是空的 ⭐ 作答或搜題時點擊「☆ 收藏」就能加入考前複習清單！";
          showResetBtn = false;
        }
      }
      resEl.innerHTML = `
        <div class="empty-state">
          <div style="margin-bottom:${showResetBtn ? "12px" : "0"};">${emptyMsg}</div>
          ${showResetBtn ? `<button type="button" class="btn btn-secondary btn-sm" data-action="close-bank-results">↺ 清除並收合結果</button>` : ""}
        </div>`;
      $("#bankPager").innerHTML = "";
      return;
    }

    resEl.innerHTML = slice.map((q) => {
      const isStar = !!prog.stars[q.id];
      const isMis = isEffectiveMistake(q);
      const ansList = Array.isArray(q.ans) ? q.ans : String(q.ans).split("");
      const correctOptsText = ansList.map((k) => {
        const idx = LETTERS.indexOf(k);
        return idx >= 0 && q.opts[idx] ? `(${k}) ${q.opts[idx]}` : `(${k})`;
      }).join(" ／ ");

      const bankDupTag = Array.isArray(q.dupSessions) && q.dupSessions.length >= 2
        ? `<span class="tag tag-hot">🔥 歷屆 ${q.dupSessions.length} 次：${esc(q.dupSessions.join("、"))}</span>`
        : "";

      if (state.bankSpeedRead) {
        return `
          <article class="search-item" style="padding:14px 16px;">
            <div class="q-meta-row" style="margin-bottom:6px;padding-bottom:6px;">
              <div class="q-tags">
                <span class="tag">${q.year}年第${q.round}次 #${q.num}</span>
                <span class="tag tag-ch">${esc(q.chapterName)}</span>
                ${bankDupTag}
                ${isMis ? `<span class="tag" style="background:var(--err-bg);color:var(--err);">錯題</span>` : ""}
              </div>
              <div style="display:flex;gap:6px;">
                ${isMis ? `<button class="btn btn-ghost btn-sm" data-action="remove-mistake-bank" data-qid="${q.id}">移出錯題</button>` : ""}
                <button class="btn btn-ghost btn-sm" data-action="toggle-star-bank" data-qid="${q.id}">${isStar ? "★" : "☆"}</button>
              </div>
            </div>
            <div style="font-weight:700;font-size:15px;line-height:1.55;margin-bottom:8px;">${highlightText(q.q, state.bankQuery)}</div>
            <div style="background:var(--ok-bg);border:1px solid var(--ok-border);border-radius:8px;padding:8px 12px;font-size:14px;color:var(--ok);font-weight:700;margin-bottom:6px;">
              ✓ 正解：${highlightText(correctOptsText, state.bankQuery)}
            </div>
            <div style="font-size:13px;color:var(--ink-2);line-height:1.6;">${formatExpHtml(q.exp, state.bankQuery)}</div>
          </article>
        `;
      }

      return `
        <article class="search-item">
          <div class="q-meta-row" style="margin-bottom:10px;padding-bottom:8px;">
            <div class="q-tags">
              <span class="tag">${q.year}年第${q.round}次 #${q.num}（${esc(q.org)}）</span>
              <span class="tag tag-ch">${esc(q.chapterName)}</span>
              ${bankDupTag}
              ${q.note ? `<span class="tag tag-errata">📌 ${esc(q.note)}</span>` : ""}
              ${isMis ? `<span class="tag" style="background:var(--err-bg);color:var(--err);">錯題</span>` : ""}
            </div>
            <div style="display:flex;gap:6px;">
              ${isMis ? `<button class="btn btn-ghost btn-sm" data-action="remove-mistake-bank" data-qid="${q.id}">移出錯題</button>` : ""}
              <button class="btn btn-ghost btn-sm" data-action="toggle-star-bank" data-qid="${q.id}">${isStar ? "★ 已收藏" : "☆ 收藏"}</button>
            </div>
          </div>
          <div style="font-weight:600;font-size:15.5px;margin-bottom:8px;">${highlightText(q.q, state.bankQuery)}</div>
          <div class="search-opts">
            ${q.opts.map((o, i) => {
              const k = LETTERS[i];
              return `<div class="search-opt ${q.ans.includes(k) ? "ans" : ""}">(${k}) ${highlightText(o, state.bankQuery)}</div>`;
            }).join("")}
          </div>
          <div style="font-size:13.5px;color:var(--ink-2);background:var(--bg);padding:10px 13px;border-radius:8px;margin-top:8px;">
            <div style="color:var(--ok);font-weight:700;margin-bottom:5px;">✓ 正解 ${esc(formatAnsLabel(q))}</div>
            ${formatExpHtml(q.exp, state.bankQuery)}
            ${q.alsoIn.length ? `<div class="exp-siblings" style="margin-top:8px;">🔁 相同考點亦出現於歷屆：${q.alsoIn.map((x) => x.replace("-", "年第").replace("-", "次 #")).join("、")}</div>` : ""}
          </div>
        </article>
      `;
    }).join("");

    $("#bankPager").innerHTML = totalPages > 1 ? `
      <div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-top:16px;">
        <button class="btn btn-secondary btn-sm" data-action="bank-page" data-p="${state.bankPage - 1}" ${state.bankPage <= 1 ? "disabled" : ""}>← 上一頁</button>
        <span style="font-size:13.5px;color:var(--ink-2);font-variant-numeric:tabular-nums;">第 ${state.bankPage} / ${totalPages} 頁</span>
        <button class="btn btn-secondary btn-sm" data-action="bank-page" data-p="${state.bankPage + 1}" ${state.bankPage >= totalPages ? "disabled" : ""}>下一頁 →</button>
      </div>
    ` : "";
  }

  // ==================== VIEW 5: INTERACTIVE PASS PLAZA ====================
  const AV_SKINS = [
    { name: "白皙", hex: "#FFE2C8", shade: "#F2C6A2" },
    { name: "自然", hex: "#F5C7A3", shade: "#E0AB82" },
    { name: "健康", hex: "#D89E72", shade: "#BF8457" },
    { name: "小麥", hex: "#A87049", shade: "#8D5936" }
  ];
  const AV_SHIRTS = [
    { name: "永續綠", hex: "#1D6B4F" },
    { name: "晴空藍", hex: "#2B6CB0" },
    { name: "元氣紅", hex: "#D64545" },
    { name: "陽光橘", hex: "#D9822B" },
    { name: "薰衣紫", hex: "#6B46C1" },
    { name: "酷曜黑", hex: "#2D3748" }
  ];
  const AV_HAIRS = ["經典短髮", "蓬鬆波波", "俐落側分", "雙丸元氣", "刺蝟短髮", "氣質長髮"];
  const AV_ACCS = ["無配件", "👓 圓框眼鏡", "🎓 學士帽", "🎀 必勝頭帶", "🌱 永續嫩芽"];
  const AV_MOODS = ["😊 微笑", "😄 開懷", "😎 自信", "✨ 星星眼"];

  function renderAvatarSvg(rawAv, size = 64) {
    const av = rawAv || {};
    const skin = AV_SKINS[Number(av.skin) % AV_SKINS.length] || AV_SKINS[1];
    const shirt = AV_SHIRTS[Number(av.shirt) % AV_SHIRTS.length] || AV_SHIRTS[0];
    const hair = ((Number(av.hair) || 0) % AV_HAIRS.length + AV_HAIRS.length) % AV_HAIRS.length;
    const acc = ((Number(av.acc) || 0) % AV_ACCS.length + AV_ACCS.length) % AV_ACCS.length;
    const mood = ((Number(av.mood) || 0) % AV_MOODS.length + AV_MOODS.length) % AV_MOODS.length;
    const hairCol = hair === 1 ? "#4A3123" : hair === 5 ? "#38261E" : "#252120";
    const hairHi = hair === 1 ? "#6B4A37" : "#403937";

    // Back hair layer (behind head & neck)
    let backHair = "";
    if (hair === 1) {
      backHair = `<path d="M18,34 C16,16 26,10 40,10 C54,10 64,16 62,34 L63,49 C63,53 56,55 54,51 L26,51 C24,55 17,53 17,49 Z" fill="${hairCol}"/>`;
    } else if (hair === 3) {
      backHair = `<circle cx="17" cy="22" r="8" fill="${hairCol}"/><circle cx="63" cy="22" r="8" fill="${hairCol}"/><circle cx="17" cy="22" r="8.6" fill="none" stroke="#F6C945" stroke-width="1.4" stroke-dasharray="6 18"/>`;
    } else if (hair === 5) {
      backHair = `<path d="M19,29 C18,13 27,9 40,9 C53,9 62,13 61,29 L64,62 C64,66 56,67 54,63 L26,63 C24,67 16,66 16,62 Z" fill="${hairCol}"/>`;
    }

    // Front hair bangs
    let frontHair = "";
    if (hair === 0) {
      frontHair = `<path d="M21,34 C20,18 29,12 40,12 C51,12 60,18 59,34 C55,26 49,23 40,23 C31,23 25,26 21,34 Z" fill="${hairCol}"/>
                   <path d="M29,16 Q40,13 50,17" stroke="${hairHi}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    } else if (hair === 1) {
      frontHair = `<path d="M20,33 C21,17 29,12 40,12 C51,12 59,17 60,33 C54,27 48,25 40,25 C32,25 26,27 20,33 Z" fill="${hairCol}"/>`;
    } else if (hair === 2) {
      frontHair = `<path d="M21,34 C20,17 30,11 42,11 C53,11 60,18 59,34 C54,24 44,21 31,26 L26,30 Z" fill="${hairCol}"/>
                   <path d="M34,15 Q45,14 53,20" stroke="${hairHi}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    } else if (hair === 3) {
      frontHair = `<path d="M21,33 C22,17 29,12 40,12 C51,12 58,17 59,33 C52,25 46,24 40,24 C34,24 28,25 21,33 Z" fill="${hairCol}"/>`;
    } else if (hair === 4) {
      frontHair = `<path d="M20,34 L18,22 L27,23 L29,11 L37,19 L43,9 L48,19 L56,13 L56,23 L62,24 L59,34 C53,25 47,23 40,23 C33,23 27,25 20,34 Z" fill="${hairCol}"/>`;
    } else {
      frontHair = `<path d="M21,35 C21,17 29,11 40,11 C51,11 59,17 59,35 C55,24 48,22 40,25 C32,22 25,24 21,35 Z" fill="${hairCol}"/>`;
    }

    // Face eyes & mouth by mood
    let face = "";
    if (mood === 0) {
      face = `
        <circle cx="33" cy="36" r="2.6" fill="#1F2421"/>
        <circle cx="47" cy="36" r="2.6" fill="#1F2421"/>
        <circle cx="33.9" cy="35.1" r="0.9" fill="#FFF"/>
        <circle cx="47.9" cy="35.1" r="0.9" fill="#FFF"/>
        <ellipse cx="27.5" cy="41.5" rx="3.2" ry="1.8" fill="#F48B8B" opacity="0.45"/>
        <ellipse cx="52.5" cy="41.5" rx="3.2" ry="1.8" fill="#F48B8B" opacity="0.45"/>
        <path d="M35,44 Q40,48.5 45,44" stroke="#3A2820" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    } else if (mood === 1) {
      face = `
        <path d="M29.5,36.5 Q33,32.5 36.5,36.5" stroke="#1F2421" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <path d="M43.5,36.5 Q47,32.5 50.5,36.5" stroke="#1F2421" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <ellipse cx="27" cy="41.5" rx="3.4" ry="2" fill="#F48B8B" opacity="0.55"/>
        <ellipse cx="53" cy="41.5" rx="3.4" ry="2" fill="#F48B8B" opacity="0.55"/>
        <path d="M34,43 Q40,51 46,43 Z" fill="#C94A4A" stroke="#3A2820" stroke-width="1.4" stroke-linejoin="round"/>`;
    } else if (mood === 2) {
      face = `
        <path d="M29,31.5 L36.5,33" stroke="#252120" stroke-width="2" stroke-linecap="round"/>
        <path d="M51,31.5 L43.5,33" stroke="#252120" stroke-width="2" stroke-linecap="round"/>
        <circle cx="33" cy="36.5" r="2.5" fill="#1F2421"/>
        <circle cx="47" cy="36.5" r="2.5" fill="#1F2421"/>
        <circle cx="33.8" cy="35.6" r="0.8" fill="#FFF"/>
        <circle cx="47.8" cy="35.6" r="0.8" fill="#FFF"/>
        <path d="M35.5,45 Q41.5,47.5 46,43.5" stroke="#3A2820" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    } else {
      face = `
        <circle cx="33" cy="36" r="3.2" fill="#1F2421"/>
        <circle cx="47" cy="36" r="3.2" fill="#1F2421"/>
        <circle cx="34.2" cy="34.8" r="1.2" fill="#FFF"/>
        <circle cx="48.2" cy="34.8" r="1.2" fill="#FFF"/>
        <circle cx="31.8" cy="37.2" r="0.6" fill="#FFE680"/>
        <circle cx="45.8" cy="37.2" r="0.6" fill="#FFE680"/>
        <ellipse cx="27" cy="41.5" rx="3.3" ry="1.8" fill="#F48B8B" opacity="0.5"/>
        <ellipse cx="53" cy="41.5" rx="3.3" ry="1.8" fill="#F48B8B" opacity="0.5"/>
        <path d="M36,44.5 Q38,47 40,45 Q42,47 44,44.5" stroke="#3A2820" stroke-width="1.9" fill="none" stroke-linecap="round"/>`;
    }

    // Accessories layer
    let accSvg = "";
    if (acc === 1) {
      accSvg = `
        <circle cx="32.5" cy="36" r="5.6" fill="rgba(255,255,255,0.22)" stroke="#263130" stroke-width="1.8"/>
        <circle cx="47.5" cy="36" r="5.6" fill="rgba(255,255,255,0.22)" stroke="#263130" stroke-width="1.8"/>
        <line x1="38.1" y1="36" x2="41.9" y2="36" stroke="#263130" stroke-width="1.8"/>`;
    } else if (acc === 2) {
      accSvg = `
        <polygon points="40,3 63,11 40,19 17,11" fill="#1E2C3A" stroke="#0F172A" stroke-width="1.2"/>
        <path d="M27,15 L27,21 Q40,25 53,21 L53,15" fill="#26384A"/>
        <path d="M58,12 L61,24" stroke="#F4B942" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="61" cy="25" r="2.2" fill="#F4B942"/>`;
    } else if (acc === 3) {
      accSvg = `
        <path d="M21,26 Q40,20 59,26 L59,30.5 Q40,24.5 21,30.5 Z" fill="#D93829"/>
        <circle cx="40" cy="25.5" r="3" fill="#FFF7E6"/>
        <path d="M59,28 L66,25 L64,31 Z" fill="#D93829"/>`;
    } else if (acc === 4) {
      accSvg = `
        <path d="M40,14 Q40,6 44,4" stroke="#2B8A4E" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <path d="M40,11 C32,10 31,4 38,5 C40,5.5 40,9 40,11 Z" fill="#46B86E"/>
        <path d="M41,9 C48,8 50,2 43,3 C41,3.5 41,7 41,9 Z" fill="#2F9E59"/>`;
    }

    const w = Math.round(size * (80 / 96));
    return `
      <svg width="${w}" height="${size}" viewBox="0 0 80 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        ${backHair}
        <!-- Shoes -->
        <ellipse cx="33" cy="85" rx="6" ry="3.8" fill="#263038"/>
        <ellipse cx="47" cy="85" rx="6" ry="3.8" fill="#263038"/>
        <!-- Body (rounded capsule) -->
        <rect x="24" y="56" width="32" height="27" rx="13" fill="${shirt.hex}"/>
        <path d="M34,56 L40,63 L46,56" fill="rgba(255,255,255,0.85)"/>
        <path d="M28,62 C28,59 31,58 34,58" stroke="rgba(255,255,255,0.22)" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <!-- Floating Character Hands -->
        <circle cx="19" cy="70" r="4.6" fill="${skin.hex}" stroke="${skin.shade}" stroke-width="1"/>
        <circle cx="61" cy="70" r="4.6" fill="${skin.hex}" stroke="${skin.shade}" stroke-width="1"/>
        <!-- Neck & Ears -->
        <rect x="35.5" y="51" width="9" height="7" rx="3" fill="${skin.shade}"/>
        <ellipse cx="21.2" cy="37" rx="3.2" ry="4.4" fill="${skin.hex}"/>
        <ellipse cx="58.8" cy="37" rx="3.2" ry="4.4" fill="${skin.hex}"/>
        <!-- Head -->
        <ellipse cx="40" cy="36" rx="18.6" ry="19.4" fill="${skin.hex}" stroke="${skin.shade}" stroke-width="1"/>
        ${face}
        ${frontHair}
        ${accSvg}
      </svg>
    `;
  }

  function stopPlazaLoop() {
    if (state.plazaRafId) {
      cancelAnimationFrame(state.plazaRafId);
      state.plazaRafId = null;
    }
  }

  function getSortedPlazaItems() {
    const list = (state.plazaItems || []).slice();
    list.sort((a, b) => {
      const demoDiff = (a.isDemo ? 1 : 0) - (b.isDemo ? 1 : 0);
      if (demoDiff !== 0) return demoDiff;
      if (state.plazaSort === "score") {
        return (b.score - a.score) || ((b.answeredCount || 0) - (a.answeredCount || 0));
      }
      if (state.plazaSort === "answered") {
        return ((b.answeredCount || 0) - (a.answeredCount || 0)) || (b.score - a.score);
      }
      if (!!b.isSelf !== !!a.isSelf) return b.isSelf ? 1 : -1;
      return String(b.submittedAt || "").localeCompare(String(a.submittedAt || ""));
    });
    return list;
  }

  function renderPlazaDetailHtml(p) {
    if (!p) {
      return `
        <div class="plaza-detail-card">
          <div class="empty-state" style="padding:28px 16px;">
            <div style="font-size:28px;margin-bottom:6px;">🏆</div>
            <div style="font-weight:700;margin-bottom:6px;">大廳目前空蕩蕩的</div>
            <p style="font-size:13px;color:var(--ink-3);margin:0 0 14px;">考取後按下「🎉 我考上了！回報上榜」，成為第一位進駐永續大廳的先鋒！</p>
            <button class="btn btn-primary btn-sm" data-action="open-plaza-modal">🎉 我考上了！立即上榜</button>
          </div>
        </div>
      `;
    }
    const dt = p.submittedAt ? String(p.submittedAt).slice(0, 10) : "";
    const showMis = Boolean(p.showMistakes);
    return `
      <div class="plaza-detail-card" id="plazaDetailCard">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:8px;flex-wrap:wrap;">
          <span style="font-size:12px;font-weight:700;color:var(--ink-3);">🪪 合格者戰績卡（點擊大廳小角色切換）</span>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            ${p.isSelf ? `<span class="tag tag-hot">⭐ 我的上榜紀錄</span>` : ""}
            ${p.isDemo ? `<span class="tag">示範角色</span>` : ""}
            ${p.examTag ? `<span class="tag tag-ch">${esc(p.examTag)}</span>` : ""}
          </div>
        </div>

        <div class="plaza-podium">
          <div class="plaza-podium-avatar">${renderAvatarSvg(p.avatar, 78)}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-family:var(--font-serif);font-size:20px;font-weight:700;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.nickname)}</div>
            <div style="margin-top:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="plaza-score-pill">${esc(p.score)}<span style="font-size:12px;font-family:var(--font-sans);">分</span></span>
              ${dt ? `<span style="font-size:12px;color:var(--ink-3);">${esc(dt)} 上榜</span>` : ""}
            </div>
          </div>
        </div>

        <div class="plaza-detail-stats">
          <div class="plaza-stat-box">
            <div class="plaza-stat-val">${Number(p.answeredCount || 0).toLocaleString()} 題</div>
            <div class="plaza-stat-lbl">✏️ 累積刷題數</div>
          </div>
          <div class="plaza-stat-box">
            <div class="plaza-stat-val" style="${showMis ? "" : "color:var(--ink-3);font-weight:600;"}">${showMis ? `${Number(p.mistakeCount || 0).toLocaleString()} 題` : "🔒 未公開"}</div>
            <div class="plaza-stat-lbl">📝 錯題本數目</div>
          </div>
        </div>

        ${p.note ? `<div class="plaza-note-box">「${esc(p.note)}」</div>` : ""}

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" data-action="copy-pass-share" data-id="${esc(p.id)}">📋 複製分享戰績</button>
          ${p.isSelf && p.source !== "firebase" && p.source !== "api" ? `<button class="btn btn-ghost btn-sm" style="color:var(--err);" data-action="delete-local-pass" data-id="${esc(p.id)}">🗑 刪除本機紀錄</button>` : ""}
        </div>
      </div>
    `;
  }

  function startPlazaLoop() {
    stopPlazaLoop();
    const stage = $("#plazaStage");
    if (!stage || !state.plazaActors.length) return;

    let lastTs = performance.now();
    function step(now) {
      if (state.view !== "plaza" || !document.body.contains(stage)) {
        stopPlazaLoop();
        return;
      }
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      const w = stage.clientWidth || 600;
      const h = stage.clientHeight || 390;
      const minX = 48;
      const maxX = Math.max(minX + 20, w - 48);
      const minY = Math.max(175, h * 0.54);
      const maxY = Math.max(minY + 20, h - 18);

      state.plazaActors.forEach((a) => {
        const el = a.el;
        if (!el) return;
        const isSel = a.id === state.plazaSelectedId;
        if (isSel) {
          el.classList.remove("walking");
        } else if (a.pauseTimer > 0) {
          a.pauseTimer -= dt;
          el.classList.remove("walking");
          if (a.pauseTimer <= 0) {
            a.tx = minX + Math.random() * (maxX - minX);
            a.ty = minY + Math.random() * (maxY - minY);
          }
        } else {
          const dx = a.tx - a.x;
          const dy = a.ty - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 6) {
            a.pauseTimer = 1.4 + Math.random() * 2.8;
            el.classList.remove("walking");
          } else {
            const spd = a.speed * dt;
            a.x += (dx / dist) * spd;
            a.y += (dy / dist) * spd;
            el.classList.add("walking");
            el.classList.toggle("flip", dx < -1);
          }
        }
        a.x = Math.max(minX, Math.min(maxX, a.x));
        a.y = Math.max(minY, Math.min(maxY, a.y));
        el.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`;
        el.style.zIndex = String(isSel ? 999 : Math.round(a.y));
      });

      state.plazaRafId = requestAnimationFrame(step);
    }
    state.plazaRafId = requestAnimationFrame(step);
  }

  function getPlazaStageCap() {
    return window.innerWidth <= 640 ? 6 : 10;
  }

  function shufflePlazaArray(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function pickPlazaStageItems(items, forceShuffle) {
    const cap = getPlazaStageCap();
    if (!items || !items.length) {
      state.plazaStageIds = [];
      return [];
    }
    if (items.length <= cap) {
      const res = forceShuffle ? shufflePlazaArray(items) : items.slice();
      state.plazaStageIds = res.map((x) => x.id);
      return res;
    }

    const byId = new Map(items.map((x) => [x.id, x]));
    const prevIds = Array.isArray(state.plazaStageIds) ? state.plazaStageIds : [];

    if (!forceShuffle && prevIds.length) {
      const kept = [];
      prevIds.forEach((id) => {
        if (byId.has(id) && kept.length < cap) kept.push(byId.get(id));
      });
      if (state.plazaSelectedId && byId.has(state.plazaSelectedId) && !kept.some((x) => x.id === state.plazaSelectedId)) {
        const selObj = byId.get(state.plazaSelectedId);
        if (kept.length >= cap) {
          let replaceIdx = -1;
          for (let i = kept.length - 1; i >= 0; i -= 1) {
            if (!kept[i].isSelf) { replaceIdx = i; break; }
          }
          if (replaceIdx >= 0) kept[replaceIdx] = selObj;
          else kept[kept.length - 1] = selObj;
        } else {
          kept.push(selObj);
        }
      }
      if (kept.length === cap) {
        state.plazaStageIds = kept.map((x) => x.id);
        return kept;
      }
    }

    const picked = [];
    const pickedIds = new Set();
    const selfItem = items.find((x) => x.isSelf);
    if (selfItem) {
      picked.push(selfItem);
      pickedIds.add(selfItem.id);
    }

    const remaining = items.filter((x) => !pickedIds.has(x.id));
    const realRem = remaining.filter((x) => !x.isDemo);
    const demoRem = remaining.filter((x) => x.isDemo);
    const orderGroup = (group) => {
      if (forceShuffle && prevIds.length) {
        const prevSet = new Set(prevIds);
        return shufflePlazaArray(group.filter((x) => !prevSet.has(x.id)))
          .concat(shufflePlazaArray(group.filter((x) => prevSet.has(x.id))));
      }
      return shufflePlazaArray(group);
    };
    const pool = orderGroup(realRem).concat(orderGroup(demoRem));
    for (let i = 0; i < pool.length && picked.length < cap; i += 1) {
      picked.push(pool[i]);
      pickedIds.add(pool[i].id);
    }

    state.plazaStageIds = picked.map((x) => x.id);
    return picked;
  }

  function buildPlazaStageInnerHtml(stageItems, totalCount) {
    const cap = getPlazaStageCap();
    const hasMore = totalCount > cap;
    const shuffleLabel = hasMore ? `隨機刷新 (${stageItems.length}/${totalCount})` : "隨機刷新";
    return `
      <div class="plaza-decor">
        <div class="plaza-cloud c1"></div>
        <div class="plaza-cloud c2"></div>
        <div class="plaza-cloud c3"></div>
        <div class="plaza-banner-sign">☀ iPAS 淨零碳規劃管理師合格廣場 · 雙科獲證榮譽榜</div>
      </div>
      ${stageItems.length ? stageItems.map((p) => `
        <button class="plaza-avatar ${p.isSelf ? "is-self" : ""} ${p.id === state.plazaSelectedId ? "selected" : ""}" data-action="select-plaza-passer" data-id="${esc(p.id)}" title="${esc(p.nickname)} · ${esc(p.score)} 分">
          <span class="av-bubble">${p.isSelf ? "⭐ " : ""}${esc(p.nickname)} · ${esc(p.score)}分</span>
          <span class="av-sprite"><span class="av-svg-wrap">${renderAvatarSvg(p.avatar, 68)}</span></span>
          <span class="av-shadow"></span>
        </button>
      `).join("") : `
        <div style="position:absolute;top:0;right:0;bottom:0;left:0;display:grid;place-items:center;text-align:center;padding:24px;color:var(--ink-2);">
          <div>
            <div style="font-size:32px;margin-bottom:6px;">🌤️</div>
            <div style="font-weight:700;">目前沒有顯示的角色</div>
            <div style="font-size:12.5px;color:var(--ink-3);margin-top:4px;">點右上角「🎉 我考上了！回報上榜」或開啟示範角色逛逛廣場！</div>
          </div>
        </div>
      `}
      ${totalCount > 0 ? `
        <button type="button" class="plaza-shuffle-btn" data-action="shuffle-plaza-stage" title="隨機刷新大廳散步小角色" aria-label="隨機刷新大廳小角色">
          <span class="plaza-shuffle-ico">🔄</span>
          <span>${esc(shuffleLabel)}</span>
        </button>
      ` : ""}
    `;
  }

  function initPlazaStageActors() {
    const stage = $("#plazaStage");
    if (!stage) return;
    const els = Array.from(stage.querySelectorAll(".plaza-avatar"));
    if (!els.length) {
      state.plazaActors = [];
      return;
    }
    const w = stage.clientWidth || 620;
    const h = stage.clientHeight || 390;
    const minX = 52;
    const maxX = Math.max(minX + 40, w - 52);
    const minY = Math.max(175, h * 0.56);
    const maxY = Math.max(minY + 30, h - 22);

    state.plazaActors = els.map((el, i) => {
      const frac = (i + 0.5) / Math.max(1, els.length);
      const x = minX + frac * (maxX - minX) + (Math.random() - 0.5) * 28;
      const y = minY + ((i % 3) / 2.2) * (maxY - minY) + Math.random() * 18;
      const tx = minX + Math.random() * (maxX - minX);
      const ty = minY + Math.random() * (maxY - minY);
      const clampedX = Math.max(minX, Math.min(maxX, x));
      const clampedY = Math.max(minY, Math.min(maxY, y));
      el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0)`;
      el.style.zIndex = String(Math.round(clampedY));
      return {
        id: el.dataset.id,
        el,
        x: clampedX,
        y: clampedY,
        tx,
        ty,
        speed: 24 + Math.random() * 20,
        pauseTimer: Math.random() * 1.4
      };
    });
    startPlazaLoop();
  }

  function refreshPlazaStage(forceShuffle) {
    const stage = $("#plazaStage");
    if (!stage) return;
    stopPlazaLoop();
    const items = getSortedPlazaItems();
    const stageItems = pickPlazaStageItems(items, forceShuffle);
    stage.innerHTML = buildPlazaStageInnerHtml(stageItems, items.length);
    initPlazaStageActors();
    if (forceShuffle) {
      const btn = stage.querySelector(".plaza-shuffle-btn");
      if (btn) {
        btn.classList.add("is-spinning");
        setTimeout(() => { btn.classList.remove("is-spinning"); }, 450);
      }
    }
  }

  function updatePlazaSelectionUI(id) {
    state.plazaSelectedId = id;
    const p = (state.plazaItems || []).find((x) => x.id === id) || null;
    if (p && Array.isArray(state.plazaStageIds) && state.plazaStageIds.length && !state.plazaStageIds.includes(id)) {
      refreshPlazaStage(false);
    }
    $$(".plaza-avatar").forEach((el) => el.classList.toggle("selected", el.dataset.id === id));
    $$(".plaza-card").forEach((el) => el.classList.toggle("selected", el.dataset.id === id));
    const detailWrap = $("#plazaDetailWrap");
    if (detailWrap) detailWrap.innerHTML = renderPlazaDetailHtml(p);
  }

  function renderPlazaDom() {
    const box = $("#plazaContent");
    if (!box) return;
    stopPlazaLoop();

    const items = getSortedPlazaItems();
    if (!state.plazaSelectedId || !items.some((x) => x.id === state.plazaSelectedId)) {
      state.plazaSelectedId = items.length ? items[0].id : null;
    }
    const selected = items.find((x) => x.id === state.plazaSelectedId) || null;
    const avgScore = items.length ? (items.reduce((a, x) => a + Number(x.score || 0), 0) / items.length).toFixed(1) : "—";
    const avgAnswered = items.length ? Math.round(items.reduce((a, x) => a + Number(x.answeredCount || 0), 0) / items.length) : 0;
    const r = computeReadiness();
    const selfPass = (Array.isArray(prog.plazaPasses) && prog.plazaPasses.length) ? prog.plazaPasses[0] : null;
    const stageItems = pickPlazaStageItems(items, false);

    box.innerHTML = `
      <div class="plaza-hero">
        <div style="flex:1;min-width:240px;">
          <h1>🏆 iPAS 淨零證照合格者大廳</h1>
          <p class="plaza-hero-sub">互動式合格者榮譽廣場！考取證照後建立你的專屬小角色，系統會自動帶入你在本站的<strong>總刷題數</strong>（並可自由決定是否公開錯題數目），只要填入暱稱與成績即可上榜留念！</p>
        </div>
        <div class="plaza-hero-cta">
          ${selfPass ? `
            <button class="btn btn-secondary" data-action="focus-self-pass" data-id="${esc(selfPass.id)}">🏅 我已上榜・查看我的戰績卡</button>
            <div class="plaza-hero-cta-meta">
              已以 <strong>${esc(selfPass.nickname)}</strong>（${esc(selfPass.score)} 分）上榜留念
            </div>
          ` : `
            <button class="btn btn-primary" data-action="open-plaza-modal">🎉 我考上了！回報上榜</button>
            <div class="plaza-hero-cta-meta">
              你的目前累積：已刷 <strong>${r.ansCount}</strong> 題 · 錯題本 <strong>${r.mistakeCount}</strong> 題
            </div>
          `}
        </div>
      </div>

      ${state.plazaRemoteError ? `<div class="tip-callout" style="margin-top:0;margin-bottom:14px;">⚠️ ${esc(state.plazaRemoteError)}</div>` : ""}

      <div class="plaza-kpi-row">
        <div class="plaza-kpi">
          <div class="plaza-kpi-val">${items.length} 位</div>
          <div class="plaza-kpi-lbl">大廳合格人數</div>
        </div>
        <div class="plaza-kpi">
          <div class="plaza-kpi-val">${avgScore}${avgScore !== "—" ? " 分" : ""}</div>
          <div class="plaza-kpi-lbl">平均合格成績</div>
        </div>
        <div class="plaza-kpi">
          <div class="plaza-kpi-val">${avgAnswered.toLocaleString()} 題</div>
          <div class="plaza-kpi-lbl">平均刷題總數</div>
        </div>
        <div class="plaza-kpi">
          <div class="plaza-kpi-val">${r.ansCount.toLocaleString()} 題</div>
          <div class="plaza-kpi-lbl">我的累積刷題數</div>
        </div>
      </div>

      <div class="plaza-main-layout">
        <div class="plaza-stage-wrap">
          <div class="plaza-stage-bar">
            <span>🌱 點擊廣場上散步的小角色，即可查看他的刷題數與上榜心得！</span>
            <button class="btn btn-ghost btn-sm" data-action="toggle-plaza-demo">
              ${state.plazaShowDemo ? "👀 示範角色：顯示" : "👀 示範角色：隱藏"}
            </button>
          </div>
          <div id="plazaStage" class="plaza-stage" aria-label="合格者互動大廳廣場">
            ${buildPlazaStageInnerHtml(stageItems, items.length)}
          </div>
        </div>

        <div id="plazaDetailWrap">${renderPlazaDetailHtml(selected)}</div>
      </div>

      <div class="sec-head" style="margin-top:8px;">
        <div>
          <h2>🏅 合格者名錄與刷題戰績</h2>
          <p class="sec-sub">看看考友們平均刷了多少題順利拿照</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="pill-btn ${state.plazaSort === "newest" ? "active" : ""}" data-action="plaza-sort" data-val="newest">最新上榜</button>
          <button class="pill-btn ${state.plazaSort === "score" ? "active" : ""}" data-action="plaza-sort" data-val="score">最高成績</button>
          <button class="pill-btn ${state.plazaSort === "answered" ? "active" : ""}" data-action="plaza-sort" data-val="answered">刷題最多</button>
        </div>
      </div>

      <div class="plaza-grid">
        ${items.map((p) => `
          <button class="plaza-card ${p.id === state.plazaSelectedId ? "selected" : ""}" data-action="select-plaza-passer" data-id="${esc(p.id)}">
            <div class="plaza-card-av">${renderAvatarSvg(p.avatar, 54)}</div>
            <div class="plaza-card-meta">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong style="font-size:14.5px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.isSelf ? "⭐ " : ""}${esc(p.nickname)}</strong>
                <span style="font-weight:700;color:var(--ok);font-size:14px;flex-shrink:0;font-variant-numeric:tabular-nums;">${esc(p.score)} 分</span>
              </div>
              <div style="font-size:12px;color:var(--ink-3);margin-top:4px;font-variant-numeric:tabular-nums;">
                ✏️ 已刷 ${Number(p.answeredCount || 0).toLocaleString()} 題${p.showMistakes ? ` · 📝 錯題 ${Number(p.mistakeCount || 0).toLocaleString()} 題` : ""}
              </div>
              ${p.note ? `<div style="font-size:12px;color:var(--ink-2);margin-top:5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.45;">「${esc(p.note)}」</div>` : ""}
            </div>
          </button>
        `).join("")}
      </div>
    `;

    // Initialize character actor positions on the sunlit plaza floor
    initPlazaStageActors();
  }

  async function renderPlaza() {
    const box = $("#plazaContent");
    if (!box) return;
    if (!state.plazaItems.length) {
      box.innerHTML = `<div class="empty-state">正在開啟淨零合格者大廳…</div>`;
    }
    if (SERVICES && SERVICES.plaza) {
      const res = await SERVICES.plaza.listPassers(prog, { includeDemo: state.plazaShowDemo });
      state.plazaItems = res.items || [];
      state.plazaModeInfo = res.modeInfo || state.plazaModeInfo;
      state.plazaRemoteError = res.remoteError || "";
    }
    if (state.view === "plaza") {
      renderPlazaDom();
    }
  }

  function focusSelfPassCard(pid) {
    if (pid) updatePlazaSelectionUI(pid);
    requestAnimationFrame(() => scrollToCard("#plazaDetailWrap"));
  }

  function openPlazaModal() {
    if (SERVICES && SERVICES.plaza && SERVICES.plaza.hasSubmittedPass(prog)) {
      const selfPass = prog.plazaPasses[0];
      focusSelfPassCard(selfPass && selfPass.id);
      return;
    }
    state.plazaDraft.error = "";
    state.plazaDraft.submitting = false;
    renderPlazaModal();
    const m = $("#plazaModal");
    if (m) m.classList.add("open");
    trackEvent("plaza_modal_open", { answered_count: computeReadiness().ansCount });
  }

  function renderPlazaModal() {
    const body = $("#plazaModalBody");
    if (!body) return;
    const d = state.plazaDraft;
    const av = d.avatar;
    const r = computeReadiness();
    const previewNick = (d.nickname || "").trim() || "永續小達人";
    const previewScore = (d.score || "").trim() || "85";

    body.innerHTML = `
      <div class="avatar-builder">
        <div class="avatar-preview-stage">
          <span class="av-bubble" id="plazaPreviewBubble">⭐ ${esc(previewNick)} · ${esc(previewScore)}分</span>
          <div id="plazaPreviewSvg">${renderAvatarSvg(av, 108)}</div>
          <button type="button" class="btn btn-secondary btn-sm" data-action="avatar-random" style="width:100%;">🎲 隨機造型</button>
        </div>

        <div>
          <div class="avatar-opt-group">
            <div class="avatar-opt-lbl">膚色</div>
            <div class="swatch-row">
              ${AV_SKINS.map((s, i) => `
                <button type="button" class="swatch-btn swatch-dot ${av.skin === i ? "active" : ""}" style="background:${s.hex};" data-action="avatar-opt" data-part="skin" data-val="${i}" title="${esc(s.name)}" aria-label="膚色 ${esc(s.name)}"></button>
              `).join("")}
            </div>
          </div>

          <div class="avatar-opt-group">
            <div class="avatar-opt-lbl">上衣顏色</div>
            <div class="swatch-row">
              ${AV_SHIRTS.map((s, i) => `
                <button type="button" class="swatch-btn swatch-dot ${av.shirt === i ? "active" : ""}" style="background:${s.hex};" data-action="avatar-opt" data-part="shirt" data-val="${i}" title="${esc(s.name)}" aria-label="上衣 ${esc(s.name)}"></button>
              `).join("")}
            </div>
          </div>

          <div class="avatar-opt-group">
            <div class="avatar-opt-lbl">髮型</div>
            <div class="swatch-row">
              ${AV_HAIRS.map((h, i) => `
                <button type="button" class="swatch-btn ${av.hair === i ? "active" : ""}" data-action="avatar-opt" data-part="hair" data-val="${i}">${esc(h)}</button>
              `).join("")}
            </div>
          </div>

          <div class="avatar-opt-group">
            <div class="avatar-opt-lbl">配件／頭飾</div>
            <div class="swatch-row">
              ${AV_ACCS.map((a, i) => `
                <button type="button" class="swatch-btn ${av.acc === i ? "active" : ""}" data-action="avatar-opt" data-part="acc" data-val="${i}">${esc(a)}</button>
              `).join("")}
            </div>
          </div>

          <div class="avatar-opt-group" style="margin-bottom:0;">
            <div class="avatar-opt-lbl">表情</div>
            <div class="swatch-row">
              ${AV_MOODS.map((m, i) => `
                <button type="button" class="swatch-btn ${av.mood === i ? "active" : ""}" data-action="avatar-opt" data-part="mood" data-val="${i}">${esc(m)}</button>
              `).join("")}
            </div>
          </div>
        </div>
      </div>

      <div>
        <div style="font-size:12px;font-weight:700;color:var(--brand);margin-bottom:6px;">📊 以下刷題數據由系統自動帶入（來自您本機的真實學習檔案）：</div>
        <div class="plaza-auto-stats">
          <div class="plaza-stat-box">
            <div class="plaza-stat-val">${r.ansCount.toLocaleString()} 題</div>
            <div class="plaza-stat-lbl">✏️ 累積刷題數（自動公開）</div>
          </div>
          <div class="plaza-stat-box">
            <div class="plaza-stat-val" style="${d.showMistakes ? "" : "color:var(--ink-3);font-weight:600;"}">${d.showMistakes ? `${r.mistakeCount.toLocaleString()} 題` : "🔒 不公開"}</div>
            <div class="plaza-stat-lbl">📝 錯題本數目（目前 ${r.mistakeCount} 題）</div>
          </div>
        </div>

        <button type="button" id="plazaShowMistakesToggle" class="plaza-privacy-toggle ${d.showMistakes ? "on" : ""}" data-action="toggle-plaza-mistakes" role="switch" aria-checked="${d.showMistakes ? "true" : "false"}" style="width:100%;text-align:left;">
          <div>
            <div style="font-size:13.5px;font-weight:700;color:var(--ink);">是否願意公開錯題數目？</div>
            <div style="font-size:12px;color:var(--ink-3);margin-top:2px;">
              ${d.showMistakes ? `開啟中：上榜後將顯示您的錯題數（${r.mistakeCount} 題）供考友參考` : "關閉中：系統不會上傳也不會顯示您的錯題數目"}
            </div>
          </div>
          <span class="plaza-switch" aria-hidden="true"></span>
        </button>
      </div>

      <form id="plazaSubmitForm" style="display:flex;flex-direction:column;gap:12px;">
        <div class="plaza-form-grid">
          <div class="plaza-field">
            <label for="plazaNickInput">您的暱稱 <span style="color:var(--err);">*</span>（最多 16 字）</label>
            <input id="plazaNickInput" class="text-input" type="text" maxlength="16" required placeholder="例如：永續小達人、阿明" value="${esc(d.nickname)}" />
          </div>
          <div class="plaza-field">
            <label for="plazaScoreInput">正式考試成績 <span style="color:var(--err);">*</span>（70–100 分）</label>
            <input id="plazaScoreInput" class="text-input" type="number" min="70" max="100" step="0.25" required placeholder="例如：86.25" value="${esc(d.score)}" />
          </div>
        </div>

        <div class="plaza-form-grid">
          <div class="plaza-field">
            <label for="plazaExamTagInput">報考場次（選填）</label>
            <input id="plazaExamTagInput" class="text-input" type="text" maxlength="20" placeholder="例如：115 第 3 次初級、116 第 1 次初級" value="${esc(d.examTag)}" />
          </div>
          <div class="plaza-field">
            <label for="plazaNoteInput">一句心得／給考友打氣（選填，最多 60 字）</label>
            <input id="plazaNoteInput" class="text-input" type="text" maxlength="60" placeholder="例如：11 張必背表超好用，0 基礎一次過！" value="${esc(d.note)}" />
          </div>
        </div>

        ${d.error ? `<div style="color:var(--err);font-size:13px;font-weight:700;">⚠️ ${esc(d.error)}</div>` : ""}

        <div class="plaza-submit-notice" style="font-size:12.5px;color:var(--ink-2);background:var(--surface-tint);border:1px solid var(--border);border-radius:10px;padding:8px 11px;line-height:1.55;">
          💡 <strong>送出前小提醒</strong>：每位考友限留名一次，送出後即公開於合格者大廳留念且<strong>無法自行修改或刪除</strong>，請先確認角色造型、暱稱與成績無誤再送出喔！
        </div>

        <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:4px;">
          <button type="button" class="btn btn-ghost" data-action="close-plaza-modal">先取消</button>
          <button type="submit" class="btn btn-primary" ${d.submitting ? "disabled" : ""}>
            ${d.submitting ? "上榜中…" : "🎉 確認上榜，送小角色進大廳！"}
          </button>
        </div>
      </form>
    `;
  }

  function syncPlazaDraftInputs() {
    const nickEl = $("#plazaNickInput");
    const scoreEl = $("#plazaScoreInput");
    const tagEl = $("#plazaExamTagInput");
    const noteEl = $("#plazaNoteInput");
    if (nickEl) state.plazaDraft.nickname = nickEl.value;
    if (scoreEl) state.plazaDraft.score = scoreEl.value;
    if (tagEl) state.plazaDraft.examTag = tagEl.value;
    if (noteEl) state.plazaDraft.note = noteEl.value;
  }

  async function handleSubmitPlazaPass() {
    const d = state.plazaDraft;
    if (d.submitting) return;
    syncPlazaDraftInputs();
    d.nickname = String(d.nickname || "").trim();
    d.score = String(d.score || "").trim();
    d.examTag = String(d.examTag || "").trim();
    d.note = String(d.note || "").trim();
    d.error = "";
    d.submitting = true;
    renderPlazaModal();

    try {
      const r = computeReadiness();
      const payload = {
        nickname: d.nickname,
        score: Number(d.score),
        answeredCount: r.ansCount,
        showMistakes: !!d.showMistakes,
        mistakeCount: d.showMistakes ? r.mistakeCount : 0,
        examTag: d.examTag || "正式考試",
        note: d.note,
        avatar: { ...d.avatar }
      };
      const result = await SERVICES.plaza.submitPass(prog, payload, () => saveProgress());
      d.submitting = false;
      d.nickname = "";
      d.score = "";
      d.note = "";
      d.showMistakes = false;
      const m = $("#plazaModal");
      if (m) m.classList.remove("open");
      state.plazaSelectedId = result.entry.id;
      state.plazaStageIds = null;
      trackEvent("plaza_pass_submit", {
        score: result.entry.score,
        answered_count: result.entry.answeredCount,
        show_mistakes: result.entry.showMistakes,
        synced_remote: result.syncedRemote
      });
      await renderPlaza();
    } catch (err) {
      d.submitting = false;
      d.error = (err && err.message) ? err.message : "提交失敗，請檢查輸入欄位。";
      renderPlazaModal();
    }
  }

  // ==================== GLOBAL EVENTS ====================
  document.addEventListener("click", (e) => {
    const navBtn = e.target.closest(".nav-btn");
    if (navBtn) {
      if (navBtn.dataset.view !== "study") clearBlitzTimer();
      switchView(navBtn.dataset.view);
      return;
    }
    const stBtn = e.target.closest("[data-study-tab]");
    if (stBtn) {
      if (stBtn.dataset.studyTab !== "flashcards") clearBlitzTimer();
      state.studyTab = stBtn.dataset.studyTab;
      renderStudy();
      syncHistory();
      trackEvent("study_tab_view", { tab_name: state.studyTab });
      return;
    }
    const yearBtn = e.target.closest("[data-year-filter]");
    if (yearBtn) {
      state.yearFilter = yearBtn.dataset.yearFilter;
      $$("[data-year-filter]").forEach((b) => b.classList.toggle("active", b === yearBtn));
      renderPractice();
      return;
    }
    const bfBtn = e.target.closest("[data-bank-filter]");
    if (bfBtn) {
      state.bankFilter = bfBtn.dataset.bankFilter;
      state.bankPage = 1;
      renderBank();
      trackEvent("bank_filter_change", { filter: state.bankFilter });
      return;
    }

    if (e.target && (e.target.id === "guideModal" || e.target.id === "plazaModal")) {
      e.target.classList.remove("open");
      return;
    }

    const actEl = e.target.closest("[data-action]");
    if (!actEl) return;
    const act = actEl.dataset.action;

    if (act === "go-path") {
      clearBlitzTimer();
      switchView("path");
    } else if (act === "go-plaza") {
      clearBlitzTimer();
      switchView("plaza");
    } else if (act === "open-plaza-modal") {
      openPlazaModal();
    } else if (act === "focus-self-pass") {
      focusSelfPassCard(actEl.dataset.id);
    } else if (act === "close-plaza-modal") {
      const m = $("#plazaModal");
      if (m) m.classList.remove("open");
    } else if (act === "select-plaza-passer") {
      const pid = actEl.dataset.id;
      updatePlazaSelectionUI(pid);
      trackEvent("plaza_avatar_click", { passer_id: pid });
    } else if (act === "toggle-plaza-demo") {
      state.plazaShowDemo = !state.plazaShowDemo;
      state.plazaStageIds = null;
      renderPlaza();
    } else if (act === "shuffle-plaza-stage") {
      refreshPlazaStage(true);
      trackEvent("plaza_stage_shuffle", { total_count: (state.plazaItems || []).length });
    } else if (act === "plaza-sort") {
      state.plazaSort = actEl.dataset.val || "newest";
      renderPlazaDom();
    } else if (act === "toggle-plaza-mistakes") {
      syncPlazaDraftInputs();
      state.plazaDraft.showMistakes = !state.plazaDraft.showMistakes;
      renderPlazaModal();
    } else if (act === "avatar-opt") {
      const part = actEl.dataset.part;
      const val = Number(actEl.dataset.val);
      if (part && Number.isFinite(val)) {
        syncPlazaDraftInputs();
        state.plazaDraft.avatar[part] = val;
        renderPlazaModal();
      }
    } else if (act === "avatar-random") {
      syncPlazaDraftInputs();
      state.plazaDraft.avatar = {
        skin: Math.floor(Math.random() * AV_SKINS.length),
        hair: Math.floor(Math.random() * AV_HAIRS.length),
        shirt: Math.floor(Math.random() * AV_SHIRTS.length),
        acc: Math.floor(Math.random() * AV_ACCS.length),
        mood: Math.floor(Math.random() * AV_MOODS.length)
      };
      renderPlazaModal();
    } else if (act === "delete-local-pass") {
      const pid = actEl.dataset.id;
      if (confirm("確定要從本機大廳移除這筆上榜紀錄嗎？")) {
        SERVICES.plaza.deleteLocalPass(prog, pid, () => saveProgress());
        if (state.plazaSelectedId === pid) state.plazaSelectedId = null;
        state.plazaStageIds = null;
        renderPlaza();
      }
    } else if (act === "copy-pass-share") {
      const pid = actEl.dataset.id;
      const p = (state.plazaItems || []).find((x) => x.id === pid);
      if (p) {
        const shareUrl = (window.__IPAS_CONFIG__ && window.__IPAS_CONFIG__.shareUrl) || window.location.origin + window.location.pathname;
        const misPart = p.showMistakes ? `｜📝 錯題本：${p.mistakeCount || 0} 題` : "";
        const msg = `🎉 我考取經濟部「iPAS 淨零碳規劃管理師（初級）」證書囉！\n🏅 考友：${p.nickname}｜成績：${p.score} 分\n✏️ 總刷題數：${Number(p.answeredCount || 0).toLocaleString()} 題${misPart}${p.note ? `\n💬 心得：「${p.note}」` : ""}\n\n⚡ 我都在這個免費無廣告的 iPAS 智能模擬出題系統刷動態計算工廠與雙科聯考，一起一次拿證吧！\n👉 ${shareUrl}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(msg).then(() => {
            actEl.textContent = "✓ 已複製分享文案！";
            setTimeout(() => { actEl.textContent = "📋 複製分享戰績"; }, 1800);
          }).catch(() => alert(msg));
        } else {
          alert(msg);
        }
      }
    } else if (act === "open-guide") {
      const m = $("#guideModal");
      if (m) m.classList.add("open");
      trackEvent("guide_open", { from_view: state.view });
    } else if (act === "close-guide") {
      const m = $("#guideModal");
      if (m) m.classList.remove("open");
    } else if (act === "exit-quiz") {
      saveLastActiveQuiz();
      clearQuizTimer();
      state.quiz = null;
      renderPractice();
      syncHistory();
      renderResumeQuizDock();
    } else if (act === "resume-active-quiz") {
      resumeLastActiveQuiz();
    } else if (act === "scroll-to-anchor") {
      const targetId = actEl.dataset.target;
      if (targetId) {
        const parentRow = actEl.closest(".filter-row");
        if (parentRow) {
          parentRow.querySelectorAll(".pill-btn").forEach((b) => b.classList.toggle("active", b === actEl));
        }
        scrollToCard(`#${targetId}`);
      }
    } else if (act === "toggle-resume-dock-tuck") {
      state.resumeDockTucked = !state.resumeDockTucked;
      renderResumeQuizDock();
    } else if (act === "dismiss-resume-dock") {
      if (prog.lastActiveQuiz && prog.lastActiveQuiz.mode === "mock") {
        if (!confirm("確定結束這份未交卷的全真模擬考續考提醒嗎？")) return;
      }
      prog.lastActiveQuiz = null;
      state.resumeDockTucked = false;
      saveProgress();
      renderResumeQuizDock();
    } else if (act === "restart-quiz") {
      if (state.quiz && state.quiz.mode === "practice") {
        const qz = state.quiz;
        if (qz.quizKey) {
          if (prog.quizPicks && prog.quizPicks[qz.quizKey]) delete prog.quizPicks[qz.quizKey];
          if (prog.quizResume && prog.quizResume[qz.quizKey]) delete prog.quizResume[qz.quizKey];
          saveProgress();
        }
        startQuiz({
          title: qz.title,
          mode: "practice",
          items: qz.items,
          sessionId: qz.sessionId,
          quizKey: qz.quizKey,
          fresh: !qz.allowSkipMastered
        });
        requestAnimationFrame(() => scrollToCard("#quizWorkspace .question-card"));
      }
    } else if (act === "toggle-skip-mastered") {
      if (state.quiz && state.quiz.mode === "practice") {
        prog.skipMastered = !prog.skipMastered;
        saveProgress();
        const visible = getActiveQuizItems(state.quiz);
        const firstUn = visible.findIndex((q) => !state.quiz.picks[q.id]);
        state.quiz.idx = firstUn !== -1 ? firstUn : 0;
        saveQuizResume();
        renderActiveQuiz();
        trackEvent("quiz_skip_mastered_toggle", { enabled: prog.skipMastered });
      }
    } else if (act === "toggle-theme") {
      applyTheme(prog.theme === "dark" ? "light" : "dark");
    } else if (act === "open-study-tab") {
      if (actEl.dataset.arg !== "flashcards") clearBlitzTimer();
      state.studyTab = actEl.dataset.arg || "tables";
      switchView("study");
      trackEvent("study_tab_view", { tab_name: state.studyTab });
    } else if (act === "mission-quiz") {
      launchMissionQuiz(actEl.dataset.arg);
    } else if (act === "start-weakest") {
      startWeakestDrill();
    } else if (act === "toggle-dedupe") {
      state.bankDedupe = !state.bankDedupe;
      state.bankPage = 1;
      renderBank();
      trackEvent("bank_feature_toggle", { feature: "dedupe", enabled: state.bankDedupe });
    } else if (act === "toggle-speed-read") {
      state.bankSpeedRead = !state.bankSpeedRead;
      renderBank();
      trackEvent("bank_feature_toggle", { feature: "speed_read", enabled: state.bankSpeedRead });
    } else if (act === "fc-mode") {
      clearBlitzTimer();
      state.fcMode = actEl.dataset.arg || "cards";
      state.blitz = null;
      renderStudy();
    } else if (act === "start-blitz") {
      startBlitz(actEl.dataset.arg || "mixed");
    } else if (act === "blitz-pick") {
      const bz = state.blitz;
      if (!bz || bz.done) return;
      const it = bz.items[bz.idx];
      if (!it || it.picked !== null) return;
      const pi = Number(actEl.dataset.i);
      it.picked = pi;
      if (pi === it.ansIdx) {
        bz.okCount++;
        bz.streak++;
        if (bz.streak > bz.maxStreak) bz.maxStreak = bz.streak;
      } else {
        bz.streak = 0;
      }
      renderStudy();
    } else if (act === "blitz-next") {
      const bz = state.blitz;
      if (!bz) return;
      if (bz.idx >= bz.items.length - 1) {
        clearBlitzTimer();
        bz.done = true;
        trackEvent("blitz_complete", {
          pool: bz.pool,
          score_pct: Math.round((bz.okCount / bz.items.length) * 100),
          ok_count: bz.okCount,
          total_count: bz.items.length,
          max_streak: bz.maxStreak,
          time_up: false
        });
      } else {
        bz.idx++;
      }
      renderStudy();
      requestAnimationFrame(() => scrollToCard("#studyContent .flashcard-stage"));
    } else if (act === "start-session-mock") {
      const sid = actEl.dataset.arg;
      const s = DB.sessions.find((x) => x.id === sid);
      const items = DB.questions.filter((q) => q.session === sid);
      startQuiz({ title: `${s.year}年第${s.round}次（${s.org}）`, mode: "mock", items, sessionId: sid });
    } else if (act === "go-practice") {
      switchView("practice");
    } else if (act === "go-bank") {
      state.bankFilter = "all";
      state.bankQuery = "";
      state.bankYear = "all";
      state.bankCh = "all";
      state.bankActivated = true;
      state.bankEmptySearchHint = false;
      state.bankPage = 1;
      switchView("bank");
    } else if (act === "go-mistakes") {
      state.bankFilter = "mistakes";
      state.bankQuery = "";
      state.bankYear = "all";
      state.bankCh = "all";
      state.bankActivated = true;
      state.bankEmptySearchHint = false;
      state.bankPage = 1;
      switchView("bank");
    } else if (act === "set-plan-view") {
      state.planView = actEl.dataset.val === "list" ? "list" : "calendar";
      renderPath();
    } else if (act === "cal-prev-month") {
      if (state.calMonth === 0) { state.calYear--; state.calMonth = 11; }
      else { state.calMonth--; }
      renderPath();
    } else if (act === "cal-next-month") {
      if (state.calMonth === 11) { state.calYear++; state.calMonth = 0; }
      else { state.calMonth++; }
      renderPath();
    } else if (act === "cal-today") {
      const now = new Date();
      state.calYear = now.getFullYear();
      state.calMonth = now.getMonth();
      state.calSelectedDate = toIsoDate(now);
      renderPath();
    } else if (act === "cal-select-date") {
      const iso = actEl.dataset.date;
      if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
        const [yy, mm] = iso.split("-").map(Number);
        state.calYear = yy;
        state.calMonth = mm - 1;
        state.calSelectedDate = iso;
        renderPath();
      }
    } else if (act === "toggle-day") {
      const day = actEl.dataset.day;
      const dayNum = Number(day);
      const completed = !prog.daysDone[day];
      if (prog.daysDone[day]) delete prog.daysDone[day]; else prog.daysDone[day] = toIsoDate(new Date());
      saveProgress();
      if (completed) {
        const { item, diffDays } = getTargetExamInfo();
        const dyn = computeDynamicPlan(diffDays, item.isoDate);
        const sc = dyn.scheduleMap[dayNum];
        if (sc && sc.isoDate) {
          const [yy, mm] = sc.isoDate.split("-").map(Number);
          state.calYear = yy;
          state.calMonth = mm - 1;
          state.calSelectedDate = sc.isoDate;
          state.justDoneDate = sc.isoDate;
          setTimeout(() => { state.justDoneDate = null; }, 1100);
        }
        const totalMissions = STUDY.examPlan.plan14Days.length;
        const doneTotal = STUDY.examPlan.plan14Days.filter((m) => !!prog.daysDone[m.day]).length;
        launchFireworks(dayNum, doneTotal >= totalMissions);
      } else {
        state.justDoneDate = null;
      }
      renderPath();
      trackEvent("mission_toggle", { day: dayNum, completed });
    } else if (act === "set-target-exam") {
      prog.targetExam = actEl.dataset.eid;
      prog.planStartDate = toIsoDate(new Date());
      prog.planStartLocked = true;
      prog.planStartAutoFixed = true;
      state.justDoneDate = null;
      saveProgress();
      renderPath();
      trackEvent("exam_date_set", { target_exam: prog.targetExam });
    } else if (act === "set-custom-date") {
      const inp = $("#customExamDateInput");
      if (inp && inp.value) {
        prog.customDate = inp.value;
        prog.targetExam = "custom";
        prog.planStartDate = toIsoDate(new Date());
        prog.planStartLocked = true;
        prog.planStartAutoFixed = true;
        state.justDoneDate = null;
        saveProgress();
        renderPath();
        trackEvent("exam_date_set", { target_exam: "custom", exam_date: prog.customDate });
      }
    } else if (act === "start-session") {
      startSessionById(actEl.dataset.sid, actEl.dataset.mode);
    } else if (act === "start-dual-mock" || act === "start-random-mock") {
      const l11Pool = dedupeQuestions(DB.questions.filter((q) => q.subject === "L11"));
      const l12Pool = dedupeQuestions(DB.questions.filter((q) => q.subject === "L12"));
      const l11Picked = shuffleArray(l11Pool).slice(0, 50);
      const dynCalc = GEN ? GEN.generateCalcSet(6) : [];
      const dynCls = GEN ? GEN.generateClassifySet(4) : [];
      const l12Static = shuffleArray(l12Pool).slice(0, Math.max(0, 50 - dynCalc.length - dynCls.length));
      const l12Picked = shuffleArray([...l12Static, ...dynCalc, ...dynCls]);
      startQuiz({
        title: "L11＋L12 雙科全真聯考模擬（100 題・含動態算式）",
        mode: "mock",
        items: [...l11Picked, ...l12Picked],
        timeLimitMin: 150,
        isDualMock: true,
        skipDedupe: true
      });
    } else if (act === "start-subject-mock") {
      const subj = actEl.dataset.subject === "L12" ? "L12" : "L11";
      const pool = dedupeQuestions(DB.questions.filter((q) => q.subject === subj));
      let items = [];
      if (subj === "L12" && GEN) {
        const dyn = [...GEN.generateCalcSet(6), ...GEN.generateClassifySet(4)];
        items = shuffleArray([...shuffleArray(pool).slice(0, 40), ...dyn]);
      } else {
        items = shuffleArray(pool).slice(0, 50);
      }
      startQuiz({
        title: subj === "L11"
          ? "考科一（L11）隨機組卷全真模擬考（50 題）"
          : "考科二（L12）動態混題全真模擬考（50 題・含 10 題即時算式）",
        mode: "mock",
        items,
        timeLimitMin: 75,
        skipDedupe: true
      });
    } else if (act === "start-dynamic-calc") {
      if (!GEN) { alert("動態出題引擎載入中，請重新整理頁面。"); return; }
      const cnt = Number(actEl.dataset.count || actEl.dataset.arg || 15);
      const items = GEN.generateCalcSet(cnt);
      startQuiz({
        title: `🧮 無限動態計算工廠（即時生成 ${items.length} 題全新算式）`,
        mode: "practice",
        items,
        fresh: true,
        skipDedupe: true
      });
    } else if (act === "start-dynamic-classify") {
      if (!GEN) { alert("動態出題引擎載入中，請重新整理頁面。"); return; }
      const cnt = Number(actEl.dataset.count || actEl.dataset.arg || 20);
      const items = GEN.generateClassifySet(cnt);
      startQuiz({
        title: `🗂️ ISO 14064-1 類別＆LCA 階段動態快判（${items.length} 題）`,
        mode: "practice",
        items,
        fresh: true,
        skipDedupe: true
      });
    } else if (act === "start-dynamic-mixed") {
      if (!GEN) { alert("動態出題引擎載入中，請重新整理頁面。"); return; }
      const cnt = Number(actEl.dataset.count || actEl.dataset.arg || 20);
      const items = GEN.generateMixedDynamicSet(cnt);
      startQuiz({
        title: `⚡ 綜合動態模擬出題（即時生成 ${items.length} 題）`,
        mode: "practice",
        items,
        fresh: true,
        skipDedupe: true
      });
    } else if (act === "toggle-ai-gen-panel") {
      state.aiGenOpen = !state.aiGenOpen;
      state.aiGenError = "";
      renderAiGenPanel();
    } else if (act === "open-ai-gen") {
      state.aiGenOpen = true;
      state.aiGenError = "";
      switchView("practice");
      requestAnimationFrame(() => scrollToCard("#aiGenPanel"));
    } else if (act === "run-ai-generate") {
      runAiTopicGenerate();
    } else if (act === "start-session-practice") {
      startSessionById(actEl.dataset.arg || actEl.dataset.sid, "practice");
    } else if (act === "start-highfreq") {
      startQuiz({
        title: `高頻重複考題精選（出現 2–6 次・共 ${HIGH_FREQ_QS.length} 題）`,
        mode: "practice",
        items: HIGH_FREQ_QS,
        quizKey: "highfreq:all"
      });
    } else if (act === "start-mistakes") {
      const items = dedupeQuestions(DB.questions.filter((q) => isEffectiveMistake(q)));
      if (!items.length) { alert("目前錯題本是空的！刷題時答錯的題目會自動收錄進來。"); return; }
      startQuiz({ title: `我的錯題本特訓（${items.length} 題不重複）`, mode: "practice", items: shuffleArray(items), fresh: true });
    } else if (act === "start-stars") {
      const items = dedupeQuestions(DB.questions.filter((q) => !!prog.stars[q.id]));
      if (!items.length) { alert("目前收藏夾是空的！作答或搜題時點擊「☆ 收藏」就會收錄進來。"); return; }
      startQuiz({ title: `我的收藏夾測驗（${items.length} 題不重複）`, mode: "practice", items: shuffleArray(items), fresh: true });
    } else if (act === "practice-ch") {
      const ci = Number(actEl.dataset.ch);
      const items = dedupeQuestions(DB.questions.filter((q) => q.chIdx === ci));
      startQuiz({
        title: `第${STUDY.chapters[ci].num}章：${CH_NAMES[ci]}（${items.length} 題不重複）`,
        mode: "practice",
        items,
        quizKey: `chapter:${CH_IDS[ci]}`
      });
    } else if (act === "practice-year") {
      const yr = Number(actEl.dataset.year);
      const items = dedupeQuestions(DB.questions.filter((q) => q.year === yr));
      startQuiz({
        title: `${yr} 年全屆最新考古題（${items.length} 題不重複）`,
        mode: "practice",
        items,
        quizKey: `year:${yr}`
      });
    } else if (act === "pick-opt") {
      handlePickOption(actEl.dataset.key);
    } else if (act === "prev-q") {
      if (state.quiz && state.quiz.idx > 0) {
        state.quiz.idx--;
        saveQuizResume();
        renderActiveQuiz();
        requestAnimationFrame(() => scrollToCard("#quizWorkspace .question-card"));
      }
    } else if (act === "next-q") {
      if (state.quiz) {
        const activeItems = getActiveQuizItems(state.quiz);
        if (state.quiz.idx < activeItems.length - 1) {
          state.quiz.idx++;
          saveQuizResume();
          renderActiveQuiz();
          requestAnimationFrame(() => scrollToCard("#quizWorkspace .question-card"));
        }
      }
    } else if (act === "jump-q") {
      if (state.quiz) {
        state.quiz.idx = Number(actEl.dataset.i);
        saveQuizResume();
        renderActiveQuiz();
        requestAnimationFrame(() => scrollToCard("#quizWorkspace .question-card"));
      }
    } else if (act === "submit-mock") {
      submitMockExam(false);
    } else if (act === "set-review-filter") {
      if (state.quiz) {
        state.quiz.reviewFilter = actEl.dataset.val;
        state.quiz.idx = 0;
        renderActiveQuiz();
        requestAnimationFrame(() => scrollToCard("#quizWorkspace .question-card"));
      }
    } else if (act === "toggle-star") {
      const id = actEl.dataset.qid;
      if (prog.stars[id]) delete prog.stars[id]; else prog.stars[id] = true;
      saveProgress();
      renderActiveQuiz();
    } else if (act === "remove-mistake") {
      clearEffectiveMistake(actEl.dataset.qid);
      saveProgress();
      renderActiveQuiz();
    } else if (act === "tutor-toggle") {
      const qid = actEl.dataset.qid;
      const cur = DB.byId.get(qid);
      if (cur) {
        const ts = getTutorState(qid);
        ts.open = !ts.open;
        patchAiTutorDom(cur);
      }
    } else if (act === "tutor-ask") {
      const qid = actEl.dataset.qid;
      const mode = actEl.dataset.mode;
      askAiTutor(qid, mode, "");
    } else if (act === "tutor-custom") {
      const qid = actEl.dataset.qid;
      const inp = $("#tutorCustomInput");
      const val = inp ? inp.value : "";
      askAiTutor(qid, "custom", val);
    } else if (act === "study-tutor-toggle") {
      const tid = actEl.dataset.tab || state.studyTab;
      const ts = getStudyTutorState(tid);
      ts.open = !ts.open;
      patchStudyTutorDom(tid);
    } else if (act === "study-tutor-ask") {
      const tid = actEl.dataset.tab || state.studyTab;
      const mode = actEl.dataset.mode;
      askStudyTutor(tid, mode, "");
    } else if (act === "study-tutor-custom") {
      const tid = actEl.dataset.tab || state.studyTab;
      const inp = $("#studyTutorInput");
      const val = inp ? inp.value : "";
      askStudyTutor(tid, "custom", val);
    } else if (act === "tutor-byok-toggle") {
      state.tutorByokOpen = !state.tutorByokOpen;
      state.tutorByokMsg = "";
      refreshActiveTutorPanels(actEl.dataset.scope, actEl.dataset.scopeId);
    } else if (act === "tutor-byok-help") {
      state.tutorByokHelpOpen = !state.tutorByokHelpOpen;
      refreshActiveTutorPanels(actEl.dataset.scope, actEl.dataset.scopeId);
    } else if (act === "tutor-byok-save") {
      const inp = $("#tutorByokInput");
      const raw = String((inp && inp.value) || "").trim();
      if (!raw || raw.length < 20 || raw.indexOf("AIza") !== 0) {
        state.tutorByokMsg = "⚠️ 金鑰格式看來不正確（Google Gemini API Key 通常以 AIza 開頭）。";
      } else {
        setUserByokKey(raw);
        state.tutorByokOpen = false;
        state.tutorByokMsg = "✓ 已啟用個人金鑰（僅存於目前分頁，直連 Google，關閉分頁自動銷毀）。";
      }
      refreshActiveTutorPanels(actEl.dataset.scope, actEl.dataset.scopeId);
    } else if (act === "tutor-byok-clear") {
      clearUserByokKey();
      state.tutorByokOpen = false;
      state.tutorByokMsg = "已清除個人金鑰，切回本站免費額度模式。";
      refreshActiveTutorPanels(actEl.dataset.scope, actEl.dataset.scopeId);
    } else if (act === "toggle-star-bank") {
      const id = actEl.dataset.qid;
      if (prog.stars[id]) delete prog.stars[id]; else prog.stars[id] = true;
      saveProgress();
      renderBank();
    } else if (act === "remove-mistake-bank") {
      clearEffectiveMistake(actEl.dataset.qid);
      saveProgress();
      renderBank();
    } else if (act === "toggle-sec") {
      const sec = actEl.dataset.sec;
      if (prog.studiedSec[sec]) delete prog.studiedSec[sec]; else prog.studiedSec[sec] = true;
      saveProgress();
      renderStudy();
    } else if (act === "hb-mq-pick") {
      const lid = actEl.dataset.lid;
      const idx = Number(actEl.dataset.i);
      if (lid && Number.isFinite(idx)) {
        state.hbQuizPicks[lid] = idx;
        renderStudy();
      }
    } else if (act === "flab-tab") {
      const lab = actEl.dataset.lab;
      const tab = actEl.dataset.tab;
      if (lab && tab) {
        state.flabTabs[lab] = tab;
        const card = document.querySelector(`[data-lab-root="${lab}"]`);
        if (card) {
          card.outerHTML = renderFormulaLab(lab);
          updateFormulaLabDom(lab);
        } else {
          renderStudy();
        }
      }
    } else if (act === "toggle-calc") {
      state.calc.open = !state.calc.open;
      renderCalcWidget();
    } else if (act === "open-calc") {
      state.calc.open = true;
      renderCalcWidget();
    } else if (act === "close-calc") {
      state.calc.open = false;
      renderCalcWidget();
    } else if (act === "calc-key") {
      handleCalcKey(actEl.dataset.k || "");
    } else if (act === "calc-use-hist") {
      const hi = Number(actEl.dataset.i);
      const item = state.calc.history[hi];
      if (item && item.res) {
        if (state.calc.justEvaluated || !state.calc.expr) {
          state.calc.expr = item.res;
          state.calc.justEvaluated = false;
        } else {
          state.calc.expr += item.res;
        }
        state.calc.display = state.calc.expr;
        renderCalcWidget();
      }
    } else if (act === "fc-flip") {
      state.fcFlipped = !state.fcFlipped;
      renderStudy();
    } else if (act === "fc-prev") {
      state.fcIndex = (state.fcIndex - 1 + state.fcOrder.length) % state.fcOrder.length;
      state.fcFlipped = false;
      renderStudy();
    } else if (act === "fc-next") {
      state.fcIndex = (state.fcIndex + 1) % state.fcOrder.length;
      state.fcFlipped = false;
      renderStudy();
    } else if (act === "fc-shuffle") {
      state.fcOrder = shuffleArray(state.fcOrder);
      state.fcIndex = 0;
      state.fcFlipped = false;
      renderStudy();
    } else if (act === "fc-reset") {
      prog.fcDone = {};
      saveProgress();
      renderStudy();
    } else if (act === "fc-toggle-done") {
      const i = Number(actEl.dataset.idx);
      if (prog.fcDone[i]) delete prog.fcDone[i]; else prog.fcDone[i] = true;
      saveProgress();
      renderStudy();
    } else if (act === "bank-page") {
      state.bankPage = Number(actEl.dataset.p);
      renderBank();
      triggerBankResultsFocus();
    } else if (act === "run-bank-search") {
      executeBankSearch();
    } else if (act === "quick-search-tag") {
      const kw = actEl.dataset.kw || "";
      const inp = $("#bankSearchInput");
      if (inp) inp.value = kw;
      state.bankQuery = kw;
      state.bankFilter = "all";
      state.bankActivated = true;
      state.bankEmptySearchHint = false;
      state.bankPage = 1;
      renderBank();
      triggerBankResultsFocus();
      if (kw) {
        trackEvent("search", { search_term: kw.slice(0, 50), result_count: getFilteredBankQuestions().length });
      }
    } else if (act === "clear-bank-search") {
      state.bankQuery = "";
      state.bankEmptySearchHint = false;
      state.bankPage = 1;
      const inp = $("#bankSearchInput");
      if (inp) { inp.value = ""; inp.focus(); }
      state.bankActivated = true;
      renderBank();
    } else if (act === "close-bank-results" || act === "reset-bank-filters") {
      state.bankQuery = "";
      state.bankFilter = "all";
      state.bankYear = "all";
      state.bankCh = "all";
      state.bankActivated = false;
      state.bankEmptySearchHint = false;
      state.bankPage = 1;
      const inp = $("#bankSearchInput");
      const yrSel = $("#bankYearSelect");
      const chSel = $("#bankChSelect");
      if (inp) inp.value = "";
      if (yrSel) yrSel.value = "all";
      if (chSel) chSel.value = "all";
      renderBank();
    } else if (act === "focus-bank-filter") {
      const nextFilter = actEl.dataset.filter || "mistakes";
      state.bankFilter = nextFilter;
      state.bankQuery = "";
      state.bankYear = "all";
      state.bankCh = "all";
      state.bankActivated = true;
      state.bankEmptySearchHint = false;
      state.bankPage = 1;
      const inp = $("#bankSearchInput");
      const yrSel = $("#bankYearSelect");
      const chSel = $("#bankChSelect");
      if (inp) inp.value = "";
      if (yrSel) yrSel.value = "all";
      if (chSel) chSel.value = "all";
      renderBank();
      triggerBankResultsFocus();
      trackEvent("bank_filter_change", { filter: state.bankFilter });
    } else if (act === "bank-drill") {
      const list = getFilteredBankQuestions();
      const dm = getBankDrillMeta(list);
      startQuiz({
        title: dm.title,
        mode: "practice",
        items: list,
        quizKey: dm.quizKey,
        fresh: dm.fresh,
        skipDedupe: !state.bankDedupe
      });
    } else if (act === "export-progress") {
      const blob = new Blob([JSON.stringify(prog, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `esg-exam-progress-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      trackEvent("progress_backup", { action: "export", answered_count: Object.keys(prog.answered).length });
    } else if (act === "import-progress") {
      const inp = $("#importProgressInput");
      if (inp) inp.click();
    } else if (act === "toggle-update-notes") {
      const box = $("#updateBannerNotes");
      const btn = $("#updateNotesToggle");
      if (box && btn) {
        const nextOpen = box.style.display === "none";
        box.style.display = nextOpen ? "block" : "none";
        btn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
      }
    } else if (act === "apply-site-update") {
      applySiteUpdate();
    } else if (act === "dismiss-site-update") {
      updateState.dismissed = true;
      syncUpdateBannerVisibility();
    }
  });

  function executeBankSearch() {
    const inp = $("#bankSearchInput");
    const val = inp ? inp.value : state.bankQuery;
    const term = val.trim();
    state.bankQuery = val;
    state.bankFilter = "all";
    state.bankActivated = true;
    state.bankEmptySearchHint = false;
    state.bankPage = 1;
    renderBank();
    triggerBankResultsFocus();
    if (term) {
      trackEvent("search", { search_term: term.slice(0, 50), result_count: getFilteredBankQuestions().length });
    }
  }

  // Smart-merge imported JSON with existing local progress (never wipes current device progress!)
  function mergeProgressData(cur, imp) {
    const base = Object.assign({}, cur);
    const impAns = (imp && typeof imp.answered === "object" && imp.answered) ? imp.answered : {};
    const curAns = (cur && typeof cur.answered === "object" && cur.answered) ? cur.answered : {};
    const mergedAns = Object.assign({}, curAns);
    Object.keys(impAns).forEach((qid) => {
      const a = curAns[qid];
      const b = impAns[qid];
      if (!b || typeof b !== "object") return;
      if (!a || (Number(b.ts) || 0) >= (Number(a.ts) || 0)) {
        mergedAns[qid] = b;
      }
    });
    base.answered = mergedAns;

    // Mistakes: union of both, unless the other side has a strictly newer correct answer and already cleared the mistake
    const curMis = (cur && cur.mistakes) || {};
    const impMis = (imp && imp.mistakes) || {};
    const mergedMis = {};
    const allMisIds = new Set([...Object.keys(curMis), ...Object.keys(impMis)]);
    allMisIds.forEach((qid) => {
      const inCur = !!curMis[qid];
      const inImp = !!impMis[qid];
      if (inCur && inImp) {
        mergedMis[qid] = true;
      } else if (inCur) {
        const b = impAns[qid];
        const a = curAns[qid];
        const clearedByNewerImp = b && b.ok && (Number(b.ts) || 0) > (Number(a && a.ts) || 0);
        if (!clearedByNewerImp) mergedMis[qid] = true;
      } else if (inImp) {
        const a = curAns[qid];
        const b = impAns[qid];
        const clearedByNewerCur = a && a.ok && (Number(a.ts) || 0) > (Number(b && b.ts) || 0);
        if (!clearedByNewerCur) mergedMis[qid] = true;
      }
    });
    base.mistakes = mergedMis;

    // Additive union maps (never lose stars, calendar check-ins, read sections, or mastered flashcards)
    base.stars = Object.assign({}, cur.stars || {}, imp.stars || {});
    base.daysDone = Object.assign({}, cur.daysDone || {}, imp.daysDone || {});
    base.studiedSec = Object.assign({}, cur.studiedSec || {}, imp.studiedSec || {});
    base.fcDone = Object.assign({}, cur.fcDone || {}, imp.fcDone || {});

    // Best mock scores: keep highest score per session
    const mergedBest = Object.assign({}, cur.bestMock || {});
    Object.keys(imp.bestMock || {}).forEach((sid) => {
      const v = Number(imp.bestMock[sid]);
      if (Number.isFinite(v) && (mergedBest[sid] === undefined || v > Number(mergedBest[sid]))) {
        mergedBest[sid] = v;
      }
    });
    base.bestMock = mergedBest;

    // Mock history records: deduplicate by title+score+ts
    const recMap = new Map();
    [...(Array.isArray(cur.mockRecords) ? cur.mockRecords : []), ...(Array.isArray(imp.mockRecords) ? imp.mockRecords : [])].forEach((r) => {
      if (!r || typeof r !== "object") return;
      const k = `${r.title || ""}|${r.score}|${r.ts || 0}`;
      recMap.set(k, r);
    });
    base.mockRecords = Array.from(recMap.values()).sort((a, b) => (Number(a.ts) || 0) - (Number(b.ts) || 0));

    // Per-quiz picks & resume cursors: merge picks per quizKey, prefer newer cursor
    const curRes = cur.quizResume || {};
    const impRes = imp.quizResume || {};
    const mergedRes = Object.assign({}, curRes);
    Object.keys(impRes).forEach((qk) => {
      const a = curRes[qk];
      const b = impRes[qk];
      if (!a || (Number(b && b.ts) || 0) >= (Number(a && a.ts) || 0)) {
        mergedRes[qk] = b;
      }
    });
    base.quizResume = mergedRes;

    const curPicks = cur.quizPicks || {};
    const impPicks = imp.quizPicks || {};
    const mergedPicks = {};
    const allQKeys = new Set([...Object.keys(curPicks), ...Object.keys(impPicks)]);
    allQKeys.forEach((qk) => {
      const aMap = curPicks[qk] || {};
      const bMap = impPicks[qk] || {};
      const impIsNewer = (Number(impRes[qk] && impRes[qk].ts) || 0) >= (Number(curRes[qk] && curRes[qk].ts) || 0);
      mergedPicks[qk] = impIsNewer ? Object.assign({}, aMap, bMap) : Object.assign({}, bMap, aMap);
    });
    base.quizPicks = mergedPicks;

    // Last active unfinished quiz: keep whichever is newer
    if (imp.lastActiveQuiz && typeof imp.lastActiveQuiz === "object") {
      const curTs = Number(cur.lastActiveQuiz && cur.lastActiveQuiz.updatedAt) || 0;
      const impTs = Number(imp.lastActiveQuiz.updatedAt) || 0;
      if (!cur.lastActiveQuiz || impTs >= curTs) {
        base.lastActiveQuiz = imp.lastActiveQuiz;
      }
    }

    // Calendar start date: preserve earlier non-empty start date; adopt exam date if current device is fresh
    if (imp.planStartDate && (!cur.planStartDate || String(imp.planStartDate) < String(cur.planStartDate))) {
      base.planStartDate = imp.planStartDate;
    }
    if (Object.keys(curAns).length === 0 && imp.customDate) {
      base.customDate = imp.customDate;
      if (imp.targetExam) base.targetExam = imp.targetExam;
    }

    // Local plaza passes: deduplicate by id
    const pMap = new Map();
    [...(Array.isArray(cur.plazaPasses) ? cur.plazaPasses : []), ...(Array.isArray(imp.plazaPasses) ? imp.plazaPasses : [])].forEach((p) => {
      if (p && p.id) pMap.set(p.id, p);
    });
    base.plazaPasses = Array.from(pMap.values());
    return base;
  }

  // Import JSON handler (Smart Merge)
  const importInp = $("#importProgressInput");
  if (importInp) {
    importInp.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          if (typeof parsed !== "object" || !parsed || !parsed.answered) throw new Error("格式不符");
          prog = mergeProgressData(prog, parsed);
          saveProgress();
          applyTheme(prog.theme);
          switchView(state.view);
          renderResumeQuizDock();
          const ansCnt = Object.keys(prog.answered).length;
          const misCnt = Object.keys(prog.mistakes).length;
          const starCnt = Object.keys(prog.stars).length;
          const dayCnt = Object.keys(prog.daysDone).length;
          trackEvent("progress_backup", { action: "import_merge", answered_count: ansCnt });
          alert(`✅ 學習紀錄已智慧合併完成（未覆蓋既有資料）！\n目前累計：已答 ${ansCnt} 題・錯題 ${misCnt} 題・收藏 ${starCnt} 題・完成打卡 ${dayCnt} 關。`);
        } catch (_e) {
          alert("匯入失敗：請選擇由本站匯出的 JSON 學習紀錄檔。");
        }
        importInp.value = "";
      };
      reader.readAsText(file, "utf-8");
    });
  }

  document.addEventListener("change", (e) => {
    if (e.target && e.target.id === "customExamDateInput" && e.target.value) {
      prog.customDate = e.target.value;
      prog.targetExam = "custom";
      saveProgress();
      renderPath();
      trackEvent("exam_date_set", { target_exam: "custom", exam_date: prog.customDate });
    }
  });

  const bankSearchInp = $("#bankSearchInput");
  if (bankSearchInp) {
    // Only toggle Clear button & hide empty-search warning while typing; do NOT show questions until Search clicked!
    bankSearchInp.addEventListener("input", (e) => {
      const clearBtn = $("#bankClearBtn");
      if (clearBtn) clearBtn.style.display = e.target.value.length > 0 ? "inline-flex" : "none";
      if (state.bankEmptySearchHint) {
        state.bankEmptySearchHint = false;
        const hintEl = $("#bankSearchHint");
        if (hintEl) hintEl.style.display = "none";
      }
    });
    bankSearchInp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        executeBankSearch();
      }
    });
  }
  $("#bankYearSelect").addEventListener("change", (e) => {
    state.bankYear = e.target.value;
    state.bankEmptySearchHint = false;
    state.bankPage = 1;
    if (state.bankActivated) renderBank();
    else {
      const hintEl = $("#bankSearchHint");
      if (hintEl) hintEl.style.display = "none";
    }
  });
  $("#bankChSelect").addEventListener("change", (e) => {
    state.bankCh = e.target.value;
    state.bankEmptySearchHint = false;
    state.bankPage = 1;
    if (state.bankActivated) renderBank();
    else {
      const hintEl = $("#bankSearchHint");
      if (hintEl) hintEl.style.display = "none";
    }
  });

  // Plaza Modal Form Submit & Live Bubble Preview
  document.addEventListener("submit", (e) => {
    if (e.target && e.target.id === "plazaSubmitForm") {
      e.preventDefault();
      handleSubmitPlazaPass();
    }
  });

  document.addEventListener("input", (e) => {
    if (!e.target) return;
    if (e.target.dataset && e.target.dataset.flab) {
      updateFormulaLabDom(e.target.dataset.flab);
      return;
    }
    if (e.target.id === "plazaNickInput" || e.target.id === "plazaScoreInput") {
      const nick = ($("#plazaNickInput") && $("#plazaNickInput").value.trim()) || "永續小達人";
      const score = ($("#plazaScoreInput") && $("#plazaScoreInput").value.trim()) || "85";
      state.plazaDraft.nickname = $("#plazaNickInput") ? $("#plazaNickInput").value : state.plazaDraft.nickname;
      state.plazaDraft.score = $("#plazaScoreInput") ? $("#plazaScoreInput").value : state.plazaDraft.score;
      const bubble = $("#plazaPreviewBubble");
      if (bubble) bubble.textContent = `⭐ ${nick} · ${score}分`;
    }
    if (e.target && e.target.id === "tutorCustomInput") {
      const qid = e.target.dataset.qid;
      if (qid) getTutorState(qid).customDraft = e.target.value;
    }
    if (e.target && e.target.id === "studyTutorInput") {
      const tid = e.target.dataset.tab || state.studyTab;
      getStudyTutorState(tid).customDraft = e.target.value;
    }
  });

  document.addEventListener("change", (e) => {
    if (e.target && e.target.dataset && e.target.dataset.flab) {
      updateFormulaLabDom(e.target.dataset.flab);
    }
  });

  // Draggable floating calculator widget
  (function initCalcDrag() {
    let dragging = false, offX = 0, offY = 0;
    document.addEventListener("pointerdown", (e) => {
      const hdr = e.target && e.target.closest && e.target.closest('[data-calc-drag="1"]');
      if (!hdr || (e.target.closest && e.target.closest("button"))) return;
      const box = $("#calcWidget");
      if (!box) return;
      const r = box.getBoundingClientRect();
      dragging = true;
      offX = e.clientX - r.left;
      offY = e.clientY - r.top;
      e.preventDefault();
    });
    document.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const box = $("#calcWidget");
      if (!box) return;
      const nx = Math.max(8, Math.min(window.innerWidth - box.offsetWidth - 8, e.clientX - offX));
      const ny = Math.max(8, Math.min(window.innerHeight - 60, e.clientY - offY));
      state.calc.posX = nx;
      state.calc.posY = ny;
      box.style.left = nx + "px";
      box.style.top = ny + "px";
      box.style.right = "auto";
      box.style.bottom = "auto";
    });
    document.addEventListener("pointerup", () => { dragging = false; });
  })();

  // Keyboard shortcuts during Quiz, Calculator & Modal
  document.addEventListener("keydown", (e) => {
    if (e.target && e.target.id === "tutorCustomInput") {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        const qid = e.target.dataset.qid;
        if (qid) askAiTutor(qid, "custom", e.target.value);
      }
      return;
    }
    if (e.target && e.target.id === "studyTutorInput") {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        const tid = e.target.dataset.tab || state.studyTab;
        askStudyTutor(tid, "custom", e.target.value);
      }
      return;
    }
    if (e.target && e.target.id === "tutorByokInput") {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        const saveBtn = document.querySelector('[data-action="tutor-byok-save"]');
        if (saveBtn) saveBtn.click();
      }
      return;
    }
    const pm = $("#plazaModal");
    if (pm && pm.classList.contains("open")) {
      if (e.key === "Escape") pm.classList.remove("open");
      return;
    }
    const gm = $("#guideModal");
    if (gm && gm.classList.contains("open")) {
      if (e.key === "Escape") gm.classList.remove("open");
      return;
    }
    if (state.calc.open && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      if (e.key === "Escape") {
        state.calc.open = false;
        renderCalcWidget();
        return;
      }
      if (/^[0-9.()]$/.test(e.key)) { e.preventDefault(); handleCalcKey(e.key); return; }
      if (e.key === "+" || e.key === "-") { e.preventDefault(); handleCalcKey(e.key); return; }
      if (e.key === "*") { e.preventDefault(); handleCalcKey("×"); return; }
      if (e.key === "/") { e.preventDefault(); handleCalcKey("÷"); return; }
      if (e.key === "Enter" || e.key === "=") { e.preventDefault(); handleCalcKey("="); return; }
      if (e.key === "Backspace") { e.preventDefault(); handleCalcKey("BS"); return; }
    }
    if (state.view !== "practice" || !state.quiz) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
    const k = e.key.toUpperCase();
    const numMap = { "1": "A", "2": "B", "3": "C", "4": "D" };
    if (LETTERS.includes(k)) handlePickOption(k);
    else if (numMap[k]) handlePickOption(numMap[k]);
    else if (e.key === "ArrowRight") {
      const activeItems = getActiveQuizItems(state.quiz);
      if (state.quiz.idx < activeItems.length - 1) {
        state.quiz.idx++;
        saveQuizResume();
        renderActiveQuiz();
        requestAnimationFrame(() => scrollToCard("#quizWorkspace .question-card"));
      }
    } else if (e.key === "ArrowLeft") {
      if (state.quiz.idx > 0) {
        state.quiz.idx--;
        saveQuizResume();
        renderActiveQuiz();
        requestAnimationFrame(() => scrollToCard("#quizWorkspace .question-card"));
      }
    } else if (k === "S") {
      const activeItems = getActiveQuizItems(state.quiz);
      const cur = activeItems[state.quiz.idx];
      if (cur) {
        if (prog.stars[cur.id]) delete prog.stars[cur.id]; else prog.stars[cur.id] = true;
        saveProgress();
        renderActiveQuiz();
      }
    }
  });

  // ==================== NATIVE SITE AUTO-UPDATE CHECKER (version.json) ====================
  const UPDATE_CHECK_COOLDOWN_MS = 5 * 60 * 1000;
  const updateState = {
    pending: null,       // { version, buildId, updatedAt, notes }
    dismissed: false,
    lastCheckTs: 0,
    checking: false
  };

  function getLocalBuildId() {
    const m = document.querySelector('meta[name="build-id"]');
    return m && m.content ? String(m.content).trim() : "";
  }

  function syncUpdateBannerVisibility() {
    const banner = $("#updateBanner");
    if (!banner) return;
    const isBusyInQuiz = state.view === "practice" && !!state.quiz;
    const shouldShow = !!updateState.pending && !updateState.dismissed && !isBusyInQuiz;
    banner.style.display = shouldShow ? "block" : "none";
  }

  function renderUpdateBannerContent(info) {
    const textEl = $("#updateBannerText");
    const listEl = $("#updateNotesList");
    const footEl = $("#updateNotesFoot");
    const toggleBtn = $("#updateNotesToggle");
    const notesBox = $("#updateBannerNotes");
    if (textEl) {
      const verLabel = info.version ? `（${info.version}）` : "";
      textEl.textContent = `題庫或系統有新版本${verLabel}可用`;
    }
    const notes = Array.isArray(info.notes) ? info.notes.filter((x) => typeof x === "string" && x.trim()) : [];
    if (toggleBtn && notesBox) {
      toggleBtn.style.display = notes.length > 0 ? "inline-flex" : "none";
      if (!notes.length) {
        notesBox.style.display = "none";
        toggleBtn.setAttribute("aria-expanded", "false");
      }
    }
    if (listEl) {
      listEl.innerHTML = "";
      notes.forEach((line) => {
        const li = document.createElement("li");
        li.textContent = line;
        listEl.appendChild(li);
      });
    }
    if (footEl) {
      const dateStr = info.updatedAt ? `更新日期：${info.updatedAt} · ` : "";
      footEl.textContent = `${dateStr}點擊「立即更新」會完整保留您的作答進度、錯題本與月曆紀錄。`;
    }
  }

  function applySiteUpdate() {
    try {
      const bid = (updateState.pending && updateState.pending.buildId) || String(Date.now());
      const basePath = window.location.pathname || "/";
      const hash = window.location.hash || "";
      const nextUrl = `${basePath}?_u=${encodeURIComponent(bid)}${hash}`;
      window.location.replace(nextUrl);
    } catch (_e) {
      window.location.reload();
    }
  }

  function cleanUpdateQueryParam() {
    try {
      if (window.location.search && window.location.search.indexOf("_u=") !== -1) {
        const cleanUrl = (window.location.pathname || "/") + (window.location.hash || "");
        history.replaceState(history.state, "", cleanUrl);
      }
    } catch (_e) {}
  }

  function checkForSiteUpdate(force) {
    try {
      if (window.location.protocol === "file:") return;
      if (typeof fetch !== "function") return;
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;
      const localBuild = getLocalBuildId();
      if (!localBuild) return;
      if (updateState.checking || updateState.dismissed) return;
      const now = Date.now();
      if (!force && now - updateState.lastCheckTs < UPDATE_CHECK_COOLDOWN_MS) return;

      updateState.checking = true;
      updateState.lastCheckTs = now;

      fetch(`./version.json?_t=${now}`, { cache: "no-store" })
        .then((res) => (res && res.ok ? res.json() : null))
        .then((info) => {
          updateState.checking = false;
          if (!info || typeof info !== "object" || !info.buildId) return;
          if (String(info.buildId).trim() !== localBuild) {
            updateState.pending = {
              version: String(info.version || ""),
              buildId: String(info.buildId).trim(),
              updatedAt: String(info.updatedAt || ""),
              notes: Array.isArray(info.notes) ? info.notes : []
            };
            renderUpdateBannerContent(updateState.pending);
            syncUpdateBannerVisibility();
          }
        })
        .catch(() => {
          updateState.checking = false;
        });
    } catch (_e) {
      updateState.checking = false;
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      checkForSiteUpdate(false);
    } else if (state.quiz) {
      saveLastActiveQuiz();
    }
  });
  window.addEventListener("pagehide", () => {
    if (state.quiz) saveLastActiveQuiz();
  });
  window.addEventListener("pageshow", (e) => {
    if (e && e.persisted) checkForSiteUpdate(true);
  });

  // Init
  cleanUpdateQueryParam();
  applyTheme(prog.theme);
  updateBadges();
  applyRouteFromHash(window.location.hash || "#path");
  syncHistory(true);
  renderResumeQuizDock();
  setTimeout(() => checkForSiteUpdate(true), 1200);
})();

