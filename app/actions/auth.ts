"use server";

import { getSafeNext } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation/login";

export type LoginResult = { ok: true; redirectTo: string } | { ok: false; message: string };

const BAD_LOGIN = "Incorrect email or password.";

export async function logIn(input: unknown, next?: string | null): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Enter a valid email address and password." };
  const { role, email, password } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    // An unconfirmed email is the one case worth naming, because the person can fix it.
    if (error?.code === "email_not_confirmed") {
      return { ok: false, message: "Confirm your email first. Sign up again to get a new code." };
    }
    return { ok: false, message: BAD_LOGIN };
  }

  const { data: profile } = await supabase.from("profiles").select("role, status").eq("id", data.user.id).maybeSingle();
  if (!profile) {
    await supabase.auth.signOut();
    return { ok: false, message: BAD_LOGIN };
  }
  if (profile.status !== "active") {
    await supabase.auth.signOut();
    return { ok: false, message: "This account is suspended. Contact support." };
  }
  // The tab must match the account, otherwise the same generic message as a wrong password.
  const allowed = role === "organizer" ? profile.role === "organizer" : profile.role === "attendee";
  if (!allowed) {
    await supabase.auth.signOut();
    return {
      ok: false,
      message:
        profile.role === "organizer" || profile.role === "attendee"
          ? `That account is ${profile.role === "organizer" ? "an organizer" : "an attendee"} account. Pick the other tab.`
          : BAD_LOGIN,
    };
  }

  const fallback = role === "organizer" ? "/dashboard" : "/";
  return { ok: true, redirectTo: getSafeNext(next, fallback, role === "organizer" ? ["/dashboard"] : []) };
}
