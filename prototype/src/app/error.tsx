"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PreviewStrip } from "@/components/shell/preview-strip";

/** Beklenmeyen hata sınırı: teknik ayrıntı gösterilmez, kullanıcıya ne yapacağı söylenir. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const home = usePathname() === "/";
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <PreviewStrip innerClassName="px-5" />
      <div className="flex flex-1 items-center justify-center px-5">
        <div role="alert" className="max-w-md text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger-bg text-danger" aria-hidden>
            <AlertTriangle className="size-6" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-fg">Bir şeyler ters gitti</h1>
          <p className="mt-2 text-body text-fg-secondary">Bu ekran açılamadı. Kaydettiğin değişiklikler duruyor; yazıp kaydetmediğin metin silinmiş olabilir. Sayfayı yenileme: bu önizlemede bütün değişikliklerin silinir.</p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Button onClick={reset}>Yeniden dene</Button>
            {home ? null : (
              <Button asChild variant="secondary">
                <Link href="/">Ana sayfaya dön</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
