import "server-only";

import { createClient } from "@/lib/supabase/server";

export type NotificationKind = "order" | "checkin" | "event" | "system";
export type NotificationItem = { id: string; kind: NotificationKind; title: string; body: string; href: string | null; read: boolean; createdAt: string };

export const NOTIFICATION_LIMIT = 100;

/** The signed-in person's latest notifications (the database only returns their own). */
export async function getNotifications(): Promise<NotificationItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("notifications").select("id, kind, title, body, href, read_at, created_at").order("created_at", { ascending: false }).limit(NOTIFICATION_LIMIT);
  if (error) {
    console.error("[notifications] load failed:", error.message);
    return [];
  }
  return (data ?? []).map((n) => ({ id: n.id, kind: n.kind as NotificationKind, title: n.title, body: n.body, href: n.href, read: !!n.read_at, createdAt: n.created_at }));
}
