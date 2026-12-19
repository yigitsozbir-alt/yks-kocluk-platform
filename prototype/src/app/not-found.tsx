import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { PublicShell } from "@/components/public/public-shell";

export default function NotFound() {
  return (
    <PublicShell minimal>
      <div className="mx-auto flex max-w-md flex-col items-center px-5 py-20 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-subtle text-fg-muted" aria-hidden>
          <Compass className="size-6" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-fg">Bu sayfa bulunamadı</h1>
        <p className="mt-2 text-body text-fg-secondary">Bağlantı eski olabilir ya da sayfa taşınmış olabilir. Ana sayfadan veya panelinden devam edebilirsin.</p>
        <div className="mt-6 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Link href="/" className={buttonClass("primary", "md")}>
            Ana sayfaya dön
          </Link>
          <Link href="/ogrenci" className={buttonClass("secondary", "md")}>
            Öğrenci paneli
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
