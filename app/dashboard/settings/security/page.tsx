import type { Metadata } from "next";

import { SecurityView } from "@/components/dashboard/security-view";

export const metadata: Metadata = {
  title: "Security | Convena",
  robots: { index: false },
};

export default function SecuritySettingsPage() {
  return <SecurityView />;
}
