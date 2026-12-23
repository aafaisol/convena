import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { AdminSecuritySettings } from "@/components/admin/admin-security-settings";
import { AdminSettingsPanel } from "@/components/admin/admin-settings-panel";

export const metadata: Metadata = { title: "Security | Convena admin" };

export default function AdminSecuritySettingsPage() {
  return (
    <AdminSettingsPanel id="security-title" icon={<ShieldCheck className="size-7" strokeWidth={1.75} />} title="Security" description="Manage platform security, access and authentication settings.">
      <AdminSecuritySettings />
    </AdminSettingsPanel>
  );
}
