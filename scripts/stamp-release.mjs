#!/usr/bin/env node
/**
 * Zero-dependency release stamper for static Cloudflare Workers deployment.
 * Computes per-file SHA-256 (8-char) hashes, stamps ?v=<hash> in index.html,
 * updates <meta name="build-id">, and writes version.json.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let cliVersion = "";
let cliDate = "";
const cliNotes = [];

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--version" && args[i + 1]) cliVersion = args[++i];
  else if (args[i] === "--date" && args[i + 1]) cliDate = args[++i];
  else if (args[i] === "--notes" && args[i + 1]) cliNotes.push(args[++i]);
}

const repoRoot = process.cwd();
const indexPath = path.join(repoRoot, "index.html");
const versionPath = path.join(repoRoot, "version.json");

let html = fs.readFileSync(indexPath, "utf8");
const verMatch = html.match(/<meta\s+name="version"\s+content="([^"]+)"\s*\/?>/);
const version = cliVersion || (verMatch ? verMatch[1] : "1.0.0");

let existingNotes = [];
if (fs.existsSync(versionPath)) {
  try {
    const prev = JSON.parse(fs.readFileSync(versionPath, "utf8"));
    if (Array.isArray(prev.notes)) existingNotes = prev.notes;
  } catch (_e) {}
}
const notes = cliNotes.length ? cliNotes : (existingNotes.length ? existingNotes : ["iPAS 淨零碳規劃管理師初級系統與題庫更新"]);

const candidateAssets = [
  "styles.css",
  "config.js",
  "data/questions.js",
  "data/study_guide.js",
  "data/handbook.js",
  "services/questionGenerator.js",
  "services/dataService.js",
  "app.js"
];

const assetHashes = {};
for (const rel of candidateAssets) {
  const full = path.join(repoRoot, rel);
  if (!fs.existsSync(full)) continue;
  const h = crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex").slice(0, 8);
  assetHashes[rel] = h;
  const escapedRel = rel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`((?:href|src)="\\./${escapedRel})(?:\\?v=[^"]*)?(")`, "g");
  html = html.replace(re, `$1?v=${h}$2`);
}

const buildHash = crypto
  .createHash("sha256")
  .update(version + "|" + Object.entries(assetHashes).map(([k, v]) => `${k}:${v}`).join("|"))
  .digest("hex")
  .slice(0, 10);

if (/<meta\s+name="version"\s+content="[^"]*"\s*\/?>/.test(html)) {
  html = html.replace(/<meta\s+name="version"\s+content="[^"]*"\s*\/?>/, `<meta name="version" content="${version}" />`);
}
html = html.replace(/(智能模擬出題與考前衝刺系統（)\d+\.\d+\.\d+(）)/g, `$1${version}$2`);
if (/<meta\s+name="build-id"\s+content="[^"]*"\s*\/?>/.test(html)) {
  html = html.replace(/<meta\s+name="build-id"\s+content="[^"]*"\s*\/?>/, `<meta name="build-id" content="${buildHash}" />`);
}

fs.writeFileSync(indexPath, html, "utf8");

const updatedAt = cliDate || new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" }).format(new Date());
fs.writeFileSync(versionPath, JSON.stringify({ version, buildId: buildHash, updatedAt, notes }, null, 2) + "\n", "utf8");
console.log(`Stamped release: version=${version} buildId=${buildHash} updatedAt=${updatedAt}`);
