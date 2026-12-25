import { NextResponse, type NextRequest } from "next/server";

import { RECOVERY_COOKIE, RECOVERY_MAX_AGE } from "@/lib/recovery";
import { createClient } from "@/lib/supabase/server";

/**
 * Where the link in the password reset email lands.
 * Works with both Supabase link styles: `token_hash` (works on any device, recommended) and `code` (same browser only).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const code = searchParams.get("code");

  const supabase = await createClient();
  let ok = false;
  if (tokenHash && type === "recovery") {
    const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
    ok = !error;
    if (error) console.error("[password-reset] verifyOtp failed:", error.code, error.message);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
    if (error) console.error("[password-reset] exchangeCodeForSession failed:", error.code, error.message);
  }

  const res = NextResponse.redirect(new URL(ok ? "/reset-password" : "/reset-password?error=expired", origin));
  if (ok) res.cookies.set(RECOVERY_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: RECOVERY_MAX_AGE });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
