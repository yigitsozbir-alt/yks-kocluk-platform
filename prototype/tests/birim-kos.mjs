/**
 * Birim testleri: tests/birim/*.test.mjs dosyalarının hepsi, Node'un kendi test çalıştırıcısıyla. Tarayıcı ve sunucu
 * gerekmez. Kullanım: npm run test:birim   (ya da: node tests/birim-kos.mjs)
 *
 * Geçme ölçütü: her dosyada en az bir test var; başarısız, iptal edilen, atlanan ya da ertelenen (todo) test yok.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "birim");
const files = fs.existsSync(dir)
  ? fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".test.mjs"))
      .sort()
      .map((f) => path.join(dir, f))
  : [];
const son = (metin, kod) => {
  console.log(`SONUÇ: ${metin}`);
  process.exit(kod);
};
if (!files.length) son("birim testi dosyası bulunamadı", 1);

const child = spawn(process.execPath, ["--no-warnings", "--test", "--test-reporter=spec", ...files], { stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" } });
let out = "";
child.stdout.setEncoding("utf8");
child.stdout.on("data", (c) => {
  out += c;
  process.stdout.write(c);
});
child.on("error", (e) => son(`birim testleri başlatılamadı (${e.message})`, 1));
child.on("close", (code) => {
  const say = (ad) => Number((out.match(new RegExp(`^ℹ ${ad} (\\d+)$`, "gm")) ?? []).pop()?.split(" ").pop() ?? NaN);
  const n = { tests: say("tests"), pass: say("pass"), fail: say("fail"), cancelled: say("cancelled"), skipped: say("skipped"), todo: say("todo") };
  // İçinde hiç test olmayan dosyayı Node "geçti" sayar ve adı yerine dosya yolunu yazar.
  const bos = files.filter((f) => out.split("\n").some((l) => /^\s*✔ /.test(l) && (l.includes(f) || l.includes(path.relative(process.cwd(), f)))));
  const sorun = [];
  if (Object.values(n).some(Number.isNaN)) sorun.push("özet okunamadı");
  if (code !== 0) sorun.push(`çıkış kodu ${code}`);
  if (n.fail) sorun.push(`${n.fail} başarısız`);
  if (n.cancelled) sorun.push(`${n.cancelled} iptal`);
  if (n.skipped) sorun.push(`${n.skipped} atlandı`);
  if (n.todo) sorun.push(`${n.todo} ertelendi`);
  if (bos.length) sorun.push(`içinde test olmayan dosya: ${bos.map((f) => path.basename(f)).join(", ")}`);
  if (!n.tests || n.pass !== n.tests) sorun.push(`${n.pass}/${n.tests} geçti`);
  son(sorun.length ? `birim testleri başarısız — ${[...new Set(sorun)].join("; ")}` : `${n.pass}/${n.tests} birim testi geçti (${files.length} dosya)`, sorun.length ? 1 : 0);
});
