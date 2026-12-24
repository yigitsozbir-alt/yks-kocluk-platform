import type { Metadata } from "next";
import { TermsPage } from "@/components/public/terms";
import { TERMS_TITLE } from "@/lib/terms";

export const metadata: Metadata = { title: TERMS_TITLE };

export default function Page() {
  return <TermsPage />;
}
