/**
 * iPAS 淨零碳規劃管理師（初級）｜前端環境與後端服務設定檔 (1.0.0)
 * 前後端分離入口：未來切換 Firebase Firestore 或商用 REST API 只需修改此檔，無須改動 UI 程式。
 */
window.__IPAS_CONFIG__ = {
  version: "1.0.0",
  gaMeasurementId: "",
  shareUrl: "",

  // 資料儲存模式：
  // - "local"    : 純本機模式（不連外部資料庫，立即可體驗合格者大廳預覽）
  // - "firebase" : 連線 Google Firebase Firestore（填妥下方 firebase.apiKey 與 projectId 後切換即可）
  // - "api"      : 連線自建商用後端 API（如 Cloudflare Workers / Node.js，搭配 apiBaseUrl）
  dataMode: "local",

  // Google Firebase Web 設定（未來建立獨立 Firebase 專案後填入）
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  },
  plazaCollection: "ipas_plaza_passers",

  // 未來自建商用後端 API 基底網址（dataMode === "api" 時使用）
  apiBaseUrl: "",

  // RAG AI 助教與 AI 隨堂變體出題器後端代理端點（由 Cloudflare Worker 保管 Gemini API Key）
  aiTutorEndpoint: "/api/tutor",
  aiGenerateEndpoint: "/api/generate",

  // 功能開關
  features: {
    passPlaza: true,
    showDemoPassers: true,
    aiTutor: true,
    aiGenerator: true
  }
};
