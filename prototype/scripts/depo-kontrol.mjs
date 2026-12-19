#!/usr/bin/env node
// Herkese açık depo denetimi: izin listesi, bilinçli dışlama listesi ve eski uygulamanın korunan dosyaları.
//
// Neden: Kökteki ve prototype/ içindeki .gitignore dosyaları "varsayılan olarak dışarıda, yalnızca izin listesi
// içeride" kuralıyla çalışır. Bu düzende yeni bir dosya ya da klasör sessizce dışarıda kalabilir; izin listesine
// eklenen bir satır da üst klasörü dışlandığı için hiç işlemeyebilir. Bu betik ikisini de açık hata olarak bildirir.
//
// Kullanım (deponun herhangi bir yerinden):
//   node prototype/scripts/depo-kontrol.mjs                       çalışma kopyası denetimi
//   node prototype/scripts/depo-kontrol.mjs --asama commit        pre-commit kancası: stage edilenler de denetlenir
//   node prototype/scripts/depo-kontrol.mjs --asama push <uzak>   pre-push kancası: gönderilecek commit'ler (stdin)
//   Seçenekler: --kok <klasör>   --liste <dosya>   --ayrinti (dışlanan yolları tek tek yazar)
//
// HATA (çıkış kodu 1):
//   1. Dışarıda kalan bir yol ne yerleşik dışlamalarda ne de bilinçli dışlama listesinde.
//   2. İzin listesindeki bir giriş var olan bir yolu içeri alamıyor (üst klasörü dışarıda ya da sonraki bir kural eziyor).
//   3. Bilinçli dışlama listesindeki bir yol içeri alınıyor.
//   4. Korunan eski dosya (aşağıda KORUNAN) onaysız stage edilmiş ya da gönderilecek bir commit'te.
//   5. .gitignore kurallarına göre dışarıda kalması gereken bir dosya stage edilmiş ya da gönderilecek bir commit'te
//      (git add -f ile zorla eklenmiş).
// UYARI (çıkış kodunu değiştirmez): diskte karşılığı olmayan izin girişi; dışarıda karşılığı kalmamış bilinçli dışlama;
//   korunan dosyada skip-worktree bayrağı yok; yerel dışlama kaynaklarında (.git/info/exclude, core.excludesFile) etkin
//   desen; bilinçli dışlama listesi yok.
//
// Yerleşik dışlamalar: bağımlılıklar, derleme ve test çıktıları, günlükler, gizli yapılandırma, işletim sistemi
// dosyaları (aşağıda YERLESIK). Bunlar her zaman dışarıdadır ve yalnızca sayılır.
//
// Bilinçli dışlama listesi yereldir: varsayılan yeri .git/info/depo-disarida (git klasöründe olduğu için hiçbir
// commit'e giremez). İç belgelerin adları herkese açık depoda görünmesin diye depoya konmaz. Biçim: depo köküne göre
// her satıra bir yol; klasörler "/" ile biter; "*" bir klasör düzeyinde joker; "#" ile başlayan satırlar açıklamadır.
//
// Korunan dosyalardan birini bilerek göndermek yalnızca kullanıcının yazılı onayıyla yapılır:
//   ESKI_DOSYA_ONAYI="public/index.html" git commit ...   (birden çok yol virgülle ayrılır)
// Kancayı atlamak için --no-verify kullanılmaz.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const KORUNAN = ["public/index.html", "firestore.rules", "CLAUDE.md"];

