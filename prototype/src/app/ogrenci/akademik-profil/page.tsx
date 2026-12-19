import type { Metadata } from "next";
import { ProfileView } from "@/components/student/profile-view";

export const metadata: Metadata = { title: "Akademik profil" };

export default function Page() {
  return <ProfileView />;
}
