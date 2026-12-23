import { z } from "zod";

const flags = z.object({ email: z.boolean(), push: z.boolean(), whatsapp: z.boolean() });

export const notificationSchema = z.object({
  channels: flags,
  prefs: z.object({
    events: flags,
    sales: flags,
    payouts: flags,
    attendees: flags,
    security: flags,
    product: flags,
  }),
});
