import type { Metadata } from "next";
import { Suspense } from "react";

import { NotificationsView } from "@/components/notifications/notifications-view";
import { getNotifications, NOTIFICATION_LIMIT } from "@/lib/notifications";

export const metadata: Metadata = { title: "Notifications | Convena admin", robots: { index: false } };

async function Content() {
  const items = await getNotifications();
  return <NotificationsView initial={items} limit={NOTIFICATION_LIMIT} />;
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-[32rem] max-w-6xl animate-pulse rounded-3xl bg-[#F1EAFE]/60" aria-busy="true" />}>
      <Content />
    </Suspense>
  );
}
