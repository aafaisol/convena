import type { Metadata } from "next";

import { PreferencesView } from "@/components/dashboard/preferences-view";

export const metadata: Metadata = {
  title: "Preferences | Convena",
  robots: { index: false },
};

export default function PreferencesSettingsPage() {
  return <PreferencesView />;
}
