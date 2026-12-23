import { z } from "zod";

export const adminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Enter your email address").email("Enter a valid email address").max(254, "Use 254 characters or fewer"),
  // Sign-in only checks that something was typed. The password rules apply when it is set.
  password: z.string().min(1, "Enter your password").max(72, "Use 72 characters or fewer"),
  remember: z.boolean(),
});

export type AdminLoginErrors = Partial<Record<"email" | "password", string>>;

export function validateAdminLogin(values: { email: string; password: string; remember: boolean }): AdminLoginErrors {
  const result = adminLoginSchema.safeParse(values);
  if (result.success) return {};
  const errors: AdminLoginErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if ((key === "email" || key === "password") && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}
