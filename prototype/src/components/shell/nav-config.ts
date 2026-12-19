import {
  Archive,
  Bot,
  Building2,
  CalendarDays,
  ChartColumn,
  ChartLine,
  ClipboardCheck,
  Ellipsis,
  FileText,
  GraduationCap,
  HandHeart,
  House,
  LayoutDashboard,
  LayoutTemplate,
  Link2,
  MessageCircle,
  NotebookPen,
  Receipt,
  ScrollText,
  Settings,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

export type Ctx = "student" | "coach" | "org" | "guardian";
export type BadgeKey = "unreadStudent" | "unreadCoach" | "approvals" | "pendingInvites" | "orgInvites" | "unassigned";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: BadgeKey;
  exact?: boolean;
  /** Bu önekle başlayan yollar da etkin sayılır */
  also?: string[];
  tag?: string;
}

export interface CtxConfig {
  label: string;
  home: string;
  persona: { name: string; sub: string; email: string };
  primary: NavItem[];
  secondaryTitle?: string;
  secondary?: NavItem[];
  mobile: NavItem[];
  /** "Daha fazla" sekmesinin etkin sayılacağı yollar */
  moreRoutes?: string[];
}

const orgSecondary: NavItem[] = [
  { href: "/kurum/uyeler", label: "Üyeler ve roller", icon: Users },
  { href: "/kurum/iliskiler", label: "İlişkiler", icon: Link2 },
  { href: "/kurum/sablonlar", label: "Şablon kütüphanesi", icon: LayoutTemplate },
  { href: "/kurum/faturalama", label: "Faturalama", icon: Receipt },
  { href: "/kurum/denetim", label: "Denetim kaydı", icon: ScrollText },
  { href: "/kurum/saklama", label: "Saklama ve silme", icon: Archive },
  { href: "/kurum/ayarlar", label: "Ayarlar", icon: Settings },
  { href: "/kurum/hesap", label: "Hesabım", icon: UserRound },
];

const studentSecondary: NavItem[] = [
  { href: "/ogrenci/koclarim", label: "Koçlarım", icon: GraduationCap },
  { href: "/ogrenci/koc-notlari", label: "Koç notları", icon: NotebookPen },
  { href: "/ogrenci/akademik-profil", label: "Akademik profil", icon: UserRound },
  { href: "/ogrenci/gizlilik", label: "Gizlilik ve veri", icon: ShieldCheck },
  { href: "/ogrenci/veliler", label: "Veliler", icon: HandHeart },
  { href: "/ogrenci/hesap", label: "Hesap ayarları", icon: Settings },
  { href: "/ogrenci/asistan", label: "Asistan", icon: Bot, tag: "Önizleme" },
];

const coachSecondary: NavItem[] = [
  { href: "/koc/davetler", label: "Davetler", icon: UserPlus, badge: "pendingInvites" },
  { href: "/koc/asistan", label: "Koç asistanı", icon: Bot, tag: "Önizleme" },
  { href: "/koc/hesap", label: "Hesap ve güvenlik", icon: Settings },
];

