import type { Metadata } from "next";

import { ProfileForm } from "@/components/dashboard/profile-form";

export const metadata: Metadata = {
  title: "Settings | Convena",
  robots: { index: false },
};

export default function SettingsPage() {
  return <ProfileForm />;
}
