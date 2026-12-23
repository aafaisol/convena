"use server";

import { paymentSettingsSchema } from "@/lib/validation/admin-payments";
import type { FieldErrors } from "@/lib/validation/organizer";

export type SavePaymentsResult = { ok: true } | { ok: false; errors: FieldErrors };

export async function savePaymentSettings(input: unknown): Promise<SavePaymentsResult> {
  const parsed = paymentSettingsSchema.safeParse(input);
  if (!parsed.success) {
    const errors: FieldErrors = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
    return { ok: false, errors };
  }

  // TODO(convena): replace this stub.
  // 1. Check the caller is a signed-in admin on the server. Return { form: "Not allowed" } if not.
  // 2. Save on platform_settings and payment_gateways, and write an audit log entry (old and new values).
  // 3. Gateway API keys and webhook secrets must live in server environment variables (never in the browser or this form).
  //    "Add Payment Gateway" only registers the gateway here; connecting it also needs its keys and webhook URL set up on the server.
  // 4. Use these rules at checkout: gateways and methods offered, session timeout, min and max ticket price (also when organizers
  //    create ticket types), and the refund window and method when a refund is requested.
  // 5. Revalidate checkout and ticket pages.
  // Right now nothing is saved.
  return { ok: true };
}
