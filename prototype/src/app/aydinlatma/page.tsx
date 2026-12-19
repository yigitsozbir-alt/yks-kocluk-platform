import type { Metadata } from "next";
import { NoticePage } from "@/components/public/notice";

export const metadata: Metadata = { title: "Aydınlatma metni (örnek)" };

export default function Page() {
  return <NoticePage />;
}
