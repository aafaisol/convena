import { z } from "zod";

import { LOGIN_LIMITS, SESSION_TIMEOUTS, type SecuritySettings } from "@/lib/admin-security-data";
import type { FieldErrors } from "@/lib/validation/organizer";

const oneOf = <T extends readonly { value: string }[]>(list: T) => z.enum(list.map((i) => i.value) as [T[number]["value"], ...T[number]["value"][]]);

/** IPv4, or IPv4 with a /0 to /32 range. */
export function ipProblem(line: string): string | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/.exec(line);
  if (!m || m.slice(1, 5).some((o) => Number(o) > 255) || (m[5] !== undefined && Number(m[5]) > 32)) return `"${line}" isn't a valid IPv4 address or range`;
  return null;
}

export const securitySchema = z
  .object({
    twoFactor: z.boolean(),
    strongPasswords: z.boolean(),
    sessionTimeout: oneOf(SESSION_TIMEOUTS),
    loginLimit: oneOf(LOGIN_LIMITS),
    ipWhitelisting: z.boolean(),
    allowedIps: z.string().max(5000),
    activityAlerts: z.boolean(),
    dataEncryption: z.boolean(),
  })
  .superRefine((d, ctx) => {
    if (!d.ipWhitelisting) return;
    const lines = d.allowedIps.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return ctx.addIssue({ code: "custom", path: ["allowedIps"], message: "Add at least one IP address, or everyone (including you) would be locked out" });
    if (lines.length > 50) return ctx.addIssue({ code: "custom", path: ["allowedIps"], message: "Use 50 addresses or fewer" });
    for (const l of lines) {
      const problem = ipProblem(l);
      if (problem) return ctx.addIssue({ code: "custom", path: ["allowedIps"], message: problem });
    }
  });

export function validateSecurity(v: SecuritySettings): FieldErrors {
  const errors: FieldErrors = {};
  const r = securitySchema.safeParse(v);
  if (!r.success) for (const i of r.error.issues) errors[String(i.path[0] ?? "form")] ??= i.message;
  return errors;
}
