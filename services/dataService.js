/**
 * iPAS 淨零碳規劃管理師（初級）｜前後端分離資料服務層 (1.0.0 · services/dataService.js)
 * 封裝 QuestionService、ProgressService、PlazaService
 * 支援 LocalStorage（離線可用）、Firebase Firestore REST API、以及未來商用 REST API 無痛切換。
 */
(function () {
  "use strict";

  const CFG = window.__IPAS_CONFIG__ || {
    version: "1.0.0",
    dataMode: "local",
    firebase: {},
    plazaCollection: "ipas_plaza_passers",
    apiBaseUrl: "",
    features: { passPlaza: true, showDemoPassers: true }
  };

  const STORAGE_KEY = "ipas_netzero_prep_v1";

  function makeUid() {
    return "u_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  // ==================== 1. QUESTION SERVICE ====================
  const QuestionService = {
    getRawPayload() {
      return window.__IPAS_DATA__;
    },
    getStudyGuide() {
      return window.__IPAS_STUDY__;
    },
    getGenerator() {
      return window.__IPAS_GENERATOR__ || null;
    }
  };

  // ==================== 2. PROGRESS SERVICE ====================
  const ProgressService = {
    storageKey: STORAGE_KEY,

    createDefault() {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const startIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
      const dt = new Date(today.getTime());
      dt.setDate(dt.getDate() + 14);
      const defaultIso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      return {
        answered: {},
        mistakes: {},
        stars: {},
        bestMock: {},
        mockRecords: [],
        studiedSec: {},
        fcDone: {},
        daysDone: {},
        quizResume: {},
        quizPicks: {},
        lastActiveQuiz: null,
        skipMastered: false,
        targetExam: "custom",
        customDate: defaultIso,
        planStartDate: startIso,
        planStartLocked: false,
        planStartAutoFixed: false,
        theme: "light",
        plazaPasses: [],
        genStats: { totalGeneratedAnswered: 0, totalGeneratedCorrect: 0 },
        userProfile: { uid: makeUid(), tier: "free" }
      };
    },

    load() {
      const def = this.createDefault();
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        return {
          answered: saved.answered || def.answered,
          mistakes: saved.mistakes || def.mistakes,
          stars: saved.stars || def.stars,
          bestMock: saved.bestMock || def.bestMock,
          mockRecords: Array.isArray(saved.mockRecords) ? saved.mockRecords : def.mockRecords,
          studiedSec: saved.studiedSec || def.studiedSec,
          fcDone: saved.fcDone || def.fcDone,
          daysDone: saved.daysDone || def.daysDone,
          quizResume: saved.quizResume || def.quizResume,
          quizPicks: saved.quizPicks || def.quizPicks,
          lastActiveQuiz: (saved.lastActiveQuiz && typeof saved.lastActiveQuiz === "object") ? saved.lastActiveQuiz : null,
          skipMastered: Boolean(saved.skipMastered),
          targetExam: saved.targetExam || def.targetExam,
          customDate: saved.customDate || def.customDate,
          planStartDate: saved.planStartDate || def.planStartDate,
          planStartLocked: Boolean(saved.planStartLocked),
          planStartAutoFixed: Boolean(saved.planStartAutoFixed),
          theme: saved.theme || def.theme,
          plazaPasses: Array.isArray(saved.plazaPasses) ? saved.plazaPasses : [],
          genStats: (saved.genStats && typeof saved.genStats === "object") ? saved.genStats : def.genStats,
          userProfile: (saved.userProfile && saved.userProfile.uid) ? saved.userProfile : def.userProfile
        };
      } catch (_e) {
        return def;
      }
    },

    save(prog) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
      } catch (_e) {}
    },

    reset() {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_e) {}
      return this.load();
    }
  };

  // ==================== 3. PLAZA SERVICE (合格者大廳) ====================
  const DEMO_PASSERS = [
    {
      id: "demo-1", isDemo: true, nickname: "碳盤查小尖兵", score: 83,
      answeredCount: 412, showMistakes: true, mistakeCount: 24,
      examTag: "115 第 2 次初級", note: "L11 76 / L12 90 一次獲證！動態計算工廠刷到反射動作超關鍵！",
      avatar: { skin: 1, hair: 2, shirt: 0, acc: 4, mood: 0 }, submittedAt: "2026-09-05T09:15:00Z"
    },
    {
      id: "demo-2", isDemo: true, nickname: "CBAM 出口戰士", score: 78,
      answeredCount: 356, showMistakes: true, mistakeCount: 18,
      examTag: "115 第 3 次初級", note: "靠雙科平均 70 過關！ISO 14068-1 跟 CBAM 必背表真的救命。",
      avatar: { skin: 0, hair: 0, shirt: 2, acc: 1, mood: 1 }, submittedAt: "2026-11-22T12:30:00Z"
    },
    {
      id: "demo-3", isDemo: true, nickname: "廠務轉型工程師", score: 89,
      answeredCount: 520, showMistakes: false, mistakeCount: 0,
      examTag: "115 第 2 次初級", note: "考科二記得帶國考計算機，生質 CO2 與單位換算陷阱題全閃過！",
      avatar: { skin: 2, hair: 3, shirt: 1, acc: 3, mood: 3 }, submittedAt: "2026-09-08T14:20:00Z"
    },
    {
      id: "demo-4", isDemo: true, nickname: "綠領轉職小白", score: 74,
      answeredCount: 298, showMistakes: true, mistakeCount: 31,
      examTag: "115 第 3 次初級", note: "文組零基礎用 14 天路徑＋AI 變體出題器，考科一 68、考科二 80 順利拿證！",
      avatar: { skin: 1, hair: 5, shirt: 4, acc: 2, mood: 2 }, submittedAt: "2026-11-25T05:10:00Z"
    },
    {
      id: "demo-5", isDemo: true, nickname: "LCA 搖籃專家", score: 92,
      answeredCount: 640, showMistakes: true, mistakeCount: 9,
      examTag: "115 第 3 次初級", note: "類別 1-6 快判引擎＋16 大高頻陷阱每天睡前看一遍，進考場完全不慌！",
      avatar: { skin: 3, hair: 4, shirt: 3, acc: 1, mood: 0 }, submittedAt: "2026-11-26T16:40:00Z"
    }
  ];

  function isFirebaseReady() {
    return CFG.dataMode === "firebase" && CFG.firebase && CFG.firebase.projectId && CFG.firebase.apiKey;
  }

  function toFsVal(v) {
    if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (typeof v === "boolean") return { booleanValue: v };
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const fields = {};
      Object.keys(v).forEach((k) => { fields[k] = toFsVal(v[k]); });
      return { mapValue: { fields } };
    }
    return { stringValue: String(v == null ? "" : v) };
  }

  function fromFsVal(obj) {
    if (!obj || typeof obj !== "object") return "";
    if ("stringValue" in obj) return obj.stringValue;
    if ("integerValue" in obj) return Number(obj.integerValue);
    if ("doubleValue" in obj) return Number(obj.doubleValue);
    if ("booleanValue" in obj) return Boolean(obj.booleanValue);
    if ("timestampValue" in obj) return obj.timestampValue;
    if ("mapValue" in obj) {
      const out = {};
      const f = (obj.mapValue && obj.mapValue.fields) || {};
      Object.keys(f).forEach((k) => { out[k] = fromFsVal(f[k]); });
      return out;
    }
    return "";
  }

  function fromFsDoc(doc) {
    const f = doc.fields || {};
    const id = String(doc.name || "").split("/").pop() || makeUid();
    const showMistakes = f.showMistakes ? Boolean(fromFsVal(f.showMistakes)) : false;
    return {
      id,
      nickname: fromFsVal(f.nickname) || "合格考生",
      score: Number(fromFsVal(f.score) || 70),
      answeredCount: Number(fromFsVal(f.answeredCount) || 0),
      showMistakes,
      mistakeCount: showMistakes ? Math.max(0, Math.floor(Number(fromFsVal(f.mistakeCount) || 0))) : 0,
      examTag: fromFsVal(f.examTag) || "正式考試",
      note: fromFsVal(f.note) || "",
      avatar: fromFsVal(f.avatar) || { skin: 1, hair: 0, shirt: 0, acc: 0, mood: 0 },
      submittedAt: fromFsVal(f.submittedAt) || new Date().toISOString(),
      source: "firebase"
    };
  }

  const HARMFUL_SPAM_TERMS = [
    "加賴", "加line", "lineid", "加我line", "加我賴", "免費領", "領飆股",
    "代考", "槍手", "賣題庫", "賣答案", "買答案", "保證包過", "必過保證",
    "穩賺不賠", "投資群", "帶單", "娛樂城", "線上博弈", "信用版", "高利貸",
    "約炮", "援交", "外約", "色情網站", "成人影片"
  ];
  const HARMFUL_ABUSE_TERMS = [
    "幹你娘", "幹您娘", "肏你媽", "操你媽", "去死吧", "全家死光", "死全家",
    "智障", "白癡", "低能兒", "腦殘", "廢物垃圾", "垃圾人", "臭婊子", "賤人",
    "fuck", "shit", "bitch", "asshole", "bastard", "motherfucker", "cunt",
    "nigger", "faggot", "kill yourself", "suicide"
  ];

  function normalizeForModeration(str) {
    const half = String(str || "").replace(/[\uFF01-\uFF5E]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)
    );
    return half.toLowerCase().replace(/[\s\-_.*·•/|\\~`'"!@#$%^&()\[\]{}]+/g, "");
  }

  function checkSafeText(raw, fieldLabel, opts = {}) {
    const text = String(raw || "").trim();
    if (!text) return "";
    if (/[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/.test(text)) {
      throw new Error(`${fieldLabel}包含不可見控制字元，請重新輸入。`);
    }
    if (/[<>]|javascript\s*:|data\s*:text\/html|on(?:error|load|click|mouseover)\s*=|drop\s+table|union\s+select/i.test(text)) {
      throw new Error(`${fieldLabel}請勿包含 HTML 標籤或程式碼語法。`);
    }
    if (/(?:https?:\/\/|www\.|[a-z0-9-]+\.(?:com|net|org|tw|cc|ly|io|me|xyz|top|vip)\b)/i.test(text)) {
      throw new Error(`${fieldLabel}請勿包含網址或外部連結。`);
    }
    const compact = normalizeForModeration(text);
    for (const term of HARMFUL_SPAM_TERMS) {
      if (compact.includes(term)) {
        throw new Error(`${fieldLabel}疑似包含廣告導流或不當商業內容，請修改後再送出。`);
      }
    }
    const digitsOnly = text.replace(/[\s\-().]/g, "");
    if (/09\d{8}/.test(digitsOnly) || /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text)) {
      throw new Error(`為保護您的隱私，${fieldLabel}請勿填寫手機號碼或 Email。`);
    }
    const lowerRaw = text.toLowerCase();
    for (const bad of HARMFUL_ABUSE_TERMS) {
      const badCompact = bad.replace(/\s+/g, "");
      if (lowerRaw.includes(bad) || compact.includes(badCompact)) {
        throw new Error(`${fieldLabel}包含不適當或攻擊性用語，請以友善正向的文字分享喔！`);
      }
    }
    if (/(.)\1{5,}/.test(text)) {
      throw new Error(`${fieldLabel}請勿輸入大量重複字元洗版。`);
    }
    if (opts.requireReadable && !/[\u4E00-\u9FFF\u3400-\u4DBFA-Za-z0-9]/.test(text)) {
      throw new Error(`${fieldLabel}請至少包含中文字、英文或數字。`);
    }
    return text;
  }

  const PlazaService = {
    checkSafeText,

    getModeLabel() {
      if (isFirebaseReady()) return { mode: "firebase", label: "雲端社群即時同步中" };
      if (CFG.dataMode === "api" && CFG.apiBaseUrl) return { mode: "api", label: "雲端社群即時同步中" };
      return { mode: "local", label: "本機預覽模式" };
    },

    validateEntry(raw) {
      const nickname = checkSafeText(String(raw.nickname || "").trim().slice(0, 16), "暱稱", { requireReadable: true });
      const score = Number(raw.score);
      if (!nickname) throw new Error("請輸入您的暱稱（最多 16 字）。");
      if (!Number.isFinite(score) || score < 70 || score > 100) {
        throw new Error("獲證平均分數需介於 70 到 100 分之間喔！");
      }
      const examTag = checkSafeText(String(raw.examTag || "正式考試").trim().slice(0, 20), "報考梯次");
      const note = checkSafeText(String(raw.note || "").trim().slice(0, 60), "鼓勵的話／心得");
      const showMistakes = Boolean(raw.showMistakes);
      const mistakeCount = showMistakes ? Math.max(0, Math.floor(Number(raw.mistakeCount) || 0)) : 0;
      const av = raw.avatar || {};
      return {
        id: raw.id || "pass_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
        nickname,
        score: Number(score.toFixed(2)),
        answeredCount: Math.max(0, Math.floor(Number(raw.answeredCount) || 0)),
        showMistakes,
        mistakeCount,
        examTag: examTag || "正式考試",
        note,
        avatar: {
          skin: Math.max(0, Math.min(3, Math.floor(Number(av.skin) || 0))),
          hair: Math.max(0, Math.min(5, Math.floor(Number(av.hair) || 0))),
          shirt: Math.max(0, Math.min(5, Math.floor(Number(av.shirt) || 0))),
          acc: Math.max(0, Math.min(4, Math.floor(Number(av.acc) || 0))),
          mood: Math.max(0, Math.min(3, Math.floor(Number(av.mood) || 0)))
        },
        submittedAt: new Date().toISOString(),
        isSelf: true
      };
    },

    async listPassers(prog, opts = {}) {
      const includeDemo = opts.includeDemo !== false;
      const localSelf = (prog.plazaPasses || []).map((p) => ({ ...p, isSelf: true }));
      let remoteList = [];
      let remoteError = "";

      if (isFirebaseReady()) {
        try {
          const col = encodeURIComponent(CFG.plazaCollection || "ipas_plaza_passers");
          const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(CFG.firebase.projectId)}/databases/(default)/documents/${col}?pageSize=100&key=${encodeURIComponent(CFG.firebase.apiKey)}`;
          const res = await fetch(url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          remoteList = (data.documents || []).map(fromFsDoc);
        } catch (_err) {
          remoteError = "雲端連線暫時忙碌，目前先顯示本機與示範紀錄。";
        }
      } else if (CFG.dataMode === "api" && CFG.apiBaseUrl) {
        try {
          const res = await fetch(`${CFG.apiBaseUrl.replace(/\/$/, "")}/plaza`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          remoteList = Array.isArray(data) ? data : (data.items || []);
        } catch (_e) {
          remoteError = "雲端連線暫時忙碌，目前先顯示本機與示範紀錄。";
        }
      }

      const byId = new Map();
      remoteList.forEach((item) => byId.set(item.id, item));
      localSelf.forEach((item) => {
        const existing = byId.get(item.id);
        byId.set(item.id, {
          ...item,
          source: (existing && existing.source) || item.source || "local",
          isSelf: true
        });
      });

      let combined = Array.from(byId.values());
      if (includeDemo) {
        DEMO_PASSERS.forEach((d) => {
          if (!byId.has(d.id)) combined.push(d);
        });
      }
      combined.sort((a, b) => String(b.submittedAt || "").localeCompare(String(a.submittedAt || "")));
      return { items: combined, remoteError, modeInfo: this.getModeLabel() };
    },

    hasSubmittedPass(prog) {
      return Array.isArray(prog && prog.plazaPasses) && prog.plazaPasses.length > 0;
    },

    async submitPass(prog, rawInput, onSave) {
      if (this.hasSubmittedPass(prog)) {
        throw new Error("此瀏覽器已完成上榜回報，每位考友限留名一次喔！");
      }
      const entry = this.validateEntry(rawInput);
      entry.source = "local";
      let syncedRemote = false;

      if (isFirebaseReady()) {
        const col = encodeURIComponent(CFG.plazaCollection || "ipas_plaza_passers");
        const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(CFG.firebase.projectId)}/databases/(default)/documents/${col}?key=${encodeURIComponent(CFG.firebase.apiKey)}`;
        const fields = {
          nickname: toFsVal(entry.nickname),
          score: toFsVal(entry.score),
          answeredCount: toFsVal(entry.answeredCount),
          showMistakes: toFsVal(entry.showMistakes),
          mistakeCount: toFsVal(entry.mistakeCount),
          examTag: toFsVal(entry.examTag),
          note: toFsVal(entry.note),
          avatar: toFsVal(entry.avatar),
          submittedAt: { timestampValue: entry.submittedAt }
        };
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fields })
        });
        if (!res.ok) throw new Error(`雲端寫入失敗 (HTTP ${res.status})，請稍後再試。`);
        const created = await res.json();
        if (created && created.name) {
          entry.id = created.name.split("/").pop();
        }
        entry.source = "firebase";
        syncedRemote = true;
      } else if (CFG.dataMode === "api" && CFG.apiBaseUrl) {
        const res = await fetch(`${CFG.apiBaseUrl.replace(/\/$/, "")}/plaza`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entry)
        });
        if (!res.ok) throw new Error(`API 寫入失敗 (HTTP ${res.status})`);
        entry.source = "api";
        syncedRemote = true;
      }

      if (!Array.isArray(prog.plazaPasses)) prog.plazaPasses = [];
      prog.plazaPasses.unshift(entry);
      if (typeof onSave === "function") onSave();
      return { entry, syncedRemote };
    },

    deleteLocalPass(prog, id, onSave) {
      prog.plazaPasses = (prog.plazaPasses || []).filter((p) => {
        if (p.id !== id) return true;
        return p.source === "firebase" || p.source === "api";
      });
      if (typeof onSave === "function") onSave();
    }
  };

  window.__IPAS_SERVICES__ = {
    config: CFG,
    questions: QuestionService,
    progress: ProgressService,
    plaza: PlazaService
  };
})();
