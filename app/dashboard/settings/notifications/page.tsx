import type { Metadata } from "next";

import { NotificationsView } from "@/components/dashboard/notifications-view";

export const metadata: Metadata = {
  title: "Notifications | Convena",
  robots: { index: false },
};

export default function NotificationSettingsPage() {
  return <NotificationsView />;
}
