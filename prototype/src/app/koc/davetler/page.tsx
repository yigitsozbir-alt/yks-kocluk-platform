import type { Metadata } from "next";
import { InvitationsView } from "@/components/coach/invitations-view";

export const metadata: Metadata = { title: "Davetler" };

export default function Page() {
  return <InvitationsView />;
}
