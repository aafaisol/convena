import type { Metadata } from "next";
import { Palette } from "lucide-react";

import { AdminBranding } from "@/components/admin/admin-branding";
import { AdminSettingsPanel } from "@/components/admin/admin-settings-panel";

export const metadata: Metadata = { title: "Branding | Convena admin" };

export default function AdminBrandingPage() {
  return (
    <AdminSettingsPanel id="branding-title" icon={<Palette className="size-7" strokeWidth={1.75} />} title="Branding" description="Customize how Convena looks and feels across the platform.">
      <AdminBranding />
    </AdminSettingsPanel>
  );
}
