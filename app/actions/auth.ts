"use server";

import { getSafeNext } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation/login";

export type LoginResult = { ok: true; redirectTo: string } | { ok: false; message: string };

const BAD_LOGIN = "Incorrect email or password.";

export async function logIn(input: unknown, next?: string | null): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Enter a valid email address and password." };
  const { email, password } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    console.error("[login] signInWithPassword failed:", { code: error?.code, message: error?.message });
    // An unconfirmed email is the one case worth naming, because the person can fix it.
    if (error?.code === "email_not_confirmed") {
      return { ok: false, message: "Confirm your email first. Sign up again to get a new code." };
    }
    return { ok: false, message: BAD_LOGIN };
  }

  const { data: profile, error: profileError } = await supabase.from("profiles").select("role, status").eq("id", data.user.id).maybeSingle();
  if (!profile) {
    console.error("[login] signed in but no profile row was readable:", { userId: data.user.id, error: profileError?.message });
    await supabase.auth.signOut();
    return { ok: false, message: process.env.NODE_ENV === "production" ? BAD_LOGIN : `${BAD_LOGIN} (signed in, but no profile row could be read: ${profileError?.message ?? "no row"})` };
  }
  if (profile.status !== "active") {
    await supabase.auth.signOut();
    return { ok: false, message: "This account is suspended. Contact support." };
  }
  // Public sign-in is for organizers only. Attendees don't have accounts: their tickets come by email.
  if (profile.role !== "organizer") {
    await supabase.auth.signOut();
    return { ok: false, message: profile.role === "attendee" ? "Accounts are for event organizers. Attendees don't need one, your tickets are sent to your email." : BAD_LOGIN };
  }

  return { ok: true, redirectTo: getSafeNext(next, "/dashboard", ["/dashboard"]) };
}
