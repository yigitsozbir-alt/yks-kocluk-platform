"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2, ChevronRight, GraduationCap, HandHeart, LifeBuoy, ShieldCheck, Users } from "lucide-react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { AuthFrame, AuthLink, EMAIL_RE, GoogleButton, OrDivider, PasswordField } from "./auth-shared";
import { CodeInput } from "./verify";
import { NoticeButton } from "@/components/public/notice";

const PANELS = [
  { href: "/ogrenci", icon: <GraduationCap />, title: "Öğrenci", who: "Elif Aksoy", mfa: false },
  { href: "/koc", icon: <Users />, title: "Koç", who: "Burak Aydın", mfa: true },
  { href: "/kurum", icon: <Building2 />, title: "Kurum yöneticisi", who: "Derya Şen", mfa: true },
  { href: "/veli", icon: <HandHeart />, title: "Veli", who: "Ayşe Aksoy", mfa: false },
];

export function Login() {
  const router = useRouter();
  const [step, setStep] = useState<"form" | "pick" | "mfa">("form");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [remember, setRemember] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<{ email?: string; pw?: string }>({});
  const [loading, setLoading] = useState(false);
  const [target, setTarget] = useState("/ogrenci");
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState<string | undefined>();
  const [helpOpen, setHelpOpen] = useState(false);

  if (step === "pick")
    return (
      <AuthFrame title="Hangi panele gireceksin?" description="Prototip: gerçek giriş yapılmadı. Örnek kişilerden birini seç; gerçek üründe rol, hesabına göre belirlenir.">
        <ul className="space-y-2">
          {PANELS.map((p) => (
            <li key={p.href}>
              <button
                type="button"
                onClick={() => {
                  setTarget(p.href);
                  if (p.mfa) setStep("mfa");
                  else router.push(p.href);
                }}
                className="group flex w-full items-center gap-4 rounded-card border border-line-subtle bg-surface p-4 text-left transition-[transform,border-color] duration-150 hover:-translate-y-px hover:border-line"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-subtle text-fg-secondary [&_svg]:size-5" aria-hidden>
                  {p.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-fg">{p.title}</span>
                  <span className="block text-sm text-fg-muted">
                    {p.who}
                    {p.mfa ? " · iki aşamalı doğrulama" : ""}
                  </span>
                </span>
                <ChevronRight className="size-4 text-fg-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </AuthFrame>
    );

  if (step === "mfa")
    return (
      <AuthFrame title="İki aşamalı doğrulama" description="Doğrulama uygulamandaki 6 haneli kodu yaz.">
        <form
          noValidate
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (code !== "123456") return setCodeErr("Kod doğru değil. Uygulamadaki güncel kodu yaz.");
            router.push(target);
          }}
        >
          <CodeInput
            label="Doğrulama kodu"
            value={code}
            onChange={(v) => {
              setCode(v);
              setCodeErr(undefined);
            }}
            error={codeErr}
            hint="Prototip: 123456"
          />
          <Button type="submit" className="w-full">
            <ShieldCheck aria-hidden /> Doğrula
          </Button>
          <button type="button" onClick={() => setHelpOpen(true)} className="min-h-11 w-full text-center text-sm font-medium text-link underline underline-offset-4 hover:decoration-2">
            Telefonuma erişemiyorum
          </button>
        </form>
        <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
      </AuthFrame>
    );

  return (
    <AuthFrame title="Giriş yap" footer={<>Hesabın yok mu? <AuthLink href="/kayit">Hesap oluştur</AuthLink></>}>
      <GoogleButton label="Google ile giriş yap" />
      <OrDivider />
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const fe: typeof fieldErr = {};
          if (!EMAIL_RE.test(email.trim())) fe.email = "Geçerli bir e-posta adresi yaz.";
          if (!pw) fe.pw = "Parolanı yaz.";
          setFieldErr(fe);
          setErr(null);
          if (Object.keys(fe).length) return;
          setLoading(true);
          setTimeout(() => {
            setLoading(false);
            // Hata durumunu göstermek için: "yanlisparola" yazılırsa tek tip hata
            if (pw === "yanlisparola") return setErr("E-posta veya parola hatalı.");
            setStep("pick");
          }, 700);
        }}
      >
        {err ? (
          <Banner tone="danger" role="alert">
            {err} Birkaç denemeden sonra kısa bir bekleme uygulanır.
          </Banner>
        ) : null}
        <Field label="E-posta" required error={fieldErr.email}>
          {(a) => <Input {...a} type="email" inputMode="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ad@example.com" />}
        </Field>
        <PasswordField value={pw} onChange={setPw} error={fieldErr.pw} autoComplete="current-password" meter={false} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Checkbox checked={remember} onCheckedChange={setRemember} label="Beni hatırla" />
          <button type="button" onClick={() => setHelpOpen(true)} className="min-h-11 text-sm font-medium text-link underline underline-offset-4 hover:decoration-2">
            Hesabıma erişemiyorum
          </button>
        </div>
        <Button type="submit" className="w-full" loading={loading}>
          Giriş yap
        </Button>
        <p className="text-center text-xs text-fg-muted">Prototip: herhangi bir e-posta ve parola kabul edilir. Hata durumunu görmek için parolaya “yanlisparola” yaz.</p>
      </form>
      {/* Denetim 5.3: aydınlatma metni giriş formunun hemen altında, koşulsuz. Altbilgideki bağlantı da her sayfada durur. */}
      <div className="mt-2 text-center">
        <NoticeButton audience="both">Kişisel verilerin hakkında: aydınlatma metni</NoticeButton>
      </div>
      <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </AuthFrame>
  );
}

