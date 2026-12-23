import { z } from "zod";

export const LOGIN_ROLES = ["organizer", "attendee"] as const;
export type LoginRole = (typeof LOGIN_ROLES)[number];

export const loginSchema = z.object({
  role: z.enum(LOGIN_ROLES),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter your email address")
    .email("Enter a valid email address")
    .max(254, "Use 254 characters or fewer"),
  // Login only checks that a password was typed. The strength rules apply at sign-up.
  password: z
    .string()
    .min(1, "Enter your password")
    .max(72, "Use 72 characters or fewer"),
});

export type LoginErrors = Partial<Record<"email" | "password", string>>;

export function validateLogin(values: { role: string; email: string; password: string }): LoginErrors {
  const result = loginSchema.safeParse(values);
  if (result.success) return {};
  const errors: LoginErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if ((key === "email" || key === "password") && !errors[key]) {
      errors[key] = issue.message;
    }
  }
  return errors;
}
