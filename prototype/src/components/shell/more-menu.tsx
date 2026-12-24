"use client";

import Link from "next/link";
import { ChevronRight, LogOut, Palette } from "lucide-react";
import { NAV, type Ctx, type NavItem } from "./nav-config";
import { useBadgeCounts } from "./app-shell";
import { Avatar } from "@/components/ui/avatar";
import { Badge, CountBadge } from "@/components/ui/badge";
import { ThemeChoice } from "@/components/account/theme-choice";
import { EKIP } from "@/lib/ekip";
import { maskEmail } from "@/lib/format";

const DESCRIPTIONS: Record<string, string> = {
  "/ogrenci/koclarim": "Etkin koçun, bekleyen davetler, geçmiş ilişkiler",
  "/ogrenci/koc-notlari": "Koçunun seninle paylaştığı haftalık notlar",
  "/ogrenci/akademik-profil": "Sınıf, alan, hedefler ve haftalık çalışma hedefi",
  "/ogrenci/gizlilik": "Koçunla neleri paylaştığın, verilerin, hesap silme",
  "/ogrenci/veliler": "Veli bağın ve velinin neleri görebildiği",
  "/ogrenci/hesap": "Görünüm, bildirimler, oturumlar",
  "/ogrenci/asistan": "Yapay zekâ asistanı tasarım önizlemesi — üretimde kapalı",
  "/koc/davetler": "Öğrenci davetleri ve bağlantı kodları",
  "/koc/asistan": "Koç asistanı tasarım önizlemesi — üretimde kapalı",
  "/koc/hesap": "Profil, bildirimler, iki aşamalı doğrulama",
  "/kurum/koclar": "Koç yükü, öğrenci sınırı ve koç ataması",
  "/kurum/raporlar": "Toplu ve isimsiz istatistikler",
  "/kurum/uyeler": "Ekip üyeleri, roller ve yetkiler",
  "/kurum/iliskiler": "Koç–öğrenci eşleşmeleri ve devirler",
  "/kurum/sablonlar": "Kurumun ortak plan şablonları",
  "/kurum/faturalama": "Plan, koltuk kullanımı ve faturalar",
  "/kurum/denetim": "Kurum içindeki önemli işlemlerin kaydı",
  "/kurum/saklama": "Saklama süreleri ve süresi dolan koç notları",
  "/kurum/ayarlar": "Kurum adı, varsayılan kapsamlar, görünürlük",
  "/kurum/hesap": "Kendi profiliniz, oturumlar, verileriniz",
};

function moreItems(ctx: Ctx): NavItem[] {
  const cfg = NAV[ctx];
  if (ctx === "org") return [...cfg.primary, ...(cfg.secondary ?? [])].filter((p) => !cfg.mobile.some((m) => m.href === p.href));
  return cfg.secondary ?? [];
}

/** Mobil "Daha fazla" sekmesi: ikincil sayfalar, görünüm ve oturum. Masaüstünde kenar çubuğu aynı işi görür. */
export function MoreMenu({ ctx }: { ctx: Ctx }) {
  const cfg = NAV[ctx];
  const badges = useBadgeCounts();
  const items = moreItems(ctx);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-fg">Daha fazla</h1>

      <div className="flex items-center gap-3 rounded-card border border-line-subtle bg-surface p-4 shadow-card">
        <Avatar name={cfg.persona.name} size="lg" tone={ctx} />
        <div className="min-w-0">
          <p className="truncate text-body font-semibold text-fg">{cfg.persona.name}</p>
          <p className="truncate text-meta text-fg-muted">{cfg.persona.sub}</p>
          <p className="truncate text-meta text-fg-muted">{maskEmail(cfg.persona.email)}</p>
        </div>
      </div>

      <nav aria-label={cfg.secondaryTitle ?? "Diğer sayfalar"}>
        <ul className="divide-y divide-line-subtle overflow-hidden rounded-card border border-line-subtle bg-surface shadow-card">
          {items.map((item) => {
            const Icon = item.icon;
            const count = item.badge ? badges[item.badge] : 0;
            return (
              <li key={item.href}>
                <Link href={item.href} className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-hover">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-subtle text-fg-secondary" aria-hidden>
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-body font-medium text-fg">
                      {item.label}
                      {item.tag ? (
                        <Badge tone="outline" size="sm">
                          {item.tag}
                        </Badge>
                      ) : null}
                    </span>
                    {DESCRIPTIONS[item.href] ? <span className="mt-0.5 block text-meta leading-snug text-fg-muted">{DESCRIPTIONS[item.href]}</span> : null}
                  </span>
                  {item.badge ? <CountBadge count={count} label={`${count} bekleyen`} /> : null}
                  <ChevronRight className="size-4 shrink-0 text-fg-muted" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <section aria-labelledby="gorunum-baslik" className="space-y-3">
        <h2 id="gorunum-baslik" className="flex items-center gap-2 text-body font-semibold text-fg">
          <Palette className="size-4 text-fg-muted" aria-hidden /> Görünüm
        </h2>
        <ThemeChoice />
      </section>

      <div className="space-y-3 border-t border-line-subtle pt-5">
        <Link href="/giris" className="flex min-h-11 items-center gap-2 rounded-md text-body font-medium text-danger hover:underline">
          <LogOut className="size-4" aria-hidden /> Çıkış yap
        </Link>
        <p className="text-meta leading-relaxed text-fg-muted">
          Prototip: oturum açma ve çıkış gerçek değildir; giriş ekranına döner. Rol değiştirmek için üst çubuktaki bağlam seçiciyi kullan. {EKIP ? <Link href="/tasarim" className="text-link underline underline-offset-2 hover:decoration-2">Tasarım sistemi</Link> : null}
        </p>
      </div>
    </div>
  );
}
