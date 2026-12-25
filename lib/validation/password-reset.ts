import { z } from "zod";

import { passwordRules } from "@/lib/validation/organizer";

export const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Enter your email address").email("Enter a valid email address").max(254, "Use 254 characters or fewer"),
});

export const resetSchema = z
  .object({
    password: z
      .string()
      .min(1, "Create a new password")
      .max(72, "Use 72 characters or fewer")
      .refine((v) => passwordRules.every((r) => r.test(v)), "Your password needs to meet every requirement below"),
    confirm: z.string().min(1, "Type the password again"),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The two passwords don't match" });
