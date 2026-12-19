import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicPreviewStrip } from "@/components/shell/preview-strip";
import { VerifyEmail } from "@/components/auth/verify";

export const metadata: Metadata = { title: "E-postanı doğrula" };

export default function Page() {
  return (
    <Suspense fallback={<PublicPreviewStrip />}>
      <VerifyEmail />
    </Suspense>
  );
}
