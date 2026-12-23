"use server";

import { preferencesSchema } from "@/lib/validation/preferences";

export type SavePreferencesResult = { ok: true } | { ok: false; message: string };

export async function savePreferences(input: unknown): Promise<SavePreferencesResult> {
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "We couldn't read those preferences. Refresh the page and try again." };

  // TODO(convena): replace this stub.
  // 1. Get the signed-in organizer from Supabase Auth.
  // 2. Save the preferences on the organization (one row per organizer).
  // 3. Theme: the dashboard has no dark theme yet, so only "light" has any effect.
  // 4. Timezone, date format, time format and currency should be read by every page that shows dates or money, instead of the fixed values used now.
  // 5. Currency: check each currency against what Paystack can settle for this organizer before accepting it.
  // 6. The three "default event" options should pre-fill the create-event form.
  // Right now nothing is saved.
  return { ok: true };
}
