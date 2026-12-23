import { z } from "zod";

import { NIGERIAN_BANKS, PAYOUT_METHODS, PAYOUT_SCHEDULES, PROCESSING_TIMES } from "@/lib/admin-payout-settings-data";
import type { FieldErrors } from "@/lib/validation/organizer";

export const MIN_PAYOUT_FLOOR = 1_000;
export const MIN_PAYOUT_CEILING = 1_000_000;

const oneOf = <T extends readonly { value: string }[]>(list: T) => z.enum(list.map((i) => i.value) as [T[number]["value"], ...T[number]["value"][]]);

export const payoutConfigSchema = z
  .object({
    method: oneOf(PAYOUT_METHODS),
    schedule: oneOf(PAYOUT_SCHEDULES),
    minimumAmount: z
      .string()
      .trim()
      .min(1, "Enter the minimum payout amount")
      .regex(/^\d+$/, "Use numbers only, like 5000")
      .refine((v) => Number(v) >= MIN_PAYOUT_FLOOR, "The minimum must be at least ₦1,000")
      .refine((v) => Number(v) <= MIN_PAYOUT_CEILING, "The minimum can't be more than ₦1,000,000"),
    processingTime: oneOf(PROCESSING_TIMES),
    allowRequests: z.boolean(),
    autoApprove: z.boolean(),
    notifyOrganizer: z.boolean(),
  })
  .superRefine((d, ctx) => {
    if (d.autoApprove && !d.allowRequests) ctx.addIssue({ code: "custom", path: ["autoApprove"], message: "Turn on organizer payout requests to auto-approve them" });
  });

export type PayoutConfigValues = z.input<typeof payoutConfigSchema>;

export const platformBankSchema = z.object({
  bankName: z.enum(NIGERIAN_BANKS, { error: "Choose a bank" }),
  accountNumber: z
    .string()
    .trim()
    .min(1, "Enter the account number")
    .regex(/^\d{10}$/, "Enter the 10-digit account number"),
  accountName: z.string().trim().min(1, "Enter the account name").min(3, "Enter at least 3 characters").max(80, "Use 80 characters or fewer"),
});

/** bankName is a plain string here because it comes from a <select>; the schema checks it is one of the listed banks. */
export type PlatformBankValues = { bankName: string; accountNumber: string; accountName: string };

function firstErrors(result: { success: boolean; error?: z.ZodError }): FieldErrors {
  const errors: FieldErrors = {};
  if (!result.success && result.error) for (const issue of result.error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}

export const validatePayoutConfig = (v: PayoutConfigValues) => firstErrors(payoutConfigSchema.safeParse(v));
export const validatePlatformBank = (v: PlatformBankValues) => firstErrors(platformBankSchema.safeParse(v));
