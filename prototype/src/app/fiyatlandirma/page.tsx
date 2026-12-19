import type { Metadata } from "next";
import { Pricing } from "@/components/public/pricing";

export const metadata: Metadata = { title: "Paketler ve karşılaştırma" };

export default function Page() {
  return <Pricing />;
}
