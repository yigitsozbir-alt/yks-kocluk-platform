"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { memo, useEffect, useState, type ReactNode } from "react";
import { ChevronsUpDown, FlaskConical, LogOut, Monitor, Moon, Palette, Settings, Sun, House, UserRound } from "lucide-react";
import { cn } from "@/lib/cn";
import { EKIP } from "@/lib/ekip";
import { initials } from "@/lib/format";
import { useStore } from "@/state/store";
import { DEMO_COACH, DEMO_STUDENT } from "@/state/access";
import { coachInvites, pendingApprovals } from "@/state/selectors";
import { threadViews, unreadThreads } from "@/state/threads";
import { Avatar } from "@/components/ui/avatar";
import { CountBadge } from "@/components/ui/badge";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Tooltip } from "@/components/ui/tooltip";
import { Logo, LogoMark } from "./logo";
import { PreviewStrip } from "./preview-strip";
import { CTX_ICON, NAV, isActive, type BadgeKey, type Ctx, type NavItem } from "./nav-config";
import { ALT_EYLEM } from "@/components/ui/toast";

const CTX_TONE: Record<Ctx, { text: string; bg: string; dot: string; icon: string }> = {
  student: { text: "text-ctx-student", bg: "bg-ctx-student-bg", dot: "bg-ctx-student", icon: "text-ctx-student!" },
  coach: { text: "text-ctx-coach", bg: "bg-ctx-coach-bg", dot: "bg-ctx-coach", icon: "text-ctx-coach!" },
  org: { text: "text-ctx-org", bg: "bg-ctx-org-bg", dot: "bg-ctx-org", icon: "text-ctx-org!" },
  guardian: { text: "text-ctx-guardian", bg: "bg-ctx-guardian-bg", dot: "bg-ctx-guardian", icon: "text-ctx-guardian!" },
};

export function useBadgeCounts(): Record<BadgeKey, number> {
  const { state } = useStore();
  return {
    unreadStudent: threadViews(state, DEMO_STUDENT).reduce((s, v) => s + v.unread, 0),
    unreadCoach: unreadThreads(state, DEMO_COACH),
    approvals: pendingApprovals(state).length,
    pendingInvites: coachInvites(state, DEMO_COACH.id).filter((i) => i.status === "pending").length,
    orgInvites: [...state.orgInvitations, ...state.coachInvitations, ...state.memberInvitations].filter((i) => i.status === "pending").length,
    unassigned: state.orgStudents.filter((s) => s.coachId === null && s.status !== "ended").length,
  };
}

const BADGE_LABEL: Record<BadgeKey, (n: number) => string> = {
  unreadStudent: (n) => `${n} okunmamış mesaj`,
  unreadCoach: (n) => `${n} sohbette okunmamış mesaj`,
  approvals: (n) => `${n} bekleyen onay`,
  pendingInvites: (n) => `${n} bekleyen davet`,
  orgInvites: (n) => `${n} bekleyen davet`,
  unassigned: (n) => `${n} öğrenci koç bekliyor`,
};

/* ----------------------------------------------------------------- */

// memo: öğe tanımı sabit, diğer prop'lar ilkel; depo her değiştiğinde menünün ipuçları yeniden oluşturulmaz (Faz 1.3, INP).
const SideNavItem = memo(function SideNavItem({ item, active, collapsed, count }: { item: NavItem; active: boolean; collapsed: boolean; count: number }) {
  const Icon = item.icon;
  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? (count ? `${item.label}, ${BADGE_LABEL[item.badge!](count)}` : item.label) : undefined}
      className={cn(
        "group relative flex items-center rounded-md text-sm transition-colors duration-150",
        collapsed ? "mx-auto size-10 justify-center" : "h-9 gap-2.5 px-2.5",
        active ? "bg-hover font-medium text-fg" : "text-fg-secondary hover:bg-subtle hover:text-fg",
      )}
    >
      <Icon className={cn("size-[18px] shrink-0", active ? "text-fg" : "text-fg-muted group-hover:text-fg-secondary")} aria-hidden />
      {collapsed ? (
        count ? <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary" aria-hidden /> : null
      ) : (
        <>
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {item.tag ? <span className="rounded border border-line px-1 text-micro font-medium text-fg-muted">{item.tag}</span> : null}
          {item.badge ? <CountBadge count={count} label={BADGE_LABEL[item.badge](count)} /> : null}
        </>
      )}
    </Link>
  );
  return collapsed ? (
    <Tooltip content={item.tag ? `${item.label} (${item.tag})` : item.label} side="right">
      {link}
    </Tooltip>
  ) : (
    link
  );
});

