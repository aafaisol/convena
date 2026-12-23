import { createClient } from "@supabase/supabase-js";

/** Cookie-less anon client for public data. Safe inside 'use cache' functions because it never reads the request. */
export function createPublicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
