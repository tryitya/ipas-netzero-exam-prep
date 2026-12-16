#!/usr/bin/env node
/**
 * Exports window.__IPAS_HANDBOOK__ (data/handbook.js) to a standalone Markdown textbook
 * at docs/ipas-zero-foundation-handbook.md for zero-drift maintenance.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const repoRoot = process.cwd();
const srcPath = path.join(repoRoot, "data", "handbook.js");
const outDir = path.join(repoRoot, "docs");
const outPath = path.join(outDir, "ipas-zero-foundation-handbook.md");

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(srcPath, "utf8"), sandbox);
const hb = sandbox.window.__IPAS_HANDBOOK__;
if (!hb || !Array.isArray(hb.lessons)) {
  throw new Error("window.__IPAS_HANDBOOK__ not found in data/handbook.js");
}

function htmlToMd(str) {
  return String(str || "")
    .replace(/<br\s*\/?>/gi, "\n  ")
    .replace(/<strong>([\s\S]*?)<\/strong>/gi, "**$1**")
    .replace(/<code>([\s\S]*?)<\/code>/gi, "`$1`")
    .replace(/<[^>]+>/g, "")
    .trim();
}

const lines = [];
lines.push(`# ${hb.title}`);
lines.push("");
lines.push(`> ${hb.subtitle}`);
lines.push(">");
lines.push(`> ${hb.disclaimer}`);
lines.push("");
lines.push("## 課程目錄");
lines.push("");
hb.lessons.forEach((l) => {
  lines.push(`- **${l.num}｜${l.title}**（${l.subjectTag} · ${l.readTime}）`);
});
lines.push("");
lines.push("---");
lines.push("");

hb.lessons.forEach((l) => {
  lines.push(`## ${l.num}｜${l.title}`);
  lines.push("");
  lines.push(`- **單元定位**：${l.badge}｜${l.subjectTag}（建議閱讀 ${l.readTime}）`);
  lines.push(`- **核心導讀**：${l.summary}`);
  lines.push("");
  if (l.analogy) {
    lines.push(`> **${l.analogy.title}**`);
    lines.push(`>`);
    lines.push(`> ${l.analogy.text}`);
    lines.push("");
  }
  (l.sections || []).forEach((sec) => {
    lines.push(`### ${sec.heading}`);
    lines.push("");
    if (sec.table && Array.isArray(sec.table.headers)) {
      lines.push(`| ${sec.table.headers.map(htmlToMd).join(" | ")} |`);
      lines.push(`| ${sec.table.headers.map(() => "---").join(" | ")} |`);
      (sec.table.rows || []).forEach((row) => {
        lines.push(`| ${row.map(htmlToMd).join(" | ")} |`);
      });
      lines.push("");
    }
    if (Array.isArray(sec.bullets)) {
      sec.bullets.forEach((b) => {
        lines.push(`- ${htmlToMd(b)}`);
      });
      lines.push("");
    }
  });
  if (Array.isArray(l.pitfalls) && l.pitfalls.length) {
    lines.push("### ⚠️ 新手最常踩的雷");
    lines.push("");
    l.pitfalls.forEach((p) => {
      lines.push(`- ${htmlToMd(p)}`);
    });
    lines.push("");
  }
  lines.push("---");
  lines.push("");
});

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, lines.join("\n"), "utf8");
console.log(`Exported ${outPath} (${lines.length} lines)`);
