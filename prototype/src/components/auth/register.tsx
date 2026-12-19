"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ArrowLeft, Building2, ChevronRight, GraduationCap, HandHeart, Users } from "lucide-react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { OpenDecision } from "@/components/domain/open-decision";
import { setPendingEmail, setPendingMinor } from "@/lib/pending-entry";
import { AuthFrame, AuthLink, ConsentBlock, EMAIL_RE, GoogleButton, OrDivider, PasswordField, passwordIssue } from "./auth-shared";

/* ---------- Rol seçimi ---------- */

const ROLES: { href: string; icon: ReactNode; title: string; text: string }[] = [
  { href: "/kayit/ogrenci", icon: <GraduationCap />, title: "Öğrenciyim", text: "Kendi planımı kurmak, denemelerimi izlemek veya koçumla çalışmak istiyorum." },
  { href: "/kayit/koc", icon: <Users />, title: "Koçum", text: "Bağımsız çalışıyorum ve öğrencilerimi buradan yönetmek istiyorum." },
  { href: "/kayit/kurum", icon: <Building2 />, title: "Kurumum var", text: "Birden fazla koçla çalışan bir kurumu yönetiyorum." },
  { href: "/kayit/veli", icon: <HandHeart />, title: "Veliyim", text: "Çocuğumun daveti veya bağlantısıyla katılıyorum." },
];

/**
 * Kayıttan doğrulama ekranına geçiş. Yazılan e-posta adrese eklenmez (adres
 * sunucuya gider); yalnızca bellekte taşınır.
 */
function toVerify(router: ReturnType<typeof useRouter>, email: string, next: string) {
  setPendingEmail(email);
  router.push(`/dogrulama?sonraki=${encodeURIComponent(next)}`);
}

export function RoleSelect() {
  return (
    <AuthFrame title="Hesap oluştur" description="Seni en iyi tanımlayan seçeneği seç. Daha sonra başka bir rol de ekleyebilirsin." wide footer={<>Hesabın var mı? <AuthLink href="/giris">Giriş yap</AuthLink></>}>
      <ul className="grid gap-3 sm:grid-cols-2">
        {ROLES.map((r) => (
          <li key={r.href}>
            <Link href={r.href} className="group flex h-full items-start gap-4 rounded-card border border-line-subtle bg-surface p-5 transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:border-line hover:shadow-sm">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-subtle text-fg-secondary [&_svg]:size-5" aria-hidden>
                {r.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2 font-semibold text-fg">
                  {r.title}
                  <ChevronRight className="size-4 text-fg-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
                <span className="mt-1 block text-sm text-fg-secondary">{r.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </AuthFrame>
  );
}

/* ---------- Öğrenci kaydı: yaş kapısı + hesap ---------- */

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const NOW_YEAR = 2026;
const NOW_MONTH = 12;
/** Asgari yaş önerisi 14 — hukuk görüşüyle kesinleşecek (PRD J1, Q-04). */
const MIN_AGE = 14;

function ageFrom(month: number, year: number) {
  return NOW_YEAR - year - (month > NOW_MONTH ? 1 : 0);
}

export function RegisterStudent() {
  const router = useRouter();
  const [step, setStep] = useState<"age" | "blocked" | "account">("age");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [ageErr, setAgeErr] = useState<string | null>(null);
  const age = month && year ? ageFrom(Number(month), Number(year)) : null;

  if (step === "blocked")
    return (
      <AuthFrame title="Velinle birlikte kaydolmalısın" description={`${MIN_AGE} yaşından küçükler tek başına hesap açamaz.`}>
        <div className="space-y-4 text-body text-fg-secondary">
          <p>Girdiğin bilgileri kaydetmedik. Velin kendi hesabını açtıktan sonra seninle birlikte kayıt olabilirsiniz.</p>
          <p className="text-meta text-fg-muted">
            Asgari yaş ve velinin rolü hukuk görüşüyle kesinleşecek. <OpenDecision code="Q-04" note="Asgari yaş (öneri 14) ve reşit olmayanlarda veli onayı gereken işlemler hukuki karar." />
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild>
              <Link href="/kayit/veli">Veli kaydına git</Link>
            </Button>
            <Button variant="secondary" onClick={() => setStep("age")}>
              <ArrowLeft aria-hidden /> Geri dön
            </Button>
          </div>
        </div>
      </AuthFrame>
    );

  if (step === "age")
    return (
      <AuthFrame title="Öğrenci hesabı oluştur" description="Önce doğum ayını ve yılını soruyoruz; yalnızca yaş grubunu belirlemek için. Kimlik belgesi istenmez." footer={<>Hesabın var mı? <AuthLink href="/giris">Giriş yap</AuthLink></>}>
        <form
          noValidate
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!month || !year) return setAgeErr("Doğum ayını ve yılını seç.");
            if (age !== null && age < MIN_AGE) return setStep("blocked");
            setStep("account");
          }}
        >
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-fg">
              Doğum tarihi <span className="text-danger" aria-hidden>*</span>
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <Select aria-label="Doğum ayı" value={month} placeholder="Ay" onValueChange={(v) => {
                  setMonth(v);
                  setAgeErr(null);
                }} options={MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))} />
              <Select aria-label="Doğum yılı" value={year} placeholder="Yıl" onValueChange={(v) => {
                  setYear(v);
                  setAgeErr(null);
                }} options={Array.from({ length: 30 }, (_, i) => String(NOW_YEAR - 8 - i)).map((y) => ({ value: y, label: y }))} />
            </div>
            {ageErr ? (
              <p role="alert" className="mt-1.5 text-sm text-danger">
                {ageErr}
              </p>
            ) : null}
            <p className="mt-2 text-meta text-fg-muted">
              Gün sorulmaz; tam tarihin mi yalnızca ay-yılın mı saklanacağı açık karar. <OpenDecision code="Q-17" note="Doğum tarihinin saklanma hassasiyeti açık karar." />
            </p>
          </fieldset>
          {age !== null && age >= MIN_AGE && age < 18 ? (
            <Banner tone="info" title="18 yaşından küçüksün">
              Hesabını açabilirsin. Koçla çalışmak, ödeme gibi bazı işlemler için velinin onayı istenir; velin mesajlarını ve kişisel notlarını görmez.
            </Banner>
          ) : null}
          <Button type="submit" className="w-full">
            Devam et
          </Button>
        </form>
      </AuthFrame>
    );

  const minor = age !== null && age < 18;
  return (
    <AccountForm
      role="student"
      minor={minor}
      onDone={(email) => {
        setPendingMinor(minor);
        toVerify(router, email, "/baslangic");
      }}
      back={() => setStep("age")}
    />
  );
}

