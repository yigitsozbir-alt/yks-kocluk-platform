import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";

export default function Layout({ children }: { children: ReactNode }) {
  return <AppShell ctx="coach">{children}</AppShell>;
}
