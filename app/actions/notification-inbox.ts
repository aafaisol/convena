"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

// These run as the signed-in person. Row-level security in the database means each of them can only touch their own notifications.

export async function getUnreadCount(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
  return error ? 0 : (count ?? 0);
}

export type NotifResult = { ok: true } | { ok: false; error: string };

const idSchema = z.string().uuid();

export async function setNotificationRead(input: { id: string; read: boolean }): Promise<NotifResult> {
  const id = idSchema.safeParse(input?.id);
  if (!id.success) return { ok: false, error: "That notification wasn't found." };
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").update({ read_at: input.read ? new Date().toISOString() : null }).eq("id", id.data);
  if (error) {
    console.error("[notifications] update failed:", error.message);
    return { ok: false, error: "We couldn't update that notification. Try again." };
  }
  return { ok: true };
}

export async function markAllNotificationsRead(): Promise<NotifResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (error) {
    console.error("[notifications] mark all failed:", error.message);
    return { ok: false, error: "We couldn't mark them all as read. Try again." };
  }
  return { ok: true };
}

export async function deleteNotification(id: string): Promise<NotifResult> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return { ok: false, error: "That notification wasn't found." };
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").delete().eq("id", parsed.data);
  if (error) {
    console.error("[notifications] delete failed:", error.message);
    return { ok: false, error: "We couldn't delete that notification. Try again." };
  }
  return { ok: true };
}
