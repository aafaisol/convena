"use server";

import { z } from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  accountSchema,
  normalizePhone,
  normalizeWebsite,
  organizationSchema,
  verificationSchema,
} from "@/lib/validation/organizer";

export type ActionResult = { ok: true } | { ok: false; message: string };

const signupSchema = z.object({ account: accountSchema, organization: organizationSchema });
const registrationSchema = signupSchema.extend({ verification: verificationSchema });

/**
 * Creates the (unconfirmed) account and has Supabase email a 6-digit code.
 * Also used by "Resend code": an unconfirmed earlier attempt is replaced.
 */
export async function requestEmailCode(input: unknown): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Some details are missing or invalid. Go back and check them." };
  const { account, organization } = parsed.data;

  const supabase = await createClient();

  // Already registered? profiles rows exist for every auth user (a trigger makes them), so look there with the service role.
  const admin = createAdminClient();
  const { data: existing } = await admin.from("profiles").select("id").eq("email", account.email).maybeSingle();
  if (existing) {
    const { data: user } = await admin.auth.admin.getUserById(existing.id);
    if (user.user?.email_confirmed_at) {
      return { ok: false, message: "An account with this email already exists. Log in instead." };
    }
    // Never confirmed: drop the half-finished sign-up so the details just entered (and a new code) replace it.
    await admin.auth.admin.deleteUser(existing.id);
  }

  const { data, error } = await supabase.auth.signUp({
    email: account.email,
    password: account.password,
    options: {
      data: {
        account_type: "organizer",
        full_name: account.fullName,
        phone: `${account.countryCode}${normalizePhone(account.phone)}`,
        org_name: organization.orgName,
        org_type: organization.orgType,
        city: organization.city,
        state: organization.state,
        website: organization.website ? normalizeWebsite(organization.website) : "",
      },
    },
  });
  if (error) return { ok: false, message: sendErrorMessage(error) };
  // With "Confirm email" on, Supabase hides duplicates by returning a user with no identities.
  if (data.user && data.user.identities?.length === 0) {
    return { ok: false, message: "An account with this email already exists. Log in instead." };
  }
  return { ok: true };
}

function sendErrorMessage(error: { code?: string; message?: string; status?: number }) {
  // Always logged on the server so the real reason shows in the terminal / host logs.
  console.error("[signup] supabase auth error:", { code: error.code, status: error.status, message: error.message });
  const code = error.code;
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit") {
    return "Too many codes were requested. Wait a minute and try again.";
  }
  if (code === "weak_password") return "Choose a stronger password.";
  if (code === "signup_disabled") return "Sign-ups are turned off right now.";
  const base = "We couldn't send the code. Check your email address and try again.";
  // While developing, show the reason on screen too. Never in production.
  return process.env.NODE_ENV === "production" ? base : `${base} (${error.message ?? code ?? "unknown error"})`;
}

/** Checks the code. On success Supabase confirms the email and starts the session. */
export async function registerOrganizer(input: unknown): Promise<ActionResult> {
  const parsed = registrationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Some details are missing or invalid. Go back and check them." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: parsed.data.account.email,
    token: parsed.data.verification.code,
    type: "signup",
  });
  if (error || !data.user) {
    return { ok: false, message: "That code is wrong or has expired. Check it or request a new one." };
  }
  return { ok: true };
}
