#!/usr/bin/env node
// Yayın derlemesinde (YAYIN=1) ekip içi ekranların olmadığını denetler: /tasarim sayfaları, onlara giden bağlantılar,
// altbilgideki "Prototip" sütunu ve "Açık karar" rozetleri. Bu betik YAYIN YAPMAZ.
// Geçici bir kopyada derler; .next ve onizleme-cikti klasörlerine dokunmaz.
//
// Kullanım:  npm run yayin:denetim
//            node scripts/yayin-denetimi.mjs --tara .next    (hazır bir derlemeyi tarar; normal derlemede sorun bulmalıdır)
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const BANNED = [
  ["ekip sayfasına bağlantı", /href="\/tasarim/],
  ["altbilgide Prototip sütunu", /aria-label="Prototip"/],
  ["Açık karar rozeti ya da metni", /data-open-decision|[Aa]çık karar/],
];

function scan(next) {
  const app = path.join(next, "server", "app");
  const files = fs.readdirSync(app, { recursive: true }).map(String);
  const pages = files.filter((f) => f.endsWith(".html"));
  const problems = files.filter((f) => f.split(path.sep)[0].startsWith("tasarim")).map((f) => `${f}: ekip sayfası derlemede`);
  for (const f of pages) {
    const html = fs.readFileSync(path.join(app, f), "utf8");
    for (const [name, re] of BANNED) if (re.test(html)) problems.push(`${f}: ${name}`);
    if (!html.includes("data-preview-strip")) problems.push(`${f}: önizleme şeridi yok`);
  }
  if (pages.length < 50) problems.push(`yalnızca ${pages.length} sayfa bulundu; derleme eksik`);
  return { pages: pages.length, problems };
}

function buildCopy() {
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), "yayin-denetimi-"));
  for (const f of ["src", "package.json", "tsconfig.json", "next.config.ts", "postcss.config.mjs"]) fs.cpSync(path.join(root, f), path.join(copy, f), { recursive: true });
  for (const d of ["node_modules", "public"]) fs.symlinkSync(path.join(root, d), path.join(copy, d), "junction");
  const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
  const r = spawnSync(process.execPath, [nextBin, "build"], { cwd: copy, encoding: "utf8", env: { ...process.env, YAYIN: "1", ONIZLEME: "" } });
  if (r.status !== 0) console.error((r.stdout + r.stderr).split("\n").slice(-30).join("\n"));
  return { copy, ok: r.status === 0 };
}

const i = process.argv.indexOf("--tara");
let result;
if (i > 0) result = scan(path.resolve(process.argv[i + 1]));
else {
  const { copy, ok } = buildCopy();
  try {
    result = ok ? scan(path.join(copy, ".next")) : { pages: 0, problems: ["yayın derlemesi başarısız"] };
  } finally {
    fs.rmSync(copy, { recursive: true, force: true });
  }
}
result.problems.slice(0, 20).forEach((p) => console.log("  ✗ " + p));
if (result.problems.length > 20) console.log(`  … ve ${result.problems.length - 20} sorun daha`);
console.log(`${result.pages} sayfa tarandı, ${result.problems.length} sorun`);
console.log(result.problems.length ? "SONUÇ: BAŞARISIZ" : "SONUÇ: GEÇTİ");
process.exit(result.problems.length ? 1 : 0);
