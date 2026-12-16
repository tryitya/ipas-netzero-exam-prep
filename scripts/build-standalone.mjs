#!/usr/bin/env node
/**
 * Builds a 100% self-contained standalone.html with all CSS, JS (including handbook.js),
 * and brand icon inlined as data URIs so it opens anywhere offline with zero broken assets.
 */
import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8");
const safeScript = (code) => code.replace(/<\/script>/gi, "<\\/script>");

let html = read("index.html");

// Inline favicon & brand icon as base64 data URIs
const brandPng = fs.readFileSync(path.join(repoRoot, "icons", "brand-icon.png"));
const brandDataUri = `data:image/png;base64,${brandPng.toString("base64")}`;
const fav32Png = fs.existsSync(path.join(repoRoot, "icons", "favicon-32x32.png"))
  ? fs.readFileSync(path.join(repoRoot, "icons", "favicon-32x32.png"))
  : brandPng;
const favDataUri = `data:image/png;base64,${fav32Png.toString("base64")}`;

html = html.replace(/<link rel="icon"[^>]*>\s*/g, "");
html = html.replace(/<link rel="apple-touch-icon"[^>]*>\s*/g, "");
html = html.replace(/<link rel="manifest"[^>]*>\s*/g, "");
html = html.replace(/<meta property="og:image"[^>]*>\s*/g, "");
html = html.replace(
  /<meta name="theme-color"([^>]*)>/,
  `<meta name="theme-color"$1>\n  <link rel="icon" type="image/png" href="${favDataUri}" />`
);
html = html.replaceAll("./icons/brand-icon.png", brandDataUri);

// Inline stylesheet
const css = read("styles.css");
html = html.replace(
  /<link rel="stylesheet" href="\.\/styles\.css(?:\?v=[^"]*)?"\s*\/?>/,
  () => `<style>\n${css}\n</style>`
);

// Inline all local scripts
const scripts = [
  "config.js",
  "data/questions.js",
  "data/study_guide.js",
  "data/handbook.js",
  "services/questionGenerator.js",
  "services/dataService.js",
  "app.js"
];

for (const rel of scripts) {
  const escaped = rel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<script src="\\./${escaped}(?:\\?v=[^"]*)?"><\\/script>`);
  const code = safeScript(read(rel));
  if (!re.test(html)) {
    throw new Error(`Could not find script tag for ./${rel} in index.html`);
  }
  html = html.replace(re, () => `<script>\n${code}\n</script>`);
}

// Disable external links inside static fallback if opened standalone
const outPath = path.join(repoRoot, "standalone.html");
fs.writeFileSync(outPath, html, "utf8");
const kb = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);
console.log(`Built ${outPath} (${kb} KB)`);
