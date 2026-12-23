import { z } from "zod";

export const MIN_PAYOUT = 1000;

export const payoutSchema = z.object({
  eventSlug: z.string().min(1, "Choose an event"),
  accountId: z.uuid({ error: "Choose a bank account" }),
});
