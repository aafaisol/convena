import { z } from "zod";

import { CURRENCIES, DATE_FORMATS, TIMEZONES } from "@/lib/preferences-config";
import { COUNTRY_CODES, normalizePhone, type FieldErrors } from "@/lib/validation/organizer";

export const TAGLINE_MAX = 100;

const oneOf = <T extends readonly { value: string }[]>(list: T) => z.enum(list.map((i) => i.value) as [T[number]["value"], ...T[number]["value"][]]);

/** Support phone is optional, but if it's there it has to look like a phone number. */
function phoneProblem(countryCode: string, phone: string): string | null {
  const digits = normalizePhone(phone);
  if (!digits) return null;
  if (countryCode === "+234") return /^[789]\d{9}$/.test(digits) ? null : "Enter a valid Nigerian number, like 803 456 7890";
  return digits.length >= 6 && digits.length <= 14 ? null : "Enter a valid phone number";
}

export const generalSettingsSchema = z
  .object({
    platformName: z.string().trim().min(1, "Enter the platform name").min(2, "Enter at least 2 characters").max(60, "Use 60 characters or fewer"),
    tagline: z.string().trim().max(TAGLINE_MAX, `Use ${TAGLINE_MAX} characters or fewer`),
    supportEmail: z.union([z.literal(""), z.string().trim().toLowerCase().email("Enter a valid email address").max(254, "Use 254 characters or fewer")]),
    countryCode: z.enum(COUNTRY_CODES.map((c) => c.code) as [string, ...string[]], { error: "Choose a country code" }),
    supportPhone: z.string().trim(),
    currency: oneOf(CURRENCIES),
    timezone: oneOf(TIMEZONES),
    dateFormat: oneOf(DATE_FORMATS),
    allowRegistration: z.boolean(),
    allowEventCreation: z.boolean(),
    requireVerification: z.boolean(),
  })
  .superRefine((data, ctx) => {
    const message = phoneProblem(data.countryCode, data.supportPhone);
    if (message) ctx.addIssue({ code: "custom", path: ["supportPhone"], message });
  });

export type GeneralSettingsValues = z.input<typeof generalSettingsSchema>;

export function validateGeneralSettings(values: GeneralSettingsValues): FieldErrors {
  const result = generalSettingsSchema.safeParse(values);
  if (result.success) return {};
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

const extension = (file: File) => file.name.split(".").pop()?.toLowerCase() ?? "";

/** The logo: PNG, SVG, JPG or WebP under 2 MB. (512 x 512 or larger is recommended, not enforced.) */
export function checkLogo(file: File): string | null {
  const ok = ["image/png", "image/svg+xml", "image/jpeg", "image/webp"].includes(file.type) || ["png", "svg", "jpg", "jpeg", "webp"].includes(extension(file));
  if (!ok) return "Use a PNG, SVG, JPG or WebP image";
  if (file.size > 2 * 1024 * 1024) return "Use an image under 2 MB";
  return null;
}

/** The favicon: PNG or ICO under 512 KB. Browsers don't always label .ico files, so the extension counts too. */
export function checkFavicon(file: File): string | null {
  const ok = ["image/png", "image/x-icon", "image/vnd.microsoft.icon"].includes(file.type) || ["png", "ico"].includes(extension(file));
  if (!ok) return "Use a PNG or ICO file";
  if (file.size > 512 * 1024) return "Use a file under 512 KB";
  return null;
}
