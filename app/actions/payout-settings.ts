"use server";

import { organizer } from "@/lib/dashboard-data";
import { bankAccountSchema, payoutSettingsSchema } from "@/lib/validation/bank";

export type AddBankResult =
  | { ok: true; holder: string; verified: boolean }
  | { ok: false; errors: Record<string, string> };

export async function addBankAccount(input: unknown): Promise<AddBankResult> {
  const parsed = bankAccountSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }

  // TODO(convena): replace this stub.
  // 1. Get the signed-in organizer from Supabase Auth.
  // 2. Resolve the account with Paystack (GET /bank/resolve?account_number=…&bank_code=…).
  //    If it fails, return { number: "We couldn't find that account" }.
  // 3. Check the resolved name matches the organization or the organizer's name before marking it verified.
  // 4. Reject a number the organizer has already saved, then insert the bank_accounts row.
  // Right now nothing is saved, and the holder name is a placeholder.

  return { ok: true, holder: organizer.name, verified: false };
}

export type SavePayoutSettingsResult = { ok: true } | { ok: false; errors: Record<string, string> };

export async function savePayoutSettings(input: unknown): Promise<SavePayoutSettingsResult> {
  const parsed = payoutSettingsSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }

  // TODO(convena): replace this stub.
  // 1. Get the signed-in organizer from Supabase Auth.
  // 2. Save the minimum amount and schedule on the organization.
  // 3. Make the payout request form use the saved minimum.
  // 4. Run the weekly and monthly schedules from a scheduled job.
  // Right now nothing is saved.

  return { ok: true };
}
