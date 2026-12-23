"use server";

import { generalSettingsSchema } from "@/lib/validation/admin-settings";
import type { FieldErrors } from "@/lib/validation/organizer";

export type SaveGeneralSettingsResult = { ok: true } | { ok: false; errors: FieldErrors };

export async function saveGeneralSettings(input: unknown): Promise<SaveGeneralSettingsResult> {
  const parsed = generalSettingsSchema.safeParse(input);
  if (!parsed.success) {
    const errors: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }

  // TODO(convena): replace this stub.
  // 1. Check the caller is a signed-in admin on the server (never trust the page). Return { form: "Not allowed" } if not.
  // 2. Save these values on the single platform_settings row and write an audit log entry (who changed what).
  // 3. Logo and favicon are chosen in the browser but not sent here yet; upload them to Supabase Storage and save their URLs.
  // 4. "Allow user registration" and "Allow event creation" must be enforced in the sign-up and create-event server actions,
  //    and "Require organizer verification" in the publish-event action. The switches alone change nothing.
  // 5. Currency, timezone and date format should be read by every page that shows money or dates, instead of fixed values.
  // 6. Revalidate pages that show the platform name, tagline, logo and support details.
  // Right now nothing is saved.
  return { ok: true };
}
