import { z } from "zod";

import { CHANNELS, NOTIFICATION_TYPES, type NotificationSettings } from "@/lib/admin-notifications-data";
import type { FieldErrors } from "@/lib/validation/organizer";

const channelFlags = z.object({ email: z.boolean(), push: z.boolean(), whatsapp: z.boolean() });

export const notificationSettingsSchema = z
  .object({
    channels: channelFlags,
    matrix: z.object(Object.fromEntries(NOTIFICATION_TYPES.map((t) => [t, channelFlags])) as Record<(typeof NOTIFICATION_TYPES)[number], typeof channelFlags>),
  })
  .superRefine((d, ctx) => {
    if (!CHANNELS.some((c) => d.channels[c])) {
      ctx.addIssue({ code: "custom", path: ["channels"], message: "Keep at least one channel on" });
      return;
    }
    // Buyers need to get their tickets: the purchase message must go out on at least one channel that is on.
    if (!CHANNELS.some((c) => d.channels[c] && d.matrix.ticketPurchase[c])) {
      ctx.addIssue({ code: "custom", path: ["ticketPurchase"], message: "Ticket purchase notifications must go out on at least one channel, so buyers receive their tickets" });
    }
  });

export function validateNotificationSettings(v: NotificationSettings): FieldErrors {
  const errors: FieldErrors = {};
  const r = notificationSettingsSchema.safeParse(v);
  if (!r.success) for (const i of r.error.issues) errors[String(i.path[0] ?? "form")] ??= i.message;
  return errors;
}
