"use server";

import { settingsSchema } from "@/lib/validation/settings";
import type { FieldErrors } from "@/lib/validation/organizer";

export type SaveSettingsResult = { ok: true } | { ok: false; errors: FieldErrors };

export async function saveSettings(input: unknown): Promise<SaveSettingsResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    const errors: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }

  // TODO(convena): replace this stub.
  // 1. Get the signed-in organizer from Supabase Auth.
  // 2. Check the organization handle is not taken by another organization (return { handle: "That handle is taken" }).
  // 3. Update the profile and organization rows.
  // 4. If the email changed, ask Supabase Auth to confirm the new address instead of switching it straight away.
  // 5. Profile photo and logo are chosen in the browser but not sent here yet; upload them to Supabase Storage.
  // Right now nothing is saved.

  return { ok: true };
}