/* ---------- Ortak hesap formu ---------- */

type Role = "student" | "coach" | "org" | "guardian";

export function AccountForm({ role, minor, onDone, back, prefix }: { role: Role; minor?: boolean; onDone: (email: string) => void; back?: () => void; prefix?: ReactNode }) {
  const [name, setName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [size, setSize] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [adult, setAdult] = useState(false);
  const [notice, setNotice] = useState(false);
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [tried, setTried] = useState(false);
  const [loading, setLoading] = useState(false);

  /** UX-Q2 önerisi: veliye ve kurum yöneticisine "siz", öğrenciye ve koça "sen". */
  const formal = role === "guardian" || role === "org";
  const errors = {
    name: name.trim().length < 2 ? (formal ? "Adınızı yazın (en az 2 karakter)." : "Adını yaz (en az 2 karakter).") : null,
    orgName: role === "org" && orgName.trim().length < 2 ? "Kurum adını yazın." : null,
    email: !email.trim() ? (formal ? "E-posta adresinizi yazın." : "E-posta adresini yaz.") : !EMAIL_RE.test(email.trim()) ? (formal ? "Geçerli bir e-posta adresi yazın (ör. ad@example.com)." : "Geçerli bir e-posta adresi yaz (ör. ad@example.com).") : null,
    pw: passwordIssue(pw),
    adult: role !== "student" && !adult ? (formal ? "Devam etmek için 18 yaşından büyük olduğunuzu onaylayın." : "Devam etmek için 18 yaşından büyük olduğunu onayla.") : null,
    consent: !notice || !terms ? "x" : null,
  };
  const ok = Object.values(errors).every((e) => !e);
  const show = (k: keyof typeof errors) => (tried ? errors[k] ?? undefined : undefined);

  const titles: Record<Role, string> = { student: "Hesabını oluştur", coach: "Koç hesabı oluştur", org: "Kurum hesabı oluştur", guardian: "Veli hesabı oluştur" };
  const descs: Record<Role, ReactNode> = {
    student: minor ? "Hesabın senin; velin onay verebilir ama mesajlarını ve gün sonu notlarını göremez." : "Hesabın ve verilerin senin; koçla çalışmaya başladığında da öyle kalır.",
    coach: "Bağımsız koçlar için. Bir kurumdan davet aldıysan davet bağlantısını kullan; kurum hesabına o bağlantıyla katılırsın.",
    org: "Kurumu siz açarsınız ve sahibi olursunuz; koçları sonra davet edersiniz.",
    guardian: "Velinin hesabı öğrenciden ayrıdır ve onun hesabını yönetmez.",
  };

  return (
    <AuthFrame title={titles[role]} description={descs[role]} footer={formal ? <>Hesabınız var mı? <AuthLink href="/giris">Giriş yapın</AuthLink></> : <>Hesabın var mı? <AuthLink href="/giris">Giriş yap</AuthLink></>}>
      {prefix}
      {role !== "org" ? (
        <>
          <GoogleButton />
          <OrDivider />
        </>
      ) : null}
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!ok) {
            // Hata işaretleri bir sonraki çizimde oluşur; odak ondan sonra ilk hatalı alana taşınır.
            requestAnimationFrame(() => document.querySelector<HTMLElement>("form [aria-invalid='true']")?.focus());
            return;
          }
          setLoading(true);
          setTimeout(() => onDone(email.trim()), 700);
        }}
      >
        {role === "org" ? (
          <Field label="Kurum adı" required error={show("orgName")}>
            {(a) => <Input {...a} value={orgName} maxLength={60} autoComplete="organization" onChange={(e) => setOrgName(e.target.value)} />}
          </Field>
        ) : null}
        <Field label={role === "student" ? "Görünen ad" : "Ad soyad"} required error={show("name")} hint={role === "student" ? "Koçun ve velin seni bu adla görür." : undefined}>
          {(a) => <Input {...a} value={name} maxLength={60} autoComplete="name" onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="E-posta" required error={show("email")}>
          {(a) => <Input {...a} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ad@example.com" />}
        </Field>
        <PasswordField value={pw} onChange={setPw} error={show("pw")} />
        {role === "org" ? (
          <Field label="Koç sayısı" optional hint="Yalnızca kurulum önerileri için.">
            {(a) => (
              <Select
                {...a}
                value={size}
                placeholder="Seç"
                onValueChange={setSize}
                options={[
                  { value: "2-5", label: "2–5 koç" },
                  { value: "6-20", label: "6–20 koç" },
                  { value: "21+", label: "21 ve üzeri" },
                ]}
              />
            )}
          </Field>
        ) : null}
        {role !== "student" ? <Checkbox checked={adult} onCheckedChange={setAdult} invalid={!!show("adult")} required label="18 yaşından büyüğüm." description={show("adult")} /> : null}
        <ConsentBlock notice={notice} setNotice={setNotice} terms={terms} setTerms={setTerms} marketing={marketing} setMarketing={setMarketing} error={tried} formal={formal} audience={role === "student" ? "student" : "formal"} />
        {role === "coach" || role === "org" ? <p className="text-meta text-fg-muted">Bu rol için iki aşamalı doğrulama zorunludur; {formal ? "e-postanızı doğruladıktan" : "e-postanı doğruladıktan"} sonra kuracağız.</p> : null}
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          {back ? (
            <Button type="button" variant="secondary" onClick={back}>
              <ArrowLeft aria-hidden /> Geri
            </Button>
          ) : null}
          <Button type="submit" className="flex-1" loading={loading}>
            Hesabı oluştur
          </Button>
        </div>
        <p className="text-center text-xs text-fg-muted">Prototip: hesap oluşturulmaz, e-posta gönderilmez.</p>
      </form>
    </AuthFrame>
  );
}

