"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogClose } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { OpenDecision } from "@/components/domain/open-decision";
import { cn } from "@/lib/cn";
import { TYPE } from "@/lib/typography";
import { PublicShell } from "@/components/public/public-shell";
import { NoticeDialog } from "@/components/public/notice";
import { TermsDialog } from "@/components/public/terms";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** SECURITY §2.2: en az 10 karakter, karmaşıklık kuralı yok; sızmış parola listesine karşı denetim (prototipte küçük örnek liste). */
export const PASSWORD_MIN = 10;
const LEAKED = ["1234567890", "qwertyuiop", "password123", "parola1234", "galatasaray", "fenerbahce", "besiktas1903", "1q2w3e4r5t"];

export function AuthFrame({ title, description, children, wide, footer, signedIn }: { title: string; description?: ReactNode; children: ReactNode; wide?: boolean; footer?: ReactNode; signedIn?: boolean }) {
  return (
    <PublicShell minimal signedIn={signedIn}>
      <div className="px-4 py-10 sm:py-14">
        <div className={cn("mx-auto w-full", wide ? "max-w-3xl" : "max-w-md")}>
          <h1 className={TYPE.authTitle}>{title}</h1>
          {description ? <div className="mt-2 text-body leading-relaxed text-fg-secondary">{description}</div> : null}
          <div className="mt-8">{children}</div>
          {footer ? <div className="mt-8 border-t border-line-subtle pt-6 text-sm text-fg-secondary">{footer}</div> : null}
        </div>
      </div>
    </PublicShell>
  );
}

export function passwordIssue(pw: string): string | null {
  if (pw.length < PASSWORD_MIN) return `Parola en az ${PASSWORD_MIN} karakter olmalı.`;
  if (LEAKED.includes(pw.toLowerCase())) return "Bu parola sızdırılmış parola listelerinde yer alıyor; başka bir parola kullanılmalı.";
  return null;
}

function strength(pw: string): { level: 0 | 1 | 2 | 3; label: string } {
  if (!pw) return { level: 0, label: "" };
  if (pw.length < PASSWORD_MIN || LEAKED.includes(pw.toLowerCase())) return { level: 1, label: "Zayıf" };
  if (pw.length < 14) return { level: 2, label: "Yeterli" };
  return { level: 3, label: "Güçlü" };
}

export function PasswordField({ value, onChange, error, label = "Parola", autoComplete = "new-password", meter = true }: { value: string; onChange: (v: string) => void; error?: string; label?: string; autoComplete?: string; meter?: boolean }) {
  const [show, setShow] = useState(false);
  const s = strength(value);
  const meterId = useId();
  return (
    <Field label={label} required error={error} hint={meter ? `En az ${PASSWORD_MIN} karakter. Uzun bir cümle hatırlaması kolay ve güçlüdür.` : undefined}>
      {(a) => (
        <div>
          <div className="relative">
            <Input {...a} type={show ? "text" : "password"} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} className="pr-11" aria-describedby={[a["aria-describedby"], meter && value ? meterId : undefined].filter(Boolean).join(" ") || undefined} />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Parolayı gizle" : "Parolayı göster"} aria-pressed={show} className="absolute right-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-fg-muted hover:bg-hover hover:text-fg">
              {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            </button>
          </div>
          {meter && value ? (
            <div className="mt-2 flex items-center gap-2" id={meterId}>
              <span className="flex flex-1 gap-1" aria-hidden>
                {[1, 2, 3].map((i) => (
                  <span key={i} className={cn("h-1 flex-1 rounded-full", i <= s.level ? (s.level === 1 ? "bg-danger-solid" : s.level === 2 ? "bg-warning-solid" : "bg-success-solid") : "bg-subtle")} />
                ))}
              </span>
              <span className="w-14 text-right text-xs text-fg-secondary">{s.label}</span>
            </div>
          ) : null}
        </div>
      )}
    </Field>
  );
}

