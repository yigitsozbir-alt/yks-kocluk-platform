"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Menu as MenuIcon, X } from "lucide-react";
import { Logo } from "@/components/shell/logo";
import { ThemeToggle } from "@/components/shell/app-shell";
import { PublicPreviewStrip, SITE_WRAP } from "@/components/shell/preview-strip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { EKIP } from "@/lib/ekip";
import { NOTICE_PATH } from "@/lib/notice";
import { TERMS_PATH } from "@/lib/terms";

/** Üst menü ana sayfanın bölümlerine gider. "Paketler" ve girişteki "Paketleri incele"
 *  düğmesi aynı yere (#paketler) gider. Bütün paket ayrıntıları /fiyatlandirma sayfasındadır (altbilgiden ve
 *  karşılaştırma bölümünden bağlanır). */
const NAV = [
  { href: "/#urun", label: "Nasıl çalışır" },
  { href: "/#paketler", label: "Paketler" },
  { href: "/#karsilastirma", label: "Karşılaştırma" },
  { href: "/#guven", label: "Güven" },
  { href: "/#sss", label: "SSS" },
];

export const WRAP = SITE_WRAP;

/**
 * signedIn: oturum açılmış gibi davranan akışlarda (kurulum, davet, MFA) "Giriş yap" gizlenir.
 * footerNote: o sayfaya özgü kısa not (ör. ana sayfada fotoğrafların temsilî olduğu); altbilgide gösterilir.
 */
export function PublicShell({ children, minimal, signedIn, footerNote }: { children: ReactNode; minimal?: boolean; signedIn?: boolean; footerNote?: string }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <a href="#icerik" className="sr-only z-[90] rounded-md bg-surface px-3 py-2 text-sm font-medium shadow-md focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        İçeriğe geç
      </a>
      <PublicPreviewStrip />
      <PublicHeader minimal={minimal} signedIn={signedIn} />
      <main id="icerik" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <PublicFooter note={footerNote} />
    </div>
  );
}

