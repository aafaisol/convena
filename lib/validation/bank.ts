import { z } from "zod";

import { MIN_PAYOUT } from "./payout";

/**
 * PLACEHOLDER list of Nigerian banks.
 * TODO(convena): load the real list from Paystack (GET /bank?country=nigeria) and keep each bank's code.
 */
export const BANKS = [
  "Access Bank",
  "Ecobank",
  "Fidelity Bank",
  "First Bank of Nigeria",
  "FCMB",
  "GTBank",
  "Kuda Bank",
  "Moniepoint",
  "OPay",
  "PalmPay",
  "Polaris Bank",
  "Stanbic IBTC",
  "Sterling Bank",
  "UBA",
  "Union Bank",
  "Wema Bank",
  "Zenith Bank",
] as const;

export const bankAccountSchema = z.object({
  bank: z.enum(BANKS, { error: "Choose a bank" }),
  number: z.string().regex(/^\d{10}$/, "Account numbers have 10 digits"),
});

export const MAX_MIN_PAYOUT = 10_000_000;

export const SCHEDULES = [
  { value: "manual", label: "Manual (Request when ready)" },
  { value: "weekly", label: "Weekly (Every Monday)" },
  { value: "monthly", label: "Monthly (1st of the month)" },
] as const;

export type Schedule = (typeof SCHEDULES)[number]["value"];

export const payoutSettingsSchema = z.object({
  minAmount: z
    .number({ error: "Enter an amount" })
    .int("Enter a whole number of naira")
    .min(MIN_PAYOUT, "The minimum can't be lower than ₦1,000")
    .max(MAX_MIN_PAYOUT, "The minimum can't be higher than ₦10,000,000"),
  schedule: z.enum(["manual", "weekly", "monthly"], { error: "Choose a schedule" }),
});
