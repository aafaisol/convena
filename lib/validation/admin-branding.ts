import { z } from "zod";

import { BRAND_FONTS } from "@/lib/admin-branding-config";
import { TAGLINE_MAX } from "@/lib/validation/admin-settings";
import type { FieldErrors } from "@/lib/validation/organizer";

export const HEX = /^#[0-9a-fA-F]{6}$/;
const color = (name: string) => z.string().trim().regex(HEX, `Enter ${name} as a hex code, like #6A00CC`);

export const brandingSchema = z.object({
  platformName: z.string().trim().min(1, "Enter the platform name").min(2, "Enter at least 2 characters").max(60, "Use 60 characters or fewer"),
  tagline: z.string().trim().max(TAGLINE_MAX, `Use ${TAGLINE_MAX} characters or fewer`),
  primary: color("the primary color"),
  secondary: color("the secondary color"),
  accent: color("the accent color"),
  background: color("the background color"),
  fontFamily: z.enum(BRAND_FONTS.map((f) => f.value) as [string, ...string[]], { error: "Choose a font" }),
  hasLogo: z.boolean().refine((v) => v, "Add a platform logo"),
});

export type BrandingValues = z.input<typeof brandingSchema>;

export function validateBranding(values: BrandingValues): FieldErrors {
  const result = brandingSchema.safeParse(values);
  if (result.success) return {};
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}
