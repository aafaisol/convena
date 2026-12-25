"use server";

import { cookies, headers } from "next/headers";

import { RECOVERY_COOKIE } from "@/lib/recovery";
import { createClient } from "@/lib/supabase/server";
import { forgotSchema, resetSchema } from "@/lib/validation/password-reset";

export type ForgotResult = { ok: true } | { ok: false; message: string };

async function siteUrl() {
  const env = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  if (env) return env;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
}

/** Always says "sent" for an unknown email too, so nobody can use this page to find out who has an account. */
export async function requestPasswordReset(input: unknown): Promise<ForgotResult> {
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Enter a valid email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: `${await siteUrl()}/auth/confirm` });
  if (error) {
    console.error("[password-reset] resetPasswordForEmail failed:", { code: error.code, status: error.status, message: error.message });
    if (error.code === "over_email_send_rate_limit" || error.status === 429) return { ok: false, message: "Please wait a minute before asking for another link." };
    return { ok: false, message: "We couldn't send the email right now. Try again in a few minutes." };
  }
  return { ok: true };
}

export type ResetResult = { ok: true } | { ok: false; message: string; field?: "password" | "confirm"; expired?: boolean };

export async function updatePassword(input: unknown): Promise<ResetResult> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: issue?.message ?? "Check your password and try again.", field: issue?.path[0] === "confirm" ? "confirm" : "password" };
  }

  const jar = await cookies();
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user || jar.get(RECOVERY_COOKIE)?.value !== "1") return { ok: false, expired: true, message: "This reset link has expired. Ask for a new one." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("[password-reset] updateUser failed:", { code: error.code, message: error.message });
    if (error.code === "same_password") return { ok: false, field: "password", message: "Choose a password you haven't used before." };
    if (error.code === "weak_password") return { ok: false, field: "password", message: "That password is too easy to guess. Try a longer one." };
    return { ok: false, message: "We couldn't update your password. Try again." };
  }

  // Everything signed in with the old password is logged out, including this browser. They log in fresh.
  await supabase.auth.signOut({ scope: "global" });
  jar.delete(RECOVERY_COOKIE);
  return { ok: true };
}