// [desen, tür]: ad eşleşmesi, her klasör düzeyinde; "/" ile biten desen yalnızca klasöre uyar.
const YERLESIK = [
  ["node_modules/", "bağımlılık"],
  [".next/", "derleme çıktısı"],
  [".next-normal/", "derleme çıktısı"],
  ["out/", "derleme çıktısı"],
  ["next-env.d.ts", "derleme çıktısı"],
  ["*.tsbuildinfo", "derleme çıktısı"],
  ["onizleme-cikti/", "derleme çıktısı"],
  ["ONIZLEME_YAYIN_PAKETI*.zip", "derleme çıktısı"],
  [".ekran-gecici-*/", "derleme çıktısı"],
  [".netlify/", "derleme çıktısı"],
  [".firebase/", "derleme çıktısı"],
  [".vercel/", "derleme çıktısı"],
  ["test-results/", "test çıktısı"],
  ["test-sonuclari/", "test çıktısı"],
  ["playwright-report/", "test çıktısı"],
  ["blob-report/", "test çıktısı"],
  ["screenshots/", "test çıktısı"],
  ["*.log", "günlük"],
  [".env", "gizli yapılandırma"],
  [".env.*", "gizli yapılandırma"],
  ["*.pem", "gizli yapılandırma"],
  ["*.key", "gizli yapılandırma"],
  ["*.p12", "gizli yapılandırma"],
  ["*.pfx", "gizli yapılandırma"],
  ["*.jks", "gizli yapılandırma"],
  ["*.keystore", "gizli yapılandırma"],
  ["id_rsa*", "gizli yapılandırma"],
  ["id_ed25519*", "gizli yapılandırma"],
  ["*credentials*.json", "gizli yapılandırma"],
  ["*service-account*.json", "gizli yapılandırma"],
  ["*firebase-adminsdk*.json", "gizli yapılandırma"],
  [".npmrc", "gizli yapılandırma"],
  [".DS_Store", "işletim sistemi"],
];

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : def;
};
const ASAMA = opt("--asama", "denetim");
if (!["denetim", "commit", "push"].includes(ASAMA)) {
  console.error(`Bilinmeyen aşama: ${ASAMA} (denetim, commit ya da push olmalı)`);
  process.exit(2);
}
const UZAK = ASAMA === "push" ? (args[args.indexOf("--asama") + 2] || "").replace(/^--.*/, "") : "";
const AYRINTI = args.includes("--ayrinti");
const KOK = path.resolve(opt("--kok", "") || execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim());

// --no-optional-locks: kanca içinde çalışırken index dosyasını yazmaya kalkmaz.
const git = (a, input) =>
  execFileSync("git", ["--no-optional-locks", "-c", "core.quotePath=false", ...a], {
    cwd: KOK,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    input: input ?? "",
    stdio: ["pipe", "pipe", "pipe"],
  });
const nul = (s) => s.split("\0").filter(Boolean);
const kacir = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// .gitignore biçimindeki joker deseni düzenli ifadeye çevirir (*, ?, [..], **).
const jokerRe = (g) => {
  let r = "";
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === "*" && g[i + 1] === "*") {
      if (g[i + 2] === "/") {
        r += "(?:.*/)?";
        i += 2;
      } else {
        r += ".*";
        i += 1;
      }
    } else if (c === "*") r += "[^/]*";
    else if (c === "?") r += "[^/]";
    else if (c === "[" && g.indexOf("]", i + 1) > i) {
      const j = g.indexOf("]", i + 1);
      r += g.slice(i, j + 1).replace(/^\[!/, "[^");
      i = j;
    } else r += kacir(c);
  }
  return r;
};

const LISTE = path.resolve(KOK, opt("--liste", "") || git(["rev-parse", "--git-path", "info/depo-disarida"]).trim());
const ONAY = new Set((process.env.ESKI_DOSYA_ONAYI || "").split(",").map((s) => s.trim()).filter(Boolean));

const hatalar = [];
const uyarilar = [];
const bilgi = [];

// ---- Çalışma kopyasının durumu -------------------------------------------------------------
const izlenen = nul(git(["ls-files", "-z"]));
const izlenmeyenIceride = [];
const disarida = [];
{
  const f = nul(git(["status", "--porcelain=v1", "-z", "--ignored=matching", "--untracked-files=all"]));
  for (let i = 0; i < f.length; i++) {
    const kod = f[i].slice(0, 2);
    const yol = f[i].slice(3);
    if (kod === "!!") disarida.push(yol);
    else if (kod === "??") izlenmeyenIceride.push(yol);
    else if (/[RC]/.test(kod)) i++; // yeniden adlandırmada eski yol ayrı alandadır
  }
}
const iceride = [...izlenen, ...izlenmeyenIceride];

