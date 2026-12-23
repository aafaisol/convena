"use server";

import { securitySchema } from "@/lib/validation/admin-security";
import type { FieldErrors } from "@/lib/validation/organizer";

export type SaveSecurityResult = { ok: true } | { ok: false; errors: FieldErrors };

export async function saveSecuritySettings(input: unknown): Promise<SaveSecurityResult> {
  const parsed = securitySchema.safeParse(input);
  if (!parsed.success) {
    const errors: FieldErrors = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
    return { ok: false, errors };
  }

  // TODO(convena): replace this stub.
  // 1. Check the caller is a signed-in admin on the server, and ask them to confirm with their password or a 2FA code again.
  //    Return { form: "Not allowed" } if not. Write an audit log entry (old and new values) and email the other admins.
  // 2. Two-factor and password rules are enforced by Supabase Auth (MFA, password strength) plus a check in the admin layout.
  //    Session timeout and the login attempt limit need server code too (Supabase has its own session settings and rate limits).
  // 3. IP whitelisting must be checked on the server for every /admin request (middleware), and only turned on after the
  //    caller's own IP is on the list, so the person saving can't lock themselves out.
  // 4. "Data Encryption" is not really a switch: encryption at rest and in transit is on for the whole stack (Supabase, Vercel).
  //    Show it as a status, or remove it, once the real checks exist.
  // Right now nothing is saved.
  return { ok: true };
}

export async function revokeSession(input: { id: string }): Promise<{ ok: true }> {
  void input;
  // TODO(convena): check the caller is an admin, then sign that session out (Supabase Auth admin API) and write an audit log entry.
  return { ok: true };
}

export async function revokeOtherSessions(): Promise<{ ok: true }> {
  // TODO(convena): check the caller is an admin, then sign out every session except the current one and write an audit log entry.
  return { ok: true };
}
