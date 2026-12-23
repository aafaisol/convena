import type { Metadata } from "next";
import { Bell } from "lucide-react";

import { AdminNotificationsSettings } from "@/components/admin/admin-notifications-settings";
import { AdminSettingsPanel } from "@/components/admin/admin-settings-panel";

export const metadata: Metadata = { title: "Notifications | Convena admin" };

export default function AdminNotificationsSettingsPage() {
  return (
    <AdminSettingsPanel id="notifications-title" icon={<Bell className="size-7" strokeWidth={1.75} />} title="Notifications" description="Manage how Convena and organizers communicate with users across different channels.">
      <AdminNotificationsSettings />
    </AdminSettingsPanel>
  );
}