/**
 * Aydınlatma metni okundu kaydı + kullanım koşulları; açık rıza kutuları ayrı ve boş (UX §4.1). Özet metni: components/public/notice.tsx
 * `formal` hitabı belirler ("siz"/"sen"); `audience` özetin hangi role yazıldığını. İkisi aynı şey değildir: koça "sen" denir
 * ama koç yetişkin rolüdür, öğrenci özetini (doğum ayı/yılı, veli onayı) değil yetişkin rollerin özetini görmelidir.
 */
export function ConsentBlock({ notice, setNotice, terms, setTerms, marketing, setMarketing, error, formal, audience }: { notice: boolean; setNotice: (v: boolean) => void; terms: boolean; setTerms: (v: boolean) => void; marketing: boolean; setMarketing: (v: boolean) => void; error?: boolean; formal?: boolean; audience: "student" | "formal" }) {
  const [open, setOpen] = useState<"notice" | "terms" | null>(null);
  return (
    <fieldset className="space-y-3">
      <legend className="sr-only">Bilgilendirme ve onaylar</legend>
      <Checkbox
        checked={notice}
        onCheckedChange={setNotice}
        invalid={error && !notice}
        required
        label={
          <span>
            <button type="button" onClick={() => setOpen("notice")} className="font-medium text-link underline underline-offset-2">
              Aydınlatma metnini
            </button>{" "}
            okudum.
          </span>
        }
      />
      <Checkbox
        checked={terms}
        onCheckedChange={setTerms}
        invalid={error && !terms}
        required
        label={
          <span>
            <button type="button" onClick={() => setOpen("terms")} className="font-medium text-link underline underline-offset-2">
              Kullanım koşullarını
            </button>{" "}
            kabul ediyorum.
          </span>
        }
      />
      <Checkbox checked={marketing} onCheckedChange={setMarketing} label="Ürün haberleri e-postayla gelsin (isteğe bağlı)." description={formal ? "İstediğiniz zaman ayarlardan kapatabilirsiniz." : "İstediğin zaman ayarlardan kapatabilirsin."} />
      {error && (!notice || !terms) ? (
        <p role="alert" className="text-sm text-danger">
          {formal ? "Devam etmek için aydınlatma metnini okuduğunuzu belirtmeniz ve kullanım koşullarını kabul etmeniz gerekir." : "Devam etmek için aydınlatma metnini okuduğunu belirtmen ve kullanım koşullarını kabul etmen gerekir."}
        </p>
      ) : null}
      <NoticeDialog
        open={open === "notice"}
        onOpenChange={(v) => setOpen(v ? "notice" : null)}
        audience={audience}
        consentNote
        footer={
          <DialogClose asChild>
            <Button
              onClick={() => {
                setNotice(true);
              }}
            >
              Okudum
            </Button>
          </DialogClose>
        }
      />
      <TermsDialog open={open === "terms"} onOpenChange={(v) => setOpen(v ? "terms" : null)} />
    </fieldset>
  );
}

export function GoogleButton({ label = "Google ile devam et" }: { label?: string }) {
  const toast = useToast();
  return (
    <div className="space-y-2">
      <Button type="button" variant="secondary" className="w-full" onClick={() => toast({ title: "Prototip: Google ile giriş yok", description: "E-posta ve parolayla devam edilebilir.", tone: "info" })}>
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
          <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
          <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
          <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7H2.1a11 11 0 0 0 0 9.9l3.7-2.7z" />
          <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z" />
        </svg>
        {label}
      </Button>
      <p className="text-center text-xs text-fg-muted empty:hidden">
        <OpenDecision code="Q-12" note="Google ile girişin MVP'de olup olmayacağı açık karar (öneri: evet)." />
      </p>
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-xs text-fg-muted" aria-hidden>
      <span className="h-px flex-1 bg-line-subtle" />
      veya
      <span className="h-px flex-1 bg-line-subtle" />
    </div>
  );
}

export function AuthLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-medium text-link underline underline-offset-4 hover:decoration-2">
      {children}
    </Link>
  );
}

export function maskAddress(email: string) {
  const [u = "", d = ""] = email.split("@");
  return u && d ? `${u[0]}***@${d}` : "e-posta adresin";
}
