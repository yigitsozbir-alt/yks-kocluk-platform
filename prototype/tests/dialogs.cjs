// Açılır pencere ve panellerin axe (WCAG 2.2 AA) taraması: sayfanın açılış durumu crawl.cjs'te taranır,
// burada pencere açıkken (ve form hata durumundayken) taranır. 390 ve 1440 px, açık ve koyu tema.
// Kullanım: BASE_URL=http://localhost:3100 node tests/dialogs.cjs
const { engine } = require("./_engine.cjs"); // BROWSER=webkit|firefox ile başka motor (varsayılan chromium)
const path = require("path");
const AXE = path.join(__dirname, "..", "node_modules", "axe-core", "axe.min.js");
const B = process.env.BASE_URL || "http://localhost:3000";

const STATES = [
  {
    name: "Görev ayrıntısı", url: "/ogrenci/plan",
    open: (p) => p.locator("main li button:visible").filter({ hasText: /soru|dk/ }).first().click(),
  },
  {
    name: "Görev ekleme (hata durumu)", url: "/ogrenci/plan",
    open: async (p) => {
      await p.getByRole("button", { name: "Görev ekle" }).first().click();
      const d = p.getByRole("dialog");
      await d.getByRole("textbox", { name: "Süre (dk)", exact: true }).fill("");
      await d.getByRole("button", { name: "Ekle", exact: true }).click();
    },
  },
  {
    name: "Hedefini düzenle", url: "/ogrenci",
    open: (p) => p.getByRole("button", { name: /Hedefini düzenle|Düzenle/ }).first().click(),
  },
  {
    name: "Toplu mesaj (hata durumu)", url: "/koc", minWidth: 768,
    open: async (p) => {
      await p.getByRole("radio", { name: "Tablo" }).click();
      await p.getByRole("checkbox", { name: "Bu sayfadaki tüm öğrencileri seç" }).click();
      await p.getByRole("button", { name: "Toplu mesaj" }).click();
      await p.getByRole("dialog").getByRole("button", { name: /öğrenciye gönder/ }).click();
    },
  },
  {
    name: "Öğrenci daveti (hata durumu)", url: "/kurum/davetler",
    open: async (p) => {
      await p.getByRole("button", { name: "Öğrenci davet et" }).click();
      await p.getByRole("dialog").getByRole("button", { name: "Davet gönder" }).click();
    },
  },
  {
    name: "Koç sınırı (hata durumu)", url: "/kurum/koclar",
    open: async (p) => {
      await p.getByRole("button", { name: /Sınır.*Tolga Arı/ }).first().click();
      await p.getByRole("dialog").getByRole("button", { name: "Kaydet" }).click();
    },
  },
  {
    name: "Öğrenciye koç ata", url: "/kurum/koclar",
    open: (p) => p.getByRole("button", { name: /Koç ata.*Alp Demirtaş/ }).click(),
  },
  {
    name: "Koça öğrenci ata", url: "/kurum/koclar",
    open: (p) => p.getByRole("button", { name: /Öğrenci ata.*Hande Yalçın/ }).first().click(),
  },
  // Denetim düzeltmeleri (5.3, 5.6): aydınlatma metni, veri indirme, hesap silme, koç notu silme pencereleri.
  {
    name: "Aydınlatma metni (giriş ekranı)", url: "/giris",
    open: (p) => p.locator("[data-notice-open]").first().click(),
  },
  {
    name: "Veri indirme (koç)", url: "/koc/hesap",
    open: (p) => p.locator("[data-rights-export]").click(),
  },
  ...[
    ["öğrenci", "/ogrenci/gizlilik"],
    ["koç", "/koc/hesap"],
    ["veli", "/veli/hesap"],
  ].map(([who, url]) => ({
    name: `Hesap silme (${who}, hata durumu)`, url,
    open: async (p) => {
      await p.locator("[data-rights-delete]").click();
      await p.getByRole("dialog").locator("[data-rights-confirm]").click();
      await p.getByRole("dialog").locator("[aria-invalid='true']").first().waitFor();
    },
  })),
  {
    name: "Hesap silme engeli (kurumun tek sahibi)", url: "/kurum/hesap",
    open: (p) => p.locator("[data-rights-delete]").click(),
  },
  {
    name: "Koç notu silme (süresi dolmamış, uyarılı)", url: "/kurum/saklama",
    open: (p) => p.locator('[data-retention-delete="ret-4"]:visible').click(),
  },
  {
    name: "Koç notu toplu silme", url: "/kurum/saklama",
    open: (p) => p.locator("[data-retention-bulk]").click(),
  },
  // Kullanım koşulları, koç notu düzeltme ve devir zorunlu kurum pencereleri.
  {
    name: "Kullanım koşulları (koç kaydı)", url: "/kayit/koc",
    open: (p) => p.getByRole("button", { name: "Kullanım koşullarını" }).click(),
  },
  {
    name: "Koç notunu düzelt", url: "/koc/ogrenciler/elif",
    open: async (p) => {
      await p.getByRole("tab", { name: "Notlar" }).click();
      await p.locator("[data-note]").getByRole("button", { name: /^Düzelt/ }).first().click();
    },
  },
  ...[
    ["Rol değiştirme", "Rolü değiştir"],
    ["Kurumdan çıkarma", "Kurumdan çıkar"],
  ].map(([what, item]) => ({
    name: `${what} (öğrencileri devralacak koç seçilmeden)`, url: "/kurum/uyeler",
    open: async (p) => {
      await p.locator('button[aria-label="Pınar Ekinci için işlemler"]:visible').click();
      await p.getByRole("menuitem", { name: item }).click();
      if (item !== "Rolü değiştir") return;
      await p.getByRole("dialog").getByRole("combobox", { name: "Yeni rol" }).click();
      await p.getByRole("option", { name: "Personel" }).click();
    },
  })),
];

(async () => {
  const browser = await engine.launch();
  let total = 0, bad = 0, ran = 0;
  for (const theme of ["light", "dark"]) {
    for (const width of [390, 1440]) {
      const ctx = await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 900 }, colorScheme: theme });
      await ctx.addInitScript((t) => localStorage.setItem("yks2-tema", t), theme);
      for (const s of STATES) {
        if (s.minWidth && width < s.minWidth) continue;
        const p = await ctx.newPage();
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        try {
          await p.goto(B + s.url, { waitUntil: "networkidle" });
          await s.open(p);
          await p.getByRole("dialog").first().waitFor();
          await p.waitForTimeout(400);
          await p.addScriptTag({ path: AXE });
          const v = await p.evaluate(async () => {
            const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] });
            return r.violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0].target.join(" ")}`);
          });
          // Pencerenin erişilebilir adı (ekran okuyucunun okuyacağı başlık) boş olmamalı
          const named = await p.getByRole("dialog").first().evaluate((d) => !!(d.getAttribute("aria-labelledby") && document.getElementById(d.getAttribute("aria-labelledby"))?.textContent?.trim()) || !!d.getAttribute("aria-label"));
          ran++;
          total += v.length;
          if (v.length || !named || errors.length) {
            bad++;
            console.log("✗", theme, width, s.name, v.join(" | "), named ? "" : "adsız pencere", errors.slice(0, 2).join(" | "));
          }
        } catch (e) {
          bad++;
          console.log("✗", theme, width, s.name, "açılamadı:", String(e).split("\n")[0].slice(0, 160));
        }
        await p.close();
      }
      await ctx.close();
    }
  }
  await browser.close();
  console.log(`\npencere durumu: ${ran}; axe ihlali: ${total}; sorunlu: ${bad}`);
  process.exit(bad ? 1 : 0);
})();