export const NAV: Record<Ctx, CtxConfig> = {
  student: {
    label: "Öğrenci",
    home: "/ogrenci",
    persona: { name: "Elif Aksoy", sub: "12. sınıf · Sayısal", email: "elif.aksoy@example.com" },
    primary: [
      { href: "/ogrenci", label: "Bugün", icon: House, exact: true },
      { href: "/ogrenci/plan", label: "Plan", icon: CalendarDays },
      { href: "/ogrenci/denemeler", label: "Denemeler", icon: ChartLine },
      { href: "/ogrenci/mesajlar", label: "Mesajlar", icon: MessageCircle, badge: "unreadStudent" },
    ],
    secondaryTitle: "Hesap ve ilişkiler",
    secondary: studentSecondary,
    mobile: [
      { href: "/ogrenci", label: "Bugün", icon: House, exact: true },
      { href: "/ogrenci/plan", label: "Plan", icon: CalendarDays },
      { href: "/ogrenci/denemeler", label: "Denemeler", icon: ChartLine },
      { href: "/ogrenci/mesajlar", label: "Mesajlar", icon: MessageCircle, badge: "unreadStudent" },
      { href: "/ogrenci/daha-fazla", label: "Daha fazla", icon: Ellipsis },
    ],
    moreRoutes: ["/ogrenci/daha-fazla", ...studentSecondary.map((i) => i.href)],
  },
  coach: {
    label: "Koç",
    home: "/koc",
    persona: { name: "Burak Aydın", sub: "Koç · Kavşak Eğitim", email: "burak.aydin@example.com" },
    primary: [
      { href: "/koc", label: "Öğrenciler", icon: Users, exact: true, also: ["/koc/ogrenciler"] },
      { href: "/koc/mesajlar", label: "Mesajlar", icon: MessageCircle, badge: "unreadCoach" },
      { href: "/koc/sablonlar", label: "Şablonlar", icon: LayoutTemplate },
    ],
    secondaryTitle: "Diğer",
    secondary: coachSecondary,
    mobile: [
      { href: "/koc", label: "Öğrenciler", icon: Users, exact: true, also: ["/koc/ogrenciler"] },
      { href: "/koc/mesajlar", label: "Mesajlar", icon: MessageCircle, badge: "unreadCoach" },
      { href: "/koc/sablonlar", label: "Şablonlar", icon: LayoutTemplate },
      { href: "/koc/daha-fazla", label: "Daha fazla", icon: Ellipsis },
    ],
    moreRoutes: ["/koc/daha-fazla", ...coachSecondary.map((i) => i.href)],
  },
  org: {
    label: "Kurum yöneticisi",
    home: "/kurum",
    persona: { name: "Derya Şen", sub: "Sahip · Kavşak Eğitim", email: "derya.sen@example.com" },
    // Günlük işler üstte; yönetim ve kayıt ekranları "Yönetim" grubunda.
    primary: [
      { href: "/kurum", label: "Genel bakış", icon: LayoutDashboard, exact: true },
      { href: "/kurum/ogrenciler", label: "Öğrenciler", icon: GraduationCap },
      { href: "/kurum/koclar", label: "Koçlar", icon: UserCheck, badge: "unassigned" },
      { href: "/kurum/davetler", label: "Davetler", icon: UserPlus, badge: "orgInvites" },
      { href: "/kurum/raporlar", label: "Raporlar", icon: ChartColumn },
    ],
    secondaryTitle: "Yönetim",
    secondary: orgSecondary,
    mobile: [
      { href: "/kurum", label: "Genel bakış", icon: LayoutDashboard, exact: true },
      { href: "/kurum/ogrenciler", label: "Öğrenciler", icon: GraduationCap },
      { href: "/kurum/davetler", label: "Davetler", icon: UserPlus, badge: "orgInvites" },
      { href: "/kurum/daha-fazla", label: "Daha fazla", icon: Ellipsis },
    ],
    moreRoutes: ["/kurum/daha-fazla", "/kurum/koclar", "/kurum/raporlar", ...orgSecondary.map((i) => i.href)],
  },
  guardian: {
    label: "Veli",
    home: "/veli",
    persona: { name: "Ayşe Aksoy", sub: "Veli · Elif Aksoy", email: "ayse.aksoy@example.com" },
    primary: [
      { href: "/veli", label: "Özet", icon: FileText, exact: true },
      { href: "/veli/onaylar", label: "Onaylar", icon: ClipboardCheck, badge: "approvals" },
      { href: "/veli/faturalama", label: "Faturalama", icon: Receipt },
      { href: "/veli/hesap", label: "Hesap", icon: Settings },
    ],
    mobile: [],
  },
};

export const CTX_ICON: Record<Ctx, LucideIcon> = {
  student: GraduationCap,
  coach: Users,
  org: Building2,
  guardian: HandHeart,
};

export function isActive(pathname: string, item: NavItem): boolean {
  if (item.also?.some((p) => pathname.startsWith(p))) return true;
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
