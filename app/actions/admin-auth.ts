"use server";

import { createClient } from "@/lib/supabase/server";
import { adminLoginSchema } from "@/lib/validation/admin-login";

export type AdminLoginResult = { ok: true; redirectTo: string } | { ok: false; message: string };

const BAD_LOGIN = "Incorrect email or password.";

export async function adminLogIn(input: unknown): Promise<AdminLoginResult> {
  const parsed = adminLoginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Enter a valid email address and password." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error || !data.user) return { ok: false, message: BAD_LOGIN };

  // The role comes from the profiles table, which a user cannot change themselves. Same message as a wrong password so we don't reveal accounts.
  const { data: profile } = await supabase.from("profiles").select("role, status").eq("id", data.user.id).maybeSingle();
  if (!profile || profile.role !== "admin" || profile.status !== "active") {
    await supabase.auth.signOut();
    return { ok: false, message: BAD_LOGIN };
  }

  // TODO(convena): rate-limit by IP/email, require a second factor, write attempts to audit_logs.
  // "Remember me" isn't applied yet: the session length is set in Supabase > Authentication > Sessions.
  return { ok: true, redirectTo: "/admin" };
}
