import type { Metadata } from "next";
import { Suspense } from "react";

import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { RecoveryShell } from "@/components/auth/recovery-shell";

export const metadata: Metadata = {
  title: "Forgot password | Convena",
  description: "Get a link to reset your Convena password.",
  robots: { index: false },
};

async function Content({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <ForgotPasswordForm expired={error === "expired"} />;
}

export default function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <RecoveryShell heading="Reset Your Password" body="No worries. Enter your email address and we’ll send you a link to reset your password.">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-[#F1EAFE]/60" aria-busy="true" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </RecoveryShell>
  );
}
