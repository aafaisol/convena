import { z } from "zod";

import { REFUND_METHODS, REFUND_WINDOWS, SESSION_TIMEOUTS, type PaymentSettings } from "@/lib/admin-payments-data";
import { CURRENCIES } from "@/lib/preferences-config";
import type { FieldErrors } from "@/lib/validation/organizer";

export const MIN_PRICE_FLOOR = 100;
export const MAX_PRICE_CEILING = 50_000_000;

const oneOf = <T extends readonly { value: string }[]>(list: T) => z.enum(list.map((i) => i.value) as [T[number]["value"], ...T[number]["value"][]]);
const naira = (empty: string) => z.string().trim().min(1, empty).regex(/^\d+$/, "Use numbers only");

export const paymentSettingsSchema = z
  .object({
    gateways: z.array(z.object({ id: z.string(), name: z.string(), description: z.string(), active: z.boolean(), isDefault: z.boolean() })),
    acceptCards: z.boolean(),
    acceptBankTransfers: z.boolean(),
    acceptUssd: z.boolean(),
    acceptInternational: z.boolean(),
    currency: oneOf(CURRENCIES),
    sessionTimeout: oneOf(SESSION_TIMEOUTS),
    minTicketPrice: naira("Enter the minimum ticket price").refine((v) => Number(v) >= MIN_PRICE_FLOOR, "The minimum must be at least ₦100"),
    maxTicketPrice: naira("Enter the maximum ticket price").refine((v) => Number(v) <= MAX_PRICE_CEILING, "The maximum can't be more than ₦50,000,000"),
    refundsEnabled: z.boolean(),
    refundWindow: oneOf(REFUND_WINDOWS),
    refundMethod: oneOf(REFUND_METHODS),
  })
  .superRefine((d, ctx) => {
    const add = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    const active = d.gateways.filter((g) => g.active);
    if (active.length === 0) add("gateways", "Keep at least one payment gateway active");
    else if (!active.some((g) => g.isDefault)) add("gateways", "The default gateway must be active. Make another gateway the default first");
    if (!d.acceptCards && !d.acceptBankTransfers && !d.acceptUssd && !d.acceptInternational) add("methods", "Accept at least one payment method");
    if (Number(d.maxTicketPrice) <= Number(d.minTicketPrice)) add("maxTicketPrice", "The maximum must be more than the minimum");
  });

export function validatePaymentSettings(v: PaymentSettings): FieldErrors {
  const errors: FieldErrors = {};
  const r = paymentSettingsSchema.safeParse(v);
  if (!r.success) for (const i of r.error.issues) errors[String(i.path[0] ?? "form")] ??= i.message;
  return errors;
}
