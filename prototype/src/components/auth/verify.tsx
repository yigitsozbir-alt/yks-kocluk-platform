"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { getPendingEmail } from "@/lib/pending-entry";
import { AuthFrame, AuthLink, maskAddress } from "./auth-shared";

const DEMO_CODE = "123456";

/** Yalnızca uygulama içi yollara yönlendirir (açık yönlendirme yok). */
export function safeNext(v: string | null, fallback: string) {
  return v && v.startsWith("/") && !v.startsWith("//") ? v : fallback;
}

export function CodeInput({ value, onChange, error, label, hint }: { value: string; onChange: (v: string) => void; error?: string; label: string; hint?: string }) {
  return (
    <Field label={label} required error={error} hint={hint}>
      {(a) => <Input {...a} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="num h-12 text-center text-xl tracking-[0.5em]" placeholder="••••••" />}
    </Field>
  );
}

export function VerifyEmail() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  /** Kayıt formundan bellekte gelir; adresten okunmaz. Sayfa yenilenirse boştur. */
  const [email] = useState(getPendingEmail);
  const next = safeNext(params.get("sonraki"), "/ogrenci");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | undefined>();
  const [cooldown, setCooldown] = useState(30);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (done)
    return (
      <AuthFrame title="E-postan doğrulandı">
        <div className="space-y-5">
          <p className="flex items-center gap-2 text-body text-fg-secondary">
            <MailCheck className="size-5 text-success" aria-hidden /> Artık davet, mesajlaşma ve diğer özellikler açık.
          </p>
          <Button className="w-full" onClick={() => router.push(next)}>
            Devam et
          </Button>
        </div>
      </AuthFrame>
    );

  return (
    <AuthFrame title="E-postanı doğrula" description={email ? <>{maskAddress(email)} adresine 6 haneli bir kod gönderdik (prototip: gönderilmedi).</> : <>E-posta adresine 6 haneli bir kod gönderdik (prototip: gönderilmedi).</>} footer={<>Yanlış adres mi? <AuthLink href="/kayit">Kayda geri dön</AuthLink></>}>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length !== 6) return setErr("6 haneli kodu yaz.");
          if (code !== DEMO_CODE) return setErr("Kod doğru değil veya süresi dolmuş. Yeni kod isteyebilirsin.");
          setDone(true);
        }}
      >
        <CodeInput
          label="Doğrulama kodu"
          value={code}
          onChange={(v) => {
            setCode(v);
            setErr(undefined);
          }}
          error={err}
          hint="Prototip: 123456"
        />
        <Button type="submit" className="w-full">
          Doğrula
        </Button>
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-fg-muted">Kod gelmedi mi?</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={cooldown > 0}
            onClick={() => {
              setCooldown(60);
              toast({ title: "Yeni kod istendi (prototip)", description: "E-posta gönderilmedi. Kod yine 123456.", tone: "info" });
            }}
          >
            {cooldown > 0 ? `${cooldown} sn sonra yeniden gönder` : "Yeniden gönder"}
          </Button>
        </div>
        <p className="text-meta text-fg-muted">Doğrulamadan önce yalnızca profilini doldurabilirsin; davet, mesajlaşma ve ödeme kapalıdır.</p>
      </form>
    </AuthFrame>
  );
}

const RECOVERY = ["7QK2-M9TD", "C4XH-2PLA", "R8VN-6WQE", "H3JY-T5KB", "Z9FM-4NUC", "P2LD-8GXR", "W6TE-3YHS", "B5QA-7KMV"];

