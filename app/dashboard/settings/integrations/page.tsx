import type { Metadata } from "next";

import { IntegrationsView } from "@/components/dashboard/integrations-view";

export const metadata: Metadata = {
  title: "Integrations | Convena",
  robots: { index: false },
};

export default function IntegrationsSettingsPage() {
  return <IntegrationsView />;
}
