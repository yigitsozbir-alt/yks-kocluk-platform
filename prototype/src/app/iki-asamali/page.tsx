import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicPreviewStrip } from "@/components/shell/preview-strip";
import { MfaSetup } from "@/components/auth/verify";

export const metadata: Metadata = { title: "İki aşamalı doğrulama" };

export default function Page() {
  return (
    <Suspense fallback={<PublicPreviewStrip />}>
      <MfaSetup />
    </Suspense>
  );
}
