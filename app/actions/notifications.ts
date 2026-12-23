"use server";

import { notificationSchema } from "@/lib/validation/notifications";

export type SaveNotificationsResult = { ok: true } | { ok: false; message: string };

export async function saveNotifications(input: unknown): Promise<SaveNotificationsResult> {
  const parsed = notificationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "We couldn't read those preferences. Refresh the page and try again." };

  // TODO(convena): replace this stub.
  // 1. Get the signed-in organizer from Supabase Auth.
  // 2. Save the channel switches and the per-category preferences (one row per organizer).
  // 3. WhatsApp: only allow it once the organizer has a verified WhatsApp number, and send through the WhatsApp Business API.
  // 4. Push: only allow it once the browser has granted notification permission and a push subscription is stored.
  // 5. Email (Resend) and the other senders must read these preferences before sending.
  // 6. Account & Security alerts should still reach the organizer by email even if every box is cleared.
  // Right now nothing is saved.
  return { ok: true };
}
