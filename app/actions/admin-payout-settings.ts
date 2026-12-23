"use server";

import { payoutConfigSchema, platformBankSchema } from "@/lib/validation/admin-payout-settings";
import type { FieldErrors } from "@/lib/validation/organizer";

export type SaveResult = { ok: true } | { ok: false; errors: FieldErrors };

function failure(error: { issues: { path: PropertyKey[]; message: string }[] }): SaveResult {
  const errors: FieldErrors = {};
  for (const issue of error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return { ok: false, errors };
}

export async function savePayoutConfig(input: unknown): Promise<SaveResult> {
  const parsed = payoutConfigSchema.safeParse(input);
  if (!parsed.success) return failure(parsed.error);

  // TODO(convena): replace this stub.
  // 1. Check the caller is a signed-in admin on the server. Return { form: "Not allowed" } if not.
  // 2. Save on the platform_settings row and write an audit log entry (who changed what, old and new values).
  // 3. Use these values where payouts are made: the minimum amount when an organizer requests a payout,
  //    "allowRequests" to show or hide the Request payout button, "autoApprove" to skip the Pending step,
  //    the schedule to run the settlement job, and "notifyOrganizer" to send the Resend payout email.
  // Right now nothing is saved.
  return { ok: true };
}

export async function savePlatformBank(input: unknown): Promise<SaveResult> {
  const parsed = platformBankSchema.safeParse(input);
  if (!parsed.success) return failure(parsed.error);

  // TODO(convena): replace this stub.
  // 1. Check the caller is a signed-in admin (consider asking for their password or a 2FA code again for bank changes).
  // 2. Resolve the account with Paystack (GET /bank/resolve) and compare the returned name with the one typed here.
  //    Save the account as unverified until that matches, then mark it verified.
  // 3. Write an audit log entry and email the other admins that the platform bank account changed.
  // Right now nothing is saved.
  return { ok: true };
}

export async function setOrganizerAccountStatus(input: { id: string; status: "Verified" | "Pending" | "Rejected" }): Promise<SaveResult> {
  void input;
  // TODO(convena): replace this stub. Check the caller is an admin, update organizer_bank_accounts (status and verified_on),
  // write an audit log entry and email the organizer. Verified should also mean the account name was resolved with Paystack.
  return { ok: true };
}
