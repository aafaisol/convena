"use server";

import { notificationSettingsSchema } from "@/lib/validation/admin-notifications";
import type { FieldErrors } from "@/lib/validation/organizer";

export type SaveNotificationsResult = { ok: true } | { ok: false; errors: FieldErrors };

export async function saveNotificationSettings(input: unknown): Promise<SaveNotificationsResult> {
  const parsed = notificationSettingsSchema.safeParse(input);
  if (!parsed.success) {
    const errors: FieldErrors = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
    return { ok: false, errors };
  }

  // TODO(convena): replace this stub.
  // 1. Check the caller is a signed-in admin on the server. Return { form: "Not allowed" } if not.
  // 2. Save on platform_settings and write an audit log entry (old and new values).
  // 3. Make the send code read these settings: email goes through Resend, push needs a web push service (and a mobile one if there is an app),
  //    and WhatsApp needs a WhatsApp Business API provider with approved message templates before it can be turned on for real.
  // 4. Users' own notification preferences (Dashboard settings) should only be able to turn things off inside what is enabled here.
  // 5. The Templates, Notification Logs and Delivery Preferences tabs need their own pages and tables.
  // Right now nothing is saved.
  return { ok: true };
}
