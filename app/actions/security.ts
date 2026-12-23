"use server";

import { changePasswordSchema, DELETE_PHRASE } from "@/lib/validation/security";

export type ChangePasswordResult = { ok: true } | { ok: false; errors: Record<string, string> };

export async function changePassword(input: unknown): Promise<ChangePasswordResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }

  // TODO(convena): replace this stub.
  // 1. Get the signed-in organizer from Supabase Auth.
  // 2. Check the current password (re-authenticate with signInWithPassword). If wrong, return { current: "That password isn't right" }.
  // 3. Call supabase.auth.updateUser({ password }). Rate-limit this action.
  // 4. Sign out the other sessions and email the organizer that the password changed.
  // Right now nothing is changed.
  return { ok: true };
}

export type SimpleResult = { ok: true } | { ok: false; message: string };

export async function setTwoFactor(enabled: boolean): Promise<SimpleResult> {
  // TODO(convena): use Supabase MFA. Turning it on needs enrolment (mfa.enroll, show the QR code, then mfa.verify).
  // Turning it off should ask for a current code. Right now nothing is saved.
  void enabled;
  return { ok: true };
}

export async function setLoginAlerts(enabled: boolean): Promise<SimpleResult> {
  // TODO(convena): save the preference, then email the organizer on each sign-in from a new device. Right now nothing is saved.
  void enabled;
  return { ok: true };
}

export async function signOutSession(sessionId: string): Promise<SimpleResult> {
  // TODO(convena): revoke that session in Supabase Auth. Never revoke the caller's own session here. Right now nothing is revoked.
  void sessionId;
  return { ok: true };
}

export async function requestDataExport(): Promise<SimpleResult> {
  // TODO(convena): queue a job that gathers the organizer's profile, events, orders and payouts, then emails a download link. Right now nothing is queued.
  return { ok: true };
}

export async function deleteAccount(confirmation: string): Promise<SimpleResult> {
  if (confirmation !== DELETE_PHRASE) return { ok: false, message: `Type ${DELETE_PHRASE} to confirm` };
  // TODO(convena): replace this stub.
  // 1. Re-authenticate the organizer, and block deletion while they have upcoming events with sold tickets or a pending payout.
  // 2. Schedule deletion with a grace period, sign out every session and email a way to undo it.
  // Right now nothing is deleted.
  return { ok: true };
}
