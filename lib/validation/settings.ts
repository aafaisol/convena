import { z } from "zod";

import { COUNTRY_CODES, validatePhone, type FieldErrors } from "@/lib/validation/organizer";

export const ROLES = ["Event Organizer", "Event Manager", "Marketing Lead", "Finance"] as const;
export const DESCRIPTION_MAX = 250;
export const HANDLE_PREFIX = "convena.ng/";

export const settingsSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, "Enter your full name")
      .max(100, "Use 100 characters or fewer")
      .refine((v) => /\S+\s+\S+/.test(v), "Enter your first and last name"),
    email: z.string().trim().toLowerCase().min(1, "Enter your email address").email("Enter a valid email address").max(254, "Use 254 characters or fewer"),
    countryCode: z.enum(COUNTRY_CODES.map((c) => c.code) as [string, ...string[]], { error: "Choose a country code" }),
    phone: z.string().trim(),
    role: z.enum(ROLES, { error: "Choose a role" }),
    orgName: z.string().trim().min(1, "Enter your organization's name").min(2, "Enter at least 2 characters").max(120, "Use 120 characters or fewer"),
    handle: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, "Choose a handle")
      .min(3, "Use at least 3 characters")
      .max(30, "Use 30 characters or fewer")
      .regex(/^[a-z0-9][a-z0-9_-]*$/, "Use only letters, numbers, hyphens and underscores, starting with a letter or number"),
    description: z.string().trim().max(DESCRIPTION_MAX, `Use ${DESCRIPTION_MAX} characters or fewer`),
    showOnEventPages: z.boolean(),
  })
  .superRefine((data, ctx) => {
    const message = validatePhone(data.countryCode, data.phone);
    if (message) ctx.addIssue({ code: "custom", path: ["phone"], message });
  });

export type SettingsValues = z.input<typeof settingsSchema>;

export function validateSettings(values: SettingsValues): FieldErrors {
  const result = settingsSchema.safeParse(values);
  if (result.success) return {};
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

export function checkImage(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return "Use a JPG, PNG or WebP image";
  if (file.size > IMAGE_MAX_BYTES) return "Use an image under 2 MB";
  return null;
}
