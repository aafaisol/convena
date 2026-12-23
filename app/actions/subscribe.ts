"use server";

import { createAdminClient } from "@/lib/supabase/admin";

export type SubscribeState = {
  status: "idle" | "success" | "error";
  message: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function subscribe(
  _previous: SubscribeState,
  formData: FormData,
): Promise<SubscribeState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { status: "error", message: "Enter a valid email address." };
  }

  // Table is locked down by RLS, so the insert goes through the service role. A repeat sign-up is treated as success.
  const { error } = await createAdminClient().from("newsletter_subscribers").insert({ email });
  if (error && error.code !== "23505") {
    console.error("[subscribe] insert failed", error.message);
    return { status: "error", message: "We couldn't save that just now. Please try again." };
  }

  return { status: "success", message: "You're on the list. Watch your inbox." };
}
