"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Mail, MailCheck, Send } from "lucide-react";

import { requestPasswordReset } from "@/app/actions/password-reset";
import { forgotSchema } from "@/lib/validation/password-reset";
import { cn } from "@/lib/utils";

const COOLDOWN = 60;

export function ForgotPasswordForm({ expired }: { expired?: boolean }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState(expired ? "That reset link has expired or was already used. Enter your email to get a new one." : "");
  const [sentTo, setSentTo] = useState("");
  const [wait, setWait] = useState(0);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (wait <= 0) return;
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(id);
  }, [wait]);

  function send(to: string) {
    setError("");
    const parsed = forgotSchema.safeParse({ email: to });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
    start(async () => {
      const r = await requestPasswordReset({ email: parsed.data.email });
      if (!r.ok) return setError(r.message);
      setSentTo(parsed.data.email);
      setWait(COOLDOWN);
    });
  }

  if (sentTo) {
    return (
      <div className="text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#F1EAFE] text-[#6A12B8]">
          <MailCheck className="size-8" aria-hidden />
        </span>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#2A0F5C] sm:text-4xl">Check your email</h1>
        <p className="mt-3 text-lg text-[#4A4862]">
          If an account exists for <span className="font-bold break-all text-[#14122B]">{sentTo}</span>, we&apos;ve sent a link to reset your password.
        </p>
        <p className="mt-2 text-sm text-[#5B5B70]">Nothing yet? Look in your spam folder. The link only works for a short time.</p>
        <div role="status" aria-live="polite">
          {error && <p className="mt-4 rounded-xl bg-[#FFF1F2] px-4 py-3 text-sm font-medium text-[#9F1239]">{error}</p>}
        </div>
        <button
          type="button"
          disabled={pending || wait > 0}
          onClick={() => send(sentTo)}
          className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-lg font-bold text-white outline-none hover:opacity-95 focus-visible:ring-4 focus-visible:ring-[#6D28F2]/25 disabled:opacity-60"
        >
          {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {wait > 0 ? `Resend link in ${wait}s` : "Resend link"}
        </button>
        <button type="button" onClick={() => { setSentTo(""); setError(""); }} className="mt-4 rounded text-base font-bold text-[#6A12B8] outline-none hover:text-[#4A0B86] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        send(email);
      }}
    >
      <h1 className="text-4xl font-extrabold tracking-tight text-[#2A0F5C] sm:text-5xl">Forgot Password?</h1>
      <p className="mt-3 text-lg text-[#4A4862]">Enter the email address associated with your Convena account.</p>

      <label htmlFor="fp-email" className="mt-8 mb-2 block text-base font-bold text-[#2A0F5C]">
        Email Address
      </label>
      <div className={cn("flex h-14 overflow-hidden rounded-xl border bg-white focus-within:border-[#6D28F2] focus-within:ring-4 focus-within:ring-[#6D28F2]/15", error ? "border-[#E11D48]" : "border-[#DCC8F6]")}>
        <span aria-hidden className="grid w-14 shrink-0 place-items-center border-r border-[#EDE5FA] text-[#4B0F93]">
          <Mail className="size-6" />
        </span>
        <input
          id="fp-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError("");
          }}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? "fp-error" : undefined}
          placeholder="Enter your email address"
          className="min-w-0 flex-1 bg-transparent px-4 text-base text-[#14122B] outline-none placeholder:text-[#6B6B80]"
        />
      </div>
      {error && (
        <p id="fp-error" role="alert" className="mt-3 rounded-xl bg-[#FFF1F2] px-4 py-3 text-sm font-medium text-[#9F1239]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-lg font-bold text-white shadow-[0_14px_28px_-14px_rgba(106,18,184,0.8)] outline-none hover:opacity-95 focus-visible:ring-4 focus-visible:ring-[#6D28F2]/25 disabled:opacity-70"
      >
        {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Send className="size-5" aria-hidden />} Send Reset Link
      </button>

      <div className="my-6 flex items-center gap-4 text-base text-[#4A4862]" aria-hidden>
        <span className="h-px flex-1 bg-[#E4DAF6]" /> Remembered your password? <span className="h-px flex-1 bg-[#E4DAF6]" />
      </div>
      <Link href="/login" className="flex h-14 w-full items-center justify-center rounded-xl border-2 border-[#CDB4F2] bg-white text-lg font-bold text-[#4B0F93] outline-none hover:bg-[#FBF8FF] focus-visible:ring-4 focus-visible:ring-[#6D28F2]/25">
        Sign In
      </Link>
    </form>
  );
}
