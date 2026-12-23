"use server";

import { brandingSchema } from "@/lib/validation/admin-branding";
import type { FieldErrors } from "@/lib/validation/organizer";

export type SaveBrandingResult = { ok: true } | { ok: false; errors: FieldErrors };

export async function saveBranding(input: unknown): Promise<SaveBrandingResult> {
  const parsed = brandingSchema.safeParse(input);
  if (!parsed.success) {
    const errors: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }

  // TODO(convena): replace this stub.
  // 1. Check the caller is a signed-in admin on the server. Return { form: "Not allowed" } if not.
  // 2. Save on the same platform_settings row as General (platform name and tagline are the same two fields), plus colors and font. Write an audit log entry.
  // 3. Logo, favicon, email header and social preview image are chosen in the browser but not sent here yet;
  //    upload them to Supabase Storage and save their URLs (and use the email header in the Resend templates).
  // 4. The colors and font only change the preview. To change the real site, expose them as CSS variables (--brand-primary etc.)
  //    from the root layout, read from platform_settings, and load the chosen font with next/font.
  // 5. Revalidate pages that show the logo, name, tagline or colors.
  // Right now nothing is saved.
  return { ok: true };
}
