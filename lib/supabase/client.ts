import { createBrowserClient } from "@supabase/ssr";

/** Supabase client for the browser (anon key, signed-in user's session). Used for uploads straight to Storage. */
export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