// ---- 1. Dışarıda kalan her yol sınıflandırılmış mı? ----------------------------------------
const yerlesikTur = (p) => {
  const klasor = p.endsWith("/");
  const ad = p.replace(/\/$/, "").split("/").pop();
  for (const [desen, tur] of YERLESIK) {
    if (desen.endsWith("/") && !klasor) continue;
    if (new RegExp(`^${jokerRe(desen.replace(/\/$/, ""))}$`).test(ad)) return tur;
  }
  return null;
};
const liste = fs.existsSync(LISTE)
  ? fs
      .readFileSync(LISTE, "utf8")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith("#"))
      .map((ham) => {
        const g = ham.replace(/^\//, "");
        const klasor = g.endsWith("/");
        return { ham, re: new RegExp(`^${jokerRe(g.replace(/\/$/, ""))}${klasor ? "/" : "(?:$|/)"}`), kullanildi: false };
      })
  : null;
if (!liste) uyarilar.push(`Bilinçli dışlama listesi bulunamadı: ${path.relative(KOK, LISTE) || LISTE}. Dışarıda kalan her yol hata sayılır.`);

const yerlesik = [];
const bilincli = [];
const siniflanmamis = [];
for (const p of disarida) {
  const tur = yerlesikTur(p);
  if (tur) {
    yerlesik.push(`${p} (${tur})`);
    continue;
  }
  const l = liste && liste.find((x) => x.re.test(p));
  if (l) {
    l.kullanildi = true;
    bilincli.push(p);
    continue;
  }
  siniflanmamis.push(p);
}
if (siniflanmamis.length) {
  // Hangi kural dışarıda bırakıyor? (--no-index: kurala göre değerlendir)
  const kural = new Map();
  try {
    const o = nul(git(["check-ignore", "-v", "-z", "--no-index", "--stdin"], siniflanmamis.map((p) => p.replace(/\/$/, "")).join("\0") + "\0"));
    for (let i = 0; i + 3 < o.length; i += 4) kural.set(o[i + 3], { kaynak: o[i], satir: o[i + 1], desen: o[i + 2] });
  } catch {
    /* kural bilgisi olmadan da hata yazılır */
  }
  const listeYolu = path.relative(KOK, LISTE) || LISTE;
  for (const p of siniflanmamis) {
    const k = kural.get(p.replace(/\/$/, ""));
    let oneri = "";
    if (k) {
      const taban = path.posix.dirname(k.kaynak) === "." ? "" : `${path.posix.dirname(k.kaynak)}/`;
      const goreli = p.startsWith(taban) ? p.slice(taban.length) : p;
      // "/*" ya da "/klasör/*": varsayılan olarak dışarıda kuralı; öneri yalnızca doğrudan alt yol için tek satırdır.
      const ret = /^\/((?:[^*?[]+\/)?)\*$/.exec(k.desen);
      if (ret && goreli.startsWith(ret[1]) && goreli.slice(ret[1].length).replace(/\/$/, "").split("/").length === 1)
        oneri = `Depoya girmeli ise ${k.kaynak} izin listesine "!/${goreli}" ekleyin`;
      else if (ret) oneri = "Depoya girmeli ise üst klasörü de izin listesine eklemek gerekir (.claude bölümündeki gibi ara kurallarla)";
      else oneri = `Depoya girmeli ise ${k.kaynak}:${k.satir} "${k.desen}" kuralı daraltılmalı`;
    } else oneri = "Depoya girmeli ise ilgili .gitignore izin listesine ekleyin";
    hatalar.push(
      `Dışarıda kalan yeni yol: ${p}\n` +
        `izin listesinde de bilinçli dışlama listesinde de yok${k ? ` (kural: ${k.kaynak}:${k.satir} "${k.desen}")` : ""}.\n` +
        `${oneri}; dışarıda kalmalı ise ${listeYolu} dosyasına "${p}" satırını yazın.`,
    );
  }
}

// ---- 2. İzin listesindeki her giriş gerçekten içeri alıyor mu? -----------------------------
const gitignorelar = iceride.filter((p) => p === ".gitignore" || p.endsWith("/.gitignore"));
let izinSayisi = 0;
for (const gi of gitignorelar) {
  const taban = path.posix.dirname(gi) === "." ? "" : `${path.posix.dirname(gi)}/`;
  const satirlar = fs.readFileSync(path.join(KOK, gi), "utf8").split(/\r?\n/);
  satirlar.forEach((satir, n) => {
    const t = satir.replace(/\s+$/, "");
    if (!t.startsWith("!")) return;
    izinSayisi++;
    const desen = t.slice(1);
    const klasor = desen.endsWith("/");
    const govde = desen.replace(/\/$/, "");
    const cipali = govde.includes("/"); // baştaki ya da ortadaki "/" deseni .gitignore klasörüne bağlar
    const g = govde.replace(/^\//, "");
    const re = new RegExp(`^${kacir(taban)}${cipali ? "" : "(?:.*/)?"}${jokerRe(g)}${klasor ? "/" : "(?:$|/)"}`);
    if (iceride.some((p) => re.test(p))) return;
    const hedef = cipali && !/[*?[]/.test(g) ? `${taban}${g}` : null;
    const disaridaKarsilik = disarida.find((p) => re.test(p) || (hedef && p.endsWith("/") && `${hedef}/`.startsWith(p)));
    const diskte = hedef && fs.existsSync(path.join(KOK, hedef));
    if (disaridaKarsilik || diskte)
      hatalar.push(
        `Etkisiz izin girişi: ${gi}:${n + 1} "${t}"\n` +
          `yol var ama dışarıda kalıyor${disaridaKarsilik ? ` (dışarıda: ${disaridaKarsilik})` : ""}. ` +
          "Üst klasör dışlanmışsa git içine bakmaz: üst klasörü de izin listesine ekleyin ya da sonraki ezici kuralı kaldırın.",
      );
    else uyarilar.push(`İzin girişinin diskte karşılığı yok: ${gi}:${n + 1} "${t}" (yazım hatası ya da silinmiş dosya olabilir).`);
  });
}

// ---- 3. Bilinçli dışlama listesi ile çelişki ----------------------------------------------
if (liste)
  for (const l of liste) {
    const ic = iceride.find((p) => l.re.test(p));
    if (ic) hatalar.push(`Bilinçli dışlama listesindeki yol içeri alınıyor: ${ic}\n(liste satırı: "${l.ham}"). Ya izin listesinden çıkarın ya da bu listeden.`);
    else if (!l.kullanildi) uyarilar.push(`Bilinçli dışlama listesindeki "${l.ham}" için dışarıda kalan bir yol yok (silinmiş olabilir; listeden çıkarın).`);
  }

// ---- 4 ve 5. Stage edilenler ve gönderilecek commit'ler ------------------------------------
const kuralaGoreDisarida = (yollar) => {
  if (!yollar.length) return new Set();
  try {
    return new Set(nul(git(["check-ignore", "--no-index", "-z", "--stdin"], yollar.join("\0") + "\0")));
  } catch (e) {
    if (e.status === 1) return new Set(); // hiçbiri dışarıda değil
    throw e;
  }
};
const adOzeti = (girdi) => {
  // --name-status -z çıktısı: durum, yol (yeniden adlandırmada durum, eski, yeni)
  const f = nul(girdi);
  const out = [];
  for (let i = 0; i < f.length; ) {
    const st = f[i++];
    if (/^[RC]/.test(st)) out.push({ st, eski: f[i++], yol: f[i++] });
    else out.push({ st, yol: f[i++] });
  }
  return out;
};
const denetle = (degisiklikler, nerede) => {
  for (const d of degisiklikler)
    for (const y of [d.yol, d.eski].filter(Boolean))
      if (KORUNAN.includes(y) && !ONAY.has(y))
        hatalar.push(
          `Korunan eski dosya ${nerede}: ${y}\n` +
            "Bu dosya yalnızca kullanıcının yazılı onayıyla gönderilir (ESKI_DOSYA_ONAYI, bkz. betiğin başı). " +
            "Onay yoksa stage'den çıkarın: git restore --staged " + y,
        );
  const yeni = degisiklikler.filter((d) => /^[ACR]/.test(d.st)).map((d) => d.yol);
  for (const y of kuralaGoreDisarida(yeni))
    hatalar.push(`Dışarıda kalması gereken dosya ${nerede}: ${y}\n.gitignore kuralları bu dosyayı dışarıda tutuyor; büyük olasılıkla git add -f ile eklendi.`);
};
const stage = adOzeti(git(["diff", "--cached", "--name-status", "-z", "-M"]));
denetle(stage, "stage edilmiş");

if (ASAMA === "push") {
  const girdi = process.stdin.isTTY ? "" : fs.readFileSync(0, "utf8");
  const sifir = /^0+$/;
  const disla = UZAK ? `--remotes=${UZAK}` : "--remotes";
  const commitler = new Set();
  for (const satir of girdi.split("\n").filter(Boolean)) {
    const [, yerelSha, , uzakSha] = satir.trim().split(/\s+/);
    if (!yerelSha || sifir.test(yerelSha)) continue; // dal silme
    let revler;
    if (!uzakSha || sifir.test(uzakSha)) revler = git(["rev-list", yerelSha, "--not", disla]);
    else {
      try {
        revler = git(["rev-list", `${uzakSha}..${yerelSha}`]);
      } catch {
        revler = git(["rev-list", yerelSha, "--not", disla]);
      }
    }
    for (const c of revler.split("\n").filter(Boolean)) commitler.add(c);
  }
  for (const c of commitler)
    denetle(adOzeti(git(["diff-tree", "-r", "--root", "-m", "--no-commit-id", "--name-status", "-z", "-M", c])), `gönderilecek commit'te (${c.slice(0, 7)})`);
  bilgi.push(`Gönderilecek commit: ${commitler.size}`);
}

// ---- Korunan dosyaların yerel durumu ve yerel dışlama kaynakları ---------------------------
{
  const bayrak = new Map(nul(git(["ls-files", "-v", "-z", "--", ...KORUNAN])).map((s) => [s.slice(2), s[0]]));
  const durumlar = [];
  for (const y of KORUNAN) {
    if (!bayrak.has(y)) {
      uyarilar.push(`Korunan dosya git tarafından izlenmiyor: ${y}`);
      continue;
    }
    const sw = bayrak.get(y).toUpperCase() === "S"; // hd-ok: git ls-files -v durum harfi (ASCII); küçük harf "assume-unchanged" da demek
    if (!sw) uyarilar.push(`Korunan dosyada skip-worktree bayrağı yok: ${y} (git add -A onu alabilir). Kurmak için: git update-index --skip-worktree ${y}`);
    let degisti = "?";
    if (fs.existsSync(path.join(KOK, y))) {
      const indeks = git(["ls-files", "-s", "-z", "--", y]).split(/\s+/)[1];
      degisti = git(["hash-object", "--", y]).trim() === indeks ? "değişmemiş" : "yerelde değişmiş";
    }
    durumlar.push(`${y} (skip-worktree: ${sw ? "var" : "YOK"}, ${degisti})`);
  }
  bilgi.push(`Korunan eski dosyalar: ${durumlar.join("; ")}`);

  const kaynaklar = [path.resolve(KOK, git(["rev-parse", "--git-path", "info/exclude"]).trim())];
  let genel = "";
  try {
    genel = git(["config", "--get", "core.excludesFile"]).trim();
  } catch {
    /* tanımlı değil */
  }
  kaynaklar.push(genel ? genel.replace(/^~(?=\/)/, os.homedir()) : path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "git", "ignore"));
  for (const k of kaynaklar) {
    if (!fs.existsSync(k)) continue;
    const etkin = fs.readFileSync(k, "utf8").split(/\r?\n/).filter((s) => s.trim() && !s.trim().startsWith("#"));
    if (etkin.length) uyarilar.push(`Yerel dışlama kaynağında ${etkin.length} etkin desen var: ${k}. Bu desenler depoda görünmez; bir dosyayı sessizce dışarıda bırakabilir.`);
  }
}

// ---- Çıktı ---------------------------------------------------------------------------------
console.log(`Depo denetimi (aşama: ${ASAMA})`);
if (hatalar.length) {
  console.log(`\nHATA (${hatalar.length})`);
  for (const h of hatalar) console.log(`  - ${h.replace(/\n/g, "\n    ")}`);
}
if (uyarilar.length) {
  console.log(`\nUYARI (${uyarilar.length})`);
  for (const u of uyarilar) console.log(`  - ${u}`);
}
console.log("\nBilgi");
console.log(`  - İçeri alınan izlenmeyen dosya: ${izlenmeyenIceride.length}; izlenen dosya: ${izlenen.length}`);
console.log(`  - İzin listesi girişi: ${izinSayisi} (${gitignorelar.join(", ")})`);
console.log(`  - Yerleşik dışlama: ${yerlesik.length} yol (derleme ve test çıktısı, bağımlılık, günlük, gizli yapılandırma)`);
console.log(`  - Bilinçli dışlama: ${bilincli.length} yol (liste: ${path.relative(KOK, LISTE) || LISTE})`);
console.log(`  - Stage edilmiş: ${stage.length}`);
for (const b of bilgi) console.log(`  - ${b}`);
if (AYRINTI) {
  for (const y of yerlesik) console.log(`    yerleşik: ${y}`);
  for (const y of bilincli) console.log(`    bilinçli: ${y}`);
}
console.log(hatalar.length ? `\nSonuç: BAŞARISIZ (${hatalar.length} hata)` : "\nSonuç: BAŞARILI");
process.exit(hatalar.length ? 1 : 0);
