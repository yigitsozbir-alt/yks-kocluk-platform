#!/usr/bin/env node
// scripts/depo-kontrol.mjs için öz test: geçici bir git deposunda kötü ve temiz durumları dener.
// Gerçek depoya dokunmaz; deponun iki .gitignore dosyasını kopyalar ve gerçek betiği --kok ile geçici depoda çalıştırır.
// Kullanım (depo kökünden):  node prototype/tests/depo-kontrol.test.mjs      Çıkış kodu: bir senaryo başarısızsa 1.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const DEPO = path.resolve(here, "..", "..");
const BETIK = path.join(DEPO, "prototype", "scripts", "depo-kontrol.mjs");
const T = fs.mkdtempSync(path.join(os.tmpdir(), "depo-kontrol-"));
const g = (...a) => execFileSync("git", a, { cwd: T, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
const yaz = (p, s = "örnek\n") => {
  fs.mkdirSync(path.dirname(path.join(T, p)), { recursive: true });
  fs.writeFileSync(path.join(T, p), s);
};
const sil = (p) => fs.rmSync(path.join(T, p), { recursive: true, force: true });
const oku = (p) => fs.readFileSync(path.join(T, p), "utf8");
const calistir = (ek = [], env = {}, input = "") =>
  spawnSync(process.execPath, [BETIK, "--kok", T, ...ek], { encoding: "utf8", env: { ...process.env, ESKI_DOSYA_ONAYI: "", ...env }, input });

const sonuclar = [];
const senaryo = (ad, fn) => {
  try {
    fn();
    sonuclar.push([ad, true, ""]);
  } catch (e) {
    sonuclar.push([ad, false, e.message]);
  }
};
const bekle = (r, kod, ...metinler) => {
  const cikti = r.stdout + r.stderr;
  if (r.status !== kod) throw new Error(`çıkış kodu ${r.status}, beklenen ${kod}\n${cikti}`);
  for (const m of metinler) if (!cikti.includes(m)) throw new Error(`çıktıda yok: "${m}"\n${cikti}`);
};

try {
  // 1) Eski uygulama: kurallar yokken commit'lenmiş izlenen dosyalar (gerçek depodaki gibi)
  for (const p of ["public/index.html", "firestore.rules", "CLAUDE.md", "netlify.toml", ".gitignore"]) yaz(p, `${p} ilk sürüm\n`);
  g("init", "-q", "-b", "ana");
  g("config", "user.email", "test@example.invalid");
  g("config", "user.name", "test");
  g("config", "commit.gpgsign", "false");
  g("add", "-A");
  g("commit", "-q", "--no-verify", "-m", "ilk");

  // 2) Gerçek kurallar
  yaz(".gitignore", fs.readFileSync(path.join(DEPO, ".gitignore"), "utf8"));
  yaz("prototype/.gitignore", fs.readFileSync(path.join(DEPO, "prototype", ".gitignore"), "utf8"));

  // 3) İzin listesindeki her giriş için bir dosya (alt girişi olan klasörlere yazılmaz; onların içi kısmen dışarıdadır)
  const izinler = [];
  for (const [gi, taban] of [[".gitignore", ""], ["prototype/.gitignore", "prototype/"]])
    for (const s of oku(gi).split("\n")) if (s.startsWith("!/")) izinler.push(taban + s.slice(2));
  for (const iz of izinler) {
    if (iz.endsWith(".gitignore")) continue;
    if (!iz.endsWith("/")) yaz(iz);
    else if (!izinler.some((d) => d !== iz && d.startsWith(iz)) && !fs.existsSync(path.join(T, iz.replace(/\/$/, ""), ".gitignore"))) yaz(`${iz}ornek.txt`);
  }

  // 4) Yerleşik dışlamalar: bağımlılık, derleme ve test çıktısı
  yaz("prototype/node_modules/paket/index.js");
  yaz("prototype/.next/BUILD_ID");
  yaz("prototype/next-env.d.ts");
  yaz("prototype/test-sonuclari/kosu/ozet.log");

  // 5) Bilinçli dışlamalar ve yerel liste
  yaz("prototype/RAPOR.md");
  yaz("prototype/ic-belgeler/not.md");
  yaz("prototype/eski-paket.zip");
  yaz("docs/plan.md");
  yaz(".git/info/depo-disarida", "# öz test listesi\nprototype/RAPOR.md\nprototype/ic-belgeler/\nprototype/eski-paket.zip\ndocs/\n");

  // 6) Korunan eski dosyalar yerelde değişmiş ve skip-worktree ile korunuyor
  yaz("public/index.html", "public/index.html ilk sürüm\nyerel değişiklik\n");
  g("update-index", "--skip-worktree", "public/index.html", "firestore.rules", "CLAUDE.md");

  senaryo("T1 temiz durum: hata yok", () => bekle(calistir(), 0, "Sonuç: BAŞARILI", "Bilinçli dışlama: 4 yol", "public/index.html (skip-worktree: var, yerelde değişmiş)"));

  senaryo("T2 izin listesinde olmayan yeni kök dosya açık hata verir", () => {
    yaz("prototype/YENI_NOT.md");
    bekle(calistir(), 1, "Dışarıda kalan yeni yol: prototype/YENI_NOT.md", 'izin listesine "!/YENI_NOT.md"', "Sonuç: BAŞARISIZ");
    sil("prototype/YENI_NOT.md");
  });

  senaryo("T3 yeni kök klasör ve .claude altında yeni klasör açık hata verir", () => {
    yaz("prototype/e2e/a.spec.ts");
    yaz(".claude/commands/k.md");
    bekle(calistir(), 1, "Dışarıda kalan yeni yol: prototype/e2e/", "Dışarıda kalan yeni yol: .claude/commands/", '"!/.claude/commands/"');
    sil("prototype/e2e");
    sil(".claude/commands");
  });

  senaryo("T4 izinli klasörde tür kuralına takılan dosya açık hata verir", () => {
    yaz("prototype/public/indir/ornek.zip");
    bekle(calistir(), 1, "Dışarıda kalan yeni yol: prototype/public/indir/ornek.zip", '"*.zip" kuralı daraltılmalı');
    sil("prototype/public/indir");
  });

  senaryo("T5 üst klasörü dışarıda olan izin girişi etkisiz diye hata verir", () => {
    const once = oku(".gitignore");
    yaz(".gitignore", `${once}\n!/docs/plan.md\n`);
    bekle(calistir(), 1, 'Etkisiz izin girişi: .gitignore:', '"!/docs/plan.md"', "dışarıda: docs/");
    yaz(".gitignore", once);
  });

  senaryo("T6 yazım hatalı izin girişi uyarı, gerçek dosya ise hata verir", () => {
    const once = oku("prototype/.gitignore");
    yaz("prototype/.gitignore", once.replace("!/tsconfig.json", "!/tsconfig.josn"));
    bekle(calistir(), 1, 'İzin girişinin diskte karşılığı yok: prototype/.gitignore:', "Dışarıda kalan yeni yol: prototype/tsconfig.json");
    yaz("prototype/.gitignore", once);
  });

  senaryo("T7 bilinçli dışlama listesindeki yol içeri alınırsa hata verir", () => {
    const once = oku("prototype/.gitignore");
    yaz("prototype/.gitignore", `${once}\n!/RAPOR.md\n`);
    bekle(calistir(), 1, "Bilinçli dışlama listesindeki yol içeri alınıyor: prototype/RAPOR.md");
    yaz("prototype/.gitignore", once);
  });

  senaryo("T8 liste yoksa bilinçli dışlamalar da hata sayılır", () => {
    bekle(calistir(["--liste", path.join(T, ".git", "info", "yok")]), 1, "Bilinçli dışlama listesi bulunamadı", "Dışarıda kalan yeni yol: docs/", "Dışarıda kalan yeni yol: prototype/RAPOR.md");
  });

  senaryo("T9 skip-worktree: git add -A ve add -u korunan dosyayı almaz, açık yol reddedilir", () => {
    const kuru = g("add", "-A", "--dry-run") + g("add", "-u", "--dry-run");
    if (kuru.includes("public/index.html")) throw new Error(`git add -A korunan dosyayı aldı:\n${kuru}`);
    if (!kuru.includes("prototype/README.md")) throw new Error(`git add -A beklenen dosyayı almadı:\n${kuru}`);
    const r = spawnSync("git", ["add", "public/index.html"], { cwd: T, encoding: "utf8" });
    if (r.status === 0) throw new Error("git add public/index.html başarılı oldu; reddedilmeliydi");
    if (g("diff", "--cached", "--name-only").includes("public/index.html")) throw new Error("korunan dosya stage edildi");
  });

  senaryo("T10 commit aşaması: korunan dosya onaysız stage edilirse hata, onayla geçer", () => {
    g("update-index", "--no-skip-worktree", "public/index.html");
    g("add", "-u", "--", "public/index.html"); // izlenen dosya, üst klasörü yoksayılıyor: -u gerekir
    bekle(calistir(["--asama", "commit"]), 1, "Korunan eski dosya stage edilmiş: public/index.html");
    bekle(calistir(["--asama", "commit"], { ESKI_DOSYA_ONAYI: "public/index.html" }), 0, "Sonuç: BAŞARILI");
    g("restore", "--staged", "public/index.html");
    g("update-index", "--skip-worktree", "public/index.html");
  });

  senaryo("T11 commit aşaması: zorla eklenmiş dışlanmış dosya hata verir", () => {
    g("add", "-f", "prototype/eski-paket.zip");
    bekle(calistir(["--asama", "commit"]), 1, "Dışarıda kalması gereken dosya stage edilmiş: prototype/eski-paket.zip");
    g("restore", "--staged", "prototype/eski-paket.zip");
    bekle(calistir(["--asama", "commit"]), 0, "Sonuç: BAŞARILI");
  });

  senaryo("T12 push aşaması: korunan dosyayı değiştiren commit onaysız gönderilemez", () => {
    const onceki = g("rev-parse", "HEAD").trim();
    g("update-index", "--no-skip-worktree", "public/index.html");
    g("add", "-u", "--", "public/index.html"); // izlenen dosya, üst klasörü yoksayılıyor: -u gerekir
    g("commit", "-q", "--no-verify", "-m", "eski dosya bilerek");
    g("update-index", "--skip-worktree", "public/index.html");
    const yeni = g("rev-parse", "HEAD").trim();
    const girdi = `refs/heads/ana ${yeni} refs/heads/ana ${onceki}\n`;
    bekle(calistir(["--asama", "push", "origin"], {}, girdi), 1, "Korunan eski dosya gönderilecek commit'te", "public/index.html", "Gönderilecek commit: 1");
    bekle(calistir(["--asama", "push", "origin"], { ESKI_DOSYA_ONAYI: "public/index.html" }, girdi), 0, "Sonuç: BAŞARILI");
  });

  senaryo("T13 push aşaması: zorla eklenmiş dosyayı taşıyan commit hata verir", () => {
    const onceki = g("rev-parse", "HEAD").trim();
    g("add", "-f", "docs/plan.md");
    g("commit", "-q", "--no-verify", "-m", "zorla");
    const yeni = g("rev-parse", "HEAD").trim();
    bekle(calistir(["--asama", "push", "origin"], {}, `refs/heads/ana ${yeni} refs/heads/ana ${onceki}\n`), 1, "Dışarıda kalması gereken dosya gönderilecek commit'te", "docs/plan.md");
  });
} catch (e) {
  sonuclar.push(["kurulum", false, e.message]);
} finally {
  fs.rmSync(T, { recursive: true, force: true });
}

let basarisiz = 0;
for (const [ad, ok, ayrinti] of sonuclar) {
  console.log(`${ok ? "GEÇTİ " : "KALDI "} ${ad}`);
  if (!ok) {
    basarisiz++;
    console.log(`       ${ayrinti.replace(/\n/g, "\n       ")}`);
  }
}
console.log(`\n${sonuclar.length - basarisiz}/${sonuclar.length} senaryo geçti.`);
process.exit(basarisiz ? 1 : 0);
