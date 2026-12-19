import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicPreviewStrip } from "@/components/shell/preview-strip";
import { InvitationAccept } from "@/components/auth/invitation";

export const metadata: Metadata = { title: "Koç daveti" };

export default function Page() {
  return (
    <Suspense fallback={<PublicPreviewStrip />}>
      <InvitationAccept />
    </Suspense>
  );
}