function SideNav({ ctx }: { ctx: Ctx }) {
  const pathname = usePathname();
  const cfg = NAV[ctx];
  const badges = useBadgeCounts();
  const tone = CTX_TONE[ctx];
  const CtxIcon = CTX_ICON[ctx];
  const guardian = ctx === "guardian";

  const renderList = (items: NavItem[], collapsed: boolean) => (
    <ul className="flex flex-col gap-0.5">
      {items.map((it) => (
        <li key={it.href}>
          <SideNavItem item={it} collapsed={collapsed} active={isActive(pathname, it)} count={it.badge ? badges[it.badge] : 0} />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {/* Tablet: daraltılmış */}
      {!guardian ? (
        <aside aria-label="Ana menü" className="fixed inset-y-0 left-0 z-30 hidden w-16 flex-col items-center border-r border-line-subtle bg-surface py-3 md:flex lg:hidden">
          <Link href={cfg.home} className="mb-3 rounded-md" aria-label={`${cfg.label} ana sayfası`}>
            <LogoMark />
          </Link>
          <Tooltip content={`Bağlam: ${cfg.label}`} side="right">
            <span className={cn("mb-3 flex size-8 items-center justify-center rounded-md", tone.bg, tone.text)} aria-label={`Etkin bağlam: ${cfg.label}`} role="img">
              <CtxIcon className="size-4" aria-hidden />
            </span>
          </Tooltip>
          <nav aria-label={`${cfg.label} menüsü`} className="flex w-full flex-1 flex-col gap-3 overflow-y-auto px-3">
            {renderList(cfg.primary, true)}
            {cfg.secondary ? (
              <>
                <div className="mx-auto h-px w-6 bg-line-subtle" aria-hidden />
                {renderList(cfg.secondary, true)}
              </>
            ) : null}
          </nav>
          <Tooltip content="Prototip — tüm veriler sentetiktir" side="right">
            <span role="img" aria-label="Prototip — tüm veriler sentetiktir" className="mt-2 flex size-8 items-center justify-center rounded-md border border-dashed border-line-strong text-fg-muted">
              <FlaskConical className="size-4" aria-hidden />
            </span>
          </Tooltip>
        </aside>
      ) : null}

      {/* Masaüstü: tam */}
      <aside aria-label="Ana menü" className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line-subtle bg-surface lg:flex">
        <div className="flex h-14 items-center px-4">
          <Logo href={cfg.home} />
        </div>
        <div className="px-3 pb-3">
          <div className={cn("flex items-center gap-2.5 rounded-lg px-2.5 py-2", tone.bg)}>
            <CtxIcon className={cn("size-4 shrink-0", tone.text)} aria-hidden />
            <div className="min-w-0 leading-tight">
              <p className={cn("text-xs font-semibold", tone.text)}>{cfg.label}</p>
              <p className="truncate text-xs text-fg-secondary">{cfg.persona.sub}</p>
            </div>
          </div>
        </div>
        <nav aria-label={`${cfg.label} menüsü`} className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 pb-4">
          {renderList(cfg.primary, false)}
          {cfg.secondary ? (
            <div>
              <p className="px-2.5 pb-1.5 text-xs font-medium text-fg-muted">{cfg.secondaryTitle}</p>
              {renderList(cfg.secondary, false)}
            </div>
          ) : null}
        </nav>
        <div className="border-t border-line-subtle p-3">
          <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-line-strong px-3 py-2.5">
            <FlaskConical className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden />
            <p className="text-xs leading-snug text-fg-secondary">
              <span className="font-medium text-fg">Prototip.</span> Tüm veriler sentetiktir; gerçek hesap, yetkilendirme veya kayıt yoktur.{" "}
              {EKIP ? (
                <Link href="/tasarim" className="text-link underline underline-offset-2 hover:decoration-2">
                  Tasarım sistemi
                </Link>
              ) : null}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}

/* ----------------------------------------------------------------- */

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const icon = !mounted ? <Palette className="size-[18px]" aria-hidden /> : resolvedTheme === "dark" ? <Moon className="size-[18px]" aria-hidden /> : <Sun className="size-[18px]" aria-hidden />;
  return (
    <Menu>
      <Tooltip content="Tema">
        <MenuTrigger aria-label="Tema seç" className="inline-flex size-9 items-center justify-center rounded-md text-fg-secondary hover:bg-hover hover:text-fg">
          {icon}
        </MenuTrigger>
      </Tooltip>
      <MenuContent className="min-w-44">
        <MenuLabel>Tema</MenuLabel>
        <MenuRadioGroup value={mounted ? theme ?? "system" : "system"} onValueChange={setTheme}>
          <MenuRadioItem value="light">
            <Sun aria-hidden /> Açık
          </MenuRadioItem>
          <MenuRadioItem value="dark">
            <Moon aria-hidden /> Koyu
          </MenuRadioItem>
          <MenuRadioItem value="system">
            <Monitor aria-hidden /> Sistem
          </MenuRadioItem>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

export function ContextSwitcher({ ctx }: { ctx: Ctx }) {
  const router = useRouter();
  const cfg = NAV[ctx];
  const tone = CTX_TONE[ctx];
  return (
    <Menu>
      <MenuTrigger
        aria-label={`Etkin bağlam: ${cfg.label}, ${cfg.persona.name}. Bağlamı değiştir`}
        className="flex h-9 min-w-0 items-center gap-2 rounded-md border border-line-subtle bg-surface pl-2 pr-1.5 text-sm shadow-xs hover:bg-subtle"
      >
        <span className={cn("size-2 shrink-0 rounded-full", tone.dot)} aria-hidden />
        <span className={cn("shrink-0 font-semibold", tone.text)}>{cfg.label}</span>
        <span className="hidden min-w-0 truncate text-fg-secondary sm:inline">· {cfg.persona.name}</span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-fg-muted" aria-hidden />
      </MenuTrigger>
      <MenuContent align="start" className="w-72">
        <MenuLabel>Bağlam değiştir · prototip</MenuLabel>
        <MenuRadioGroup value={ctx} onValueChange={(v) => router.push(NAV[v as Ctx].home)}>
          {(Object.keys(NAV) as Ctx[]).map((c) => {
            const Icon = CTX_ICON[c];
            return (
              <MenuRadioItem key={c} value={c} className="items-start py-2">
                <Icon className={cn("mt-0.5", CTX_TONE[c].icon)} aria-hidden />
                <span className="min-w-0">
                  <span className={cn("block font-medium", CTX_TONE[c].text)}>{NAV[c].label}</span>
                  <span className="block truncate text-xs text-fg-muted">{NAV[c].persona.name} · {NAV[c].persona.sub}</span>
                </span>
              </MenuRadioItem>
            );
          })}
        </MenuRadioGroup>
        <MenuSeparator />
        <p className="px-2.5 py-1.5 text-xs leading-snug text-fg-muted">Gerçek üründe yalnızca kendi rollerin listelenir. Bu seçici, tasarımı farklı kullanıcıların gözünden incelemek içindir.</p>
      </MenuContent>
    </Menu>
  );
}

function ProfileMenu({ ctx }: { ctx: Ctx }) {
  const router = useRouter();
  const cfg = NAV[ctx];
  const settingsHref = ctx === "student" ? "/ogrenci/hesap" : ctx === "coach" ? "/koc/hesap" : ctx === "org" ? "/kurum/ayarlar" : "/veli/hesap";
  return (
    <Menu>
      <MenuTrigger aria-label={`${initials(cfg.persona.name)}, profil menüsü: ${cfg.persona.name}`} className="rounded-full">
        <Avatar name={cfg.persona.name} tone={ctx} size="sm" />
      </MenuTrigger>
      <MenuContent className="w-64">
        <div className="px-2.5 py-2">
          <p className="text-sm font-medium text-fg">{cfg.persona.name}</p>
          <p className="truncate text-xs text-fg-muted">{cfg.persona.email}</p>
        </div>
        <MenuSeparator />
        {ctx === "org" ? (
          <MenuItem onSelect={() => router.push("/kurum/hesap")}>
            <UserRound aria-hidden /> Hesabım
          </MenuItem>
        ) : null}
        <MenuItem onSelect={() => router.push(settingsHref)}>
          <Settings aria-hidden /> {ctx === "org" ? "Kurum ayarları" : "Hesap ayarları"}
        </MenuItem>
        <MenuItem onSelect={() => router.push("/")}>
          <House aria-hidden /> Tanıtım sayfası
        </MenuItem>
        {EKIP ? (
          <MenuItem onSelect={() => router.push("/tasarim")}>
            <Palette aria-hidden /> Tasarım sistemi
          </MenuItem>
        ) : null}
        <MenuSeparator />
        <MenuItem onSelect={() => router.push("/giris")}>
          <LogOut aria-hidden /> Çıkış yap
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

function TopBar({ ctx }: { ctx: Ctx }) {
  const cfg = NAV[ctx];
  return (
    <header className="sticky top-0 z-20 border-b border-line-subtle bg-chrome backdrop-blur-md">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-4 lg:px-6">
        <Link href={cfg.home} className={cn("rounded-md md:hidden", ctx === "guardian" && "md:block lg:hidden")} aria-label={`${cfg.label} ana sayfası`}>
          <LogoMark />
        </Link>
        <div className="min-w-0">
          <ContextSwitcher ctx={ctx} />
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Tooltip content="Tüm veriler sentetik. Gerçek hesap, güvenlik veya yetkilendirme yoktur.">
            <span tabIndex={0} className="mr-1 inline-flex h-6 items-center gap-1 rounded-md border border-dashed border-line-strong px-1.5 text-caption font-medium text-fg-secondary sm:px-2">
              <FlaskConical className="size-3" aria-hidden /> <span className="hidden sm:inline">Prototip</span>
              <span className="sr-only">: tüm veriler sentetik</span>
            </span>
          </Tooltip>
          <ThemeToggle />
          <ProfileMenu ctx={ctx} />
        </div>
      </div>
      {ctx === "guardian" ? <GuardianTabs /> : null}
    </header>
  );
}

function GuardianTabs() {
  const pathname = usePathname();
  const badges = useBadgeCounts();
  return (
    <nav aria-label="Veli menüsü" className="scrollbar-none flex scroll-px-3 gap-1 overflow-x-auto px-3 sm:px-4 lg:hidden">
      {NAV.guardian.primary.map((it) => {
        const active = isActive(pathname, it);
        const count = it.badge ? badges[it.badge] : 0;
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-11 shrink-0 items-center gap-1.5 px-3 text-sm font-medium transition-colors",
              active ? "text-fg after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary" : "text-fg-muted hover:text-fg",
            )}
          >
            {it.label}
            {it.badge ? <CountBadge count={count} label={BADGE_LABEL[it.badge](count)} /> : null}
          </Link>
        );
      })}
    </nav>
  );
}

function BottomTabBar({ ctx }: { ctx: Ctx }) {
  const pathname = usePathname();
  const cfg = NAV[ctx];
  const badges = useBadgeCounts();
  if (!cfg.mobile.length) return null;
  return (
    <nav {...ALT_EYLEM} aria-label={`${cfg.label} sekmeleri`} className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line-subtle bg-chrome-surface backdrop-blur-md md:hidden">
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${cfg.mobile.length}, minmax(0, 1fr))` }}>
        {cfg.mobile.map((it) => {
          const isMore = it.href.endsWith("/daha-fazla");
          const active = isMore ? !!cfg.moreRoutes?.some((r) => pathname === r || pathname.startsWith(`${r}/`)) : isActive(pathname, it);
          const count = it.badge ? badges[it.badge] : 0;
          const Icon = it.icon;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex h-16 flex-col items-center justify-center gap-1 text-caption font-medium transition-colors", active ? "text-link" : "text-fg-muted hover:text-fg")}
              >
                <span className="relative">
                  <Icon className="size-[22px]" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                  {count ? (
                    <span className="num absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-micro font-semibold text-on-primary">
                      <span aria-hidden>{count}</span>
                    </span>
                  ) : null}
                </span>
                <span>
                  {it.label}
                  {count && it.badge ? <span className="sr-only">, {BADGE_LABEL[it.badge](count)}</span> : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AppShell({ ctx, children }: { ctx: Ctx; children: ReactNode }) {
  const guardian = ctx === "guardian";
  return (
    <div className="min-h-dvh bg-canvas">
      <a href="#icerik" className="sr-only z-[90] rounded-md bg-surface px-3 py-2 text-sm font-medium shadow-md focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        İçeriğe geç
      </a>
      <SideNav ctx={ctx} />
      <div className={cn(guardian ? "lg:pl-60" : "md:pl-16 lg:pl-60")}>
        <PreviewStrip innerClassName="px-3 sm:px-4 lg:px-6" />
        <TopBar ctx={ctx} />
        <main id="icerik" tabIndex={-1} className={cn("mx-auto w-full max-w-page px-page-x pt-5 outline-none lg:pt-7", guardian ? "pb-16" : "pb-28 md:pb-16")}>
          {children}
        </main>
      </div>
      <BottomTabBar ctx={ctx} />
    </div>
  );
}
