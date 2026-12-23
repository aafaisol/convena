import { z } from "zod";

/* ---------- Options ---------- */

export const COUNTRY_CODES = [
  { code: "+234", label: "Nigeria" },
  { code: "+233", label: "Ghana" },
  { code: "+254", label: "Kenya" },
  { code: "+27", label: "South Africa" },
  { code: "+1", label: "United States / Canada" },
  { code: "+44", label: "United Kingdom" },
] as const;

export const ORGANIZATION_TYPES = [
  { value: "business", label: "Company or business" },
  { value: "faith", label: "Church, mosque or faith group" },
  { value: "school", label: "School or university" },
  { value: "community", label: "Community group or club" },
  { value: "nonprofit", label: "NGO or non-profit" },
  { value: "individual", label: "Individual organizer" },
  { value: "other", label: "Other" },
] as const;

export const STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu",
  "Federal Capital Territory", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano",
  "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun",
  "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe",
  "Zamfara", "Outside Nigeria",
] as const;

export const passwordRules = [
  { id: "length", label: "At least 8 characters", test: (v: string) => v.length >= 8 },
  { id: "upper", label: "One uppercase letter", test: (v: string) => /[A-Z]/.test(v) },
  { id: "number", label: "One number", test: (v: string) => /\d/.test(v) },
] as const;

/* ---------- Helpers ---------- */

const oneOf = (values: readonly string[], message: string) =>
  z
    .string()
    .min(1, message)
    .refine((v) => values.includes(v), message);

export function normalizePhone(phone: string) {
  return phone.replace(/\D/g, "").replace(/^0+/, "");
}

export function validatePhone(countryCode: string, phone: string): string | null {
  const digits = normalizePhone(phone);
  if (!digits) return "Enter your phone number";
  if (countryCode === "+234") {
    return /^[789]\d{9}$/.test(digits)
      ? null
      : "Enter a valid Nigerian number, like 801 234 5678";
  }
  return digits.length >= 6 && digits.length <= 14
    ? null
    : "Enter a valid phone number";
}

export function normalizeWebsite(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function isValidWebsite(value: string) {
  try {
    const url = new URL(normalizeWebsite(value));
    return url.hostname.includes(".");
  } catch {
    return false;
  }
}

/* ---------- Schemas ---------- */

export const accountFields = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Enter your full name")
    .max(100, "Use 100 characters or fewer")
    .refine((v) => /\S+\s+\S+/.test(v), "Enter your first and last name"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter your email address")
    .email("Enter a valid email address")
    .max(254, "Use 254 characters or fewer"),
  countryCode: oneOf(
    COUNTRY_CODES.map((c) => c.code),
    "Choose a country code",
  ),
  phone: z.string().trim(),
  password: z
    .string()
    .min(1, "Create a password")
    .max(72, "Use 72 characters or fewer")
    .refine(
      (v) => passwordRules.every((r) => r.test(v)),
      "Your password needs to meet every requirement below",
    ),
});

/** Full account schema for the server: base fields plus the phone check. */
export const accountSchema = accountFields.superRefine((data, ctx) => {
  const message = validatePhone(data.countryCode, data.phone);
  if (message) ctx.addIssue({ code: "custom", path: ["phone"], message });
});

export const organizationSchema = z.object({
  orgName: z
    .string()
    .trim()
    .min(1, "Enter your organization's name")
    .min(2, "Enter at least 2 characters")
    .max(120, "Use 120 characters or fewer"),
  orgType: oneOf(
    ORGANIZATION_TYPES.map((t) => t.value),
    "Choose an organization type",
  ),
  city: z
    .string()
    .trim()
    .min(1, "Enter your city")
    .max(80, "Use 80 characters or fewer"),
  state: oneOf(STATES, "Choose your state"),
  website: z
    .string()
    .trim()
    .max(200, "Use 200 characters or fewer")
    .refine(
      (v) => v === "" || isValidWebsite(v),
      "Enter a valid link, like instagram.com/yourpage",
    ),
});

export const verificationSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

/* ---------- Client-side step validation ---------- */

export type AccountValues = {
  fullName: string;
  email: string;
  countryCode: string;
  phone: string;
  password: string;
};

export type OrganizationValues = {
  orgName: string;
  orgType: string;
  city: string;
  state: string;
  website: string;
};

export type FieldErrors = Record<string, string>;

function collect(issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>) {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function validateAccount(values: AccountValues): FieldErrors {
  const result = accountFields.safeParse(values);
  const errors = result.success ? {} : collect(result.error.issues);
  const phone = validatePhone(values.countryCode, values.phone);
  if (phone && !errors.phone) errors.phone = phone;
  return errors;
}

export function validateOrganization(values: OrganizationValues): FieldErrors {
  const result = organizationSchema.safeParse(values);
  return result.success ? {} : collect(result.error.issues);
}