function PublicHeader({ minimal, signedIn }: { minimal?: boolean; signedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  // Mobil menü üst çubuğun hemen altından başlar. Üstteki önizleme şeridinin yüksekliği ekran genişliğine göre
  // değiştiği ve sayfa kaydırılmış olabileceği için konum sabit yazılmaz; menü açıkken ölçülür.
  // Menü <header> içinde DEĞİL, kardeş öğedir: üst çubuktaki `backdrop-blur`, içindeki `fixed` öğeler için
  // kapsayıcı blok oluşturur; menü içeride kalınca ekrana değil üst çubuğa göre konumlanıp 1 px'e iniyordu.
  const headerRef = useRef<HTMLElement>(null);
  const [menuTop, setMenuTop] = useState(64);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => {
      if (headerRef.current) setMenuTop(Math.round(headerRef.current.getBoundingClientRect().bottom));
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);
  return (
    <>
      <header ref={headerRef} className="sticky top-0 z-40 border-b border-line-subtle bg-canvas/90 backdrop-blur">
        <div className={cn(WRAP, "flex h-16 items-center gap-6")}>
          <Logo />
          {!minimal ? (
            <nav aria-label="Ana menü" className="hidden lg:block">
              <ul className="flex items-center gap-1">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="rounded-md px-3 py-2 text-sm font-medium text-fg-secondary transition-colors hover:bg-hover hover:text-fg">
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <div className={cn("items-center gap-2", signedIn ? "hidden" : minimal ? "flex" : "hidden sm:flex")}>
              <Button asChild variant="ghost">
                <Link href="/giris">Giriş yap</Link>
              </Button>
              {!minimal ? (
                <Button asChild>
                  <Link href="/kayit">Hesap oluştur</Link>
                </Button>
              ) : null}
            </div>
            {!minimal ? (
              <button
                type="button"
                className="inline-flex size-11 items-center justify-center rounded-md text-fg-secondary hover:bg-hover hover:text-fg lg:hidden"
                aria-expanded={open}
                aria-controls="mobil-menu"
                aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
                onClick={() => setOpen((v) => !v)}
              >
                {open ? <X className="size-5" aria-hidden /> : <MenuIcon className="size-5" aria-hidden />}
              </button>
            ) : null}
          </div>
        </div>
      </header>
      {open ? (
        <div id="mobil-menu" style={{ top: menuTop }} className="fixed inset-x-0 bottom-0 z-40 overflow-y-auto bg-canvas lg:hidden">
          <nav aria-label="Mobil menü" className={cn(WRAP, "py-4")}>
            <ul className="divide-y divide-line-subtle">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center text-base font-medium text-fg">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 grid gap-3">
              <Button asChild size="lg">
                <Link href="/kayit">Hesap oluştur</Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/giris">Giriş yap</Link>
              </Button>
            </div>
          </nav>
        </div>
      ) : null}
    </>
  );
}

const FOOTER: readonly { label: string; links: readonly { href: string; label: string }[] }[] = [
  {
    label: "Ürün",
    links: [
      { href: "/#urun", label: "Nasıl çalışır" },
      { href: "/#paketler", label: "Paketler" },
      { href: "/fiyatlandirma", label: "Paketler ve karşılaştırma" },
      { href: "/#kocluk", label: "Koçluk süreci" },
      { href: "/#guven", label: "Güven" },
      { href: "/#sss", label: "SSS" },
    ],
  },
  {
    label: "Kayıt",
    links: [
      { href: "/kayit/ogrenci", label: "Öğrenci" },
      { href: "/kayit/koc", label: "Koç" },
      { href: "/kayit/kurum", label: "Kurum" },
      { href: "/kayit/veli", label: "Veli" },
    ],
  },
  // Panellere girişsiz kısa yol; yalnızca ekip için. Yayın derlemesinde yoktur.
  ...(EKIP
    ? [
        {
          label: "Prototip",
          links: [
            { href: "/ogrenci", label: "Öğrenci paneli" },
            { href: "/koc", label: "Koç paneli" },
            { href: "/kurum", label: "Kurum paneli" },
            { href: "/veli", label: "Veli paneli" },
            { href: "/tasarim", label: "Tasarım sistemi" },
          ],
        },
      ]
    : []),
];

const FOOTER_LINK = "inline-block min-w-6 py-1 text-fg-secondary hover:text-fg hover:underline";

function PublicFooter({ note }: { note?: string }) {
  return (
    <footer className="border-t border-line-subtle bg-surface">
      <div className={cn(WRAP, "grid grid-cols-2 gap-8 py-10", EKIP ? "sm:grid-cols-[1.6fr_repeat(4,minmax(0,1fr))]" : "sm:grid-cols-[1.6fr_repeat(3,minmax(0,1fr))]")}>
        <div className="col-span-2 space-y-3 sm:col-span-1">
          <Logo />
          <p className="max-w-sm text-sm text-fg-secondary">YKS’ye hazırlanan öğrenciler, koçlar ve kurumlar için çalışma planı ve koçluk platformu. Ürün adı ve alan adı henüz belirlenmedi.</p>
        </div>
        {FOOTER.map((col) => (
          <nav key={col.label} aria-label={col.label}>
            <h2 className="mb-3 text-meta font-semibold text-fg">{col.label}</h2>
            <ul className="space-y-2 text-sm">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link className={FOOTER_LINK} href={l.href}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <nav aria-label="Yasal">
          <h2 className="mb-3 text-meta font-semibold text-fg">Yasal</h2>
          <ul className="space-y-2 text-sm">
            <li>
              {/* Denetim 5.3: aydınlatma metni her sayfadan tek tıkla açılır (tests/privacy.cjs: altbilgide tam bir tane). */}
              <Link href={NOTICE_PATH} data-notice-link="" className={FOOTER_LINK}>
                Aydınlatma metni
              </Link>
            </li>
            <li>
              <Link href={TERMS_PATH} data-terms-link="" className={FOOTER_LINK}>
                Kullanım koşulları
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-line-subtle">
        <div className={cn(WRAP, "flex flex-col gap-x-6 gap-y-1 py-4 text-xs text-fg-muted")}>
          <p>Arayüz prototipi · Sentetik veri · Gerçek kimlik doğrulama, ödeme, e-posta veya yapay zekâ bağlantısı yoktur.</p>
          {note ? <p data-footer-note="">{note}</p> : null}
        </div>
      </div>
    </footer>
  );
}
