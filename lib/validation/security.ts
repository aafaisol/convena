import { z } from "zod";

import { passwordRules } from "./organizer";

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: z
      .string()
      .min(1, "Enter a new password")
      .max(72, "Use 72 characters or fewer")
      .refine((v) => passwordRules.every((r) => r.test(v)), "Your new password needs to meet every requirement below"),
    confirm: z.string().min(1, "Confirm your new password"),
  })
  .superRefine((d, ctx) => {
    if (d.next && d.current && d.next === d.current) ctx.addIssue({ code: "custom", path: ["next"], message: "Choose a password you haven't used here before" });
    if (d.confirm && d.next !== d.confirm) ctx.addIssue({ code: "custom", path: ["confirm"], message: "The passwords don't match" });
  });

export const DELETE_PHRASE = "DELETE";
