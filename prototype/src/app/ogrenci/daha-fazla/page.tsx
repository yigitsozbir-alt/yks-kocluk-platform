import type { Metadata } from "next";
import { MoreMenu } from "@/components/shell/more-menu";

export const metadata: Metadata = { title: "Daha fazla" };

export default function Page() {
  return <MoreMenu ctx="student" />;
}