export function RegisterCoach() {
  const router = useRouter();
  return <AccountForm role="coach" onDone={(email) => toVerify(router, email, "/iki-asamali?rol=koc")} />;
}

export function RegisterOrg() {
  const router = useRouter();
  return <AccountForm role="org" onDone={(email) => toVerify(router, email, "/iki-asamali?rol=kurum")} />;
}

/* ---------- Veli kaydı ---------- */

export function RegisterGuardian() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [relation, setRelation] = useState("");
  const [step, setStep] = useState<"link" | "account">("link");
  const [err, setErr] = useState<{ code?: string; relation?: string }>({});
  if (step === "account") return <AccountForm role="guardian" back={() => setStep("link")} onDone={(email) => toVerify(router, email, "/veli")} />;
  return (
    <AuthFrame title="Veli olarak katıl" description="Veli bağı öğrencinin onayıyla kurulur. Çocuğunuzun size gönderdiği daveti veya bağlantı kodunu kullanın." footer={<>Hesabınız var mı? <AuthLink href="/giris">Giriş yapın</AuthLink></>}>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const next: typeof err = {};
          if (!/^[A-Z0-9]{4}-?[A-Z0-9]{4}-?[A-Z0-9]{2}$/i.test(code.trim())) next.code = "Kodu XXXX-XXXX-XX biçiminde yazın.";
          if (!relation) next.relation = "Yakınlığınızı seçin.";
          setErr(next);
          if (!Object.keys(next).length) setStep("account");
        }}
      >
        <Field label="Davet veya bağlantı kodu" required error={err.code} hint="Örnek: K7QM-4XPT-29">
          {(a) => <Input {...a} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoComplete="off" className="num tracking-wider" maxLength={12} />}
        </Field>
        <Field label="Öğrenciye yakınlığınız" required error={err.relation}>
          {(a) => (
            <Select
              {...a}
              value={relation}
              placeholder="Seç"
              onValueChange={setRelation}
              options={[
                { value: "anne", label: "Anne" },
                { value: "baba", label: "Baba" },
                { value: "vasi", label: "Vasi" },
                { value: "diger", label: "Diğer yasal temsilci" },
              ]}
            />
          )}
        </Field>
        <Banner tone="info" title="Veli olarak neler görürsünüz?">
          Bağ önce “beyan edilmiş” seviyede açılır: koç ve kurum adlarını, ilişki durumunu ve haftalık toplu özeti görürsünüz; sizden istenen onayları verirsiniz. Mesajları, gün sonu notlarını ve koç notlarını hiçbir seviyede görmezsiniz.{" "}
          <OpenDecision code="Q-19" note="Veli güvence seviyeleri ve L1 özetinin içeriği açık karar." />
        </Banner>
        <Button type="submit" className="w-full">
          Devam et
        </Button>
      </form>
    </AuthFrame>
  );
}