/** "Hesabıma erişemiyorum": tek giriş noktası; yanıt hesabın varlığını sızdırmaz (UX §4.1, SECURITY §3). */
function HelpDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState<"password" | "mfa" | "email">("password");
  const [sent, setSent] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) setSent(false);
      }}
    >
      <DialogContent
        title="Hesabıma erişemiyorum"
        description="Durumunu seç; sonraki adımı e-postayla göndeririz."
        footer={
          sent ? (
            <DialogClose asChild>
              <Button>Tamam</Button>
            </DialogClose>
          ) : (
            <>
              <DialogClose asChild>
                <Button variant="secondary">Vazgeç</Button>
              </DialogClose>
              <Button
                onClick={() => {
                  if (!EMAIL_RE.test(email.trim())) return toast({ title: "Geçerli bir e-posta adresi yaz", tone: "warning" });
                  setSent(true);
                }}
              >
                Devam et
              </Button>
            </>
          )
        }
      >
        {sent ? (
          <p className="flex items-start gap-2 text-sm text-fg-secondary">
            <LifeBuoy className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden />
            Bu adrese ait bir hesap varsa, sonraki adımları içeren bir e-posta gönderdik. Gelmezse gereksiz klasörünü kontrol et. (Prototip: e-posta gönderilmedi.)
          </p>
        ) : (
          <div className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium text-fg">Ne oldu?</legend>
              {(
                [
                  ["password", "Parolamı unuttum"],
                  ["mfa", "Doğrulama uygulamama erişemiyorum"],
                  ["email", "E-posta adresime erişemiyorum"],
                ] as const
              ).map(([v, l]) => (
                <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line-subtle px-3 has-[:checked]:border-primary">
                  <input type="radio" name="erisim" value={v} checked={reason === v} onChange={() => setReason(v)} className="size-4 accent-[var(--action-primary)]" />
                  <span className="text-sm text-fg">{l}</span>
                </label>
              ))}
            </fieldset>
            <Field label="Hesabının e-posta adresi" required>
              {(a) => <Input {...a} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ad@example.com" />}
            </Field>
            {reason !== "password" ? <p className="text-meta text-fg-muted">Bu durumda değişiklik güvenliğin için bekleme süresiyle uygulanır ve eski adresine bildirim gider. Kimlik belgesi veya T.C. kimlik numarası istenmez.</p> : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
