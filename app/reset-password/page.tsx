import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";

import { RecoveryShell } from "@/components/auth/recovery-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { RECOVERY_COOKIE } from "@/lib/recovery";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Set a new password | Convena", robots: { index: false } };

async function Content({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const allowed = !error && !!data.user && (await cookies()).get(RECOVERY_COOKIE)?.value === "1";
  return <ResetPasswordForm allowed={allowed} />;
}

export default function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <RecoveryShell heading="Create a New Password" body="Choose something strong that you haven’t used before.">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </RecoveryShell>
  );
}