export function MfaSetup() {
  const router = useRouter();
  const params = useSearchParams();
  const role = params.get("rol") === "kurum" ? "kurum" : "koc";
  /** UX-Q2 önerisi: kurum yöneticisine "siz". */
  const t = (sen: string, siz: string) => (role === "kurum" ? siz : sen);
  const [step, setStep] = useState<"app" | "codes">("app");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  if (step === "codes")
    return (
      <AuthFrame signedIn title={t("Kurtarma kodlarını sakla", "Kurtarma kodlarını saklayın")} description={t("Telefonuna erişemezsen bu kodlardan biriyle giriş yapabilirsin. Her kod bir kez kullanılır.", "Telefonunuza erişemezseniz bu kodlardan biriyle giriş yapabilirsiniz. Her kod bir kez kullanılır.")}>
        <div className="space-y-5">
          <ul className="grid grid-cols-2 gap-2 rounded-card border border-line-subtle bg-subtle p-4" aria-label="Kurtarma kodları (örnek)">
            {RECOVERY.map((c) => (
              <li key={c} className="num text-center font-mono text-body tracking-wider text-fg">
                {c}
              </li>
            ))}
          </ul>
          <Button
            variant="secondary"
            className="w-full"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(RECOVERY.join("\n"));
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Kopyalandı" : "Kodları kopyala"}
          </Button>
          <Checkbox checked={saved} onCheckedChange={setSaved} label="Kodları güvenli bir yere kaydettim." />
          <Button className="w-full" disabled={!saved} onClick={() => router.push(role === "kurum" ? "/kurum" : "/koc")}>
            Panele geç
          </Button>
          <p className="text-center text-xs text-fg-muted">Prototip: kodlar örnektir ve hiçbir hesaba bağlı değildir.</p>
        </div>
      </AuthFrame>
    );

  return (
    <AuthFrame signedIn title={t("İki aşamalı doğrulamayı kur", "İki aşamalı doğrulamayı kurun")} description={role === "kurum" ? "Kurum sahibi ve yöneticileri için zorunludur." : "Koçlar için zorunludur; kurulmadan koç paneline geçilemez."}>
      <ol className="space-y-6">
        <li>
          <p className="text-sm font-medium text-fg">{t("1. Doğrulama uygulamasını aç", "1. Doğrulama uygulamasını açın")}</p>
          <p className="mt-1 text-sm text-fg-secondary">{t("Telefonundaki doğrulama uygulamasına (TOTP) yeni hesap ekle ve aşağıdaki anahtarı gir.", "Telefonunuzdaki doğrulama uygulamasına (TOTP) yeni hesap ekleyin ve aşağıdaki anahtarı girin.")}</p>
          <div className="mt-3 flex items-center gap-3 rounded-card border border-line-subtle bg-subtle px-4 py-3">
            <KeyRound className="size-5 shrink-0 text-fg-muted" aria-hidden />
            <code className="num flex-1 break-all text-body tracking-wider text-fg">JBSW Y3DP EHPK 3PXP</code>
          </div>
          <p className="mt-2 text-xs text-fg-muted">Gerçek üründe karekod da gösterilir. Prototip anahtarı hiçbir hesaba bağlı değildir.</p>
        </li>
        <li>
          <p className="mb-3 text-sm font-medium text-fg">{t("2. Uygulamadaki kodu yaz", "2. Uygulamadaki kodu yazın")}</p>
          <form
            noValidate
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (code !== DEMO_CODE) return setErr(t("Kod doğru değil. Uygulamadaki güncel kodu yaz.", "Kod doğru değil. Uygulamadaki güncel kodu yazın."));
              setStep("codes");
            }}
          >
            <CodeInput
              label="6 haneli kod"
              value={code}
              onChange={(v) => {
                setCode(v);
                setErr(undefined);
              }}
              error={err}
              hint="Prototip: 123456"
            />
            <Button type="submit" className="w-full">
              Doğrula ve etkinleştir
            </Button>
          </form>
        </li>
      </ol>
      <p className="mt-6 text-sm text-fg-secondary">
        Bu adım atlanamaz. {t("Şimdi kuramıyorsan", "Şimdi kuramıyorsanız")}{" "}
        <Link href="/giris" className="font-medium text-link underline underline-offset-4 hover:decoration-2">
          {t("çıkış yapıp giriş ekranına dön", "çıkış yapıp giriş ekranına dönün")}
        </Link>
        .
      </p>
    </AuthFrame>
  );
}
