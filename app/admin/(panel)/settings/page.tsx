import type { Metadata } from "next";
import { Settings } from "lucide-react";

import { AdminGeneralSettings } from "@/components/admin/admin-general-settings";
import { AdminSettingsPanel } from "@/components/admin/admin-settings-panel";

export const metadata: Metadata = { title: "Settings | Convena admin" };

export default function AdminSettingsPage() {
  return (
    <AdminSettingsPanel id="general-title" icon={<Settings className="size-7" strokeWidth={1.75} />} title="General Settings" description="Manage your platform's basic information, contact details and preferences.">
      <AdminGeneralSettings />
    </AdminSettingsPanel>
  );
}
