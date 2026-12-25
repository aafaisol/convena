"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CircleCheck, Circle, Eye, EyeOff, Loader2, Lock, ShieldCheck } from "lucide-react";

import { updatePassword } from "@/app/actions/password-reset";
import { passwordRules } from "@/lib/validation/organizer";
import { resetSchema } from "@/lib/validation/password-reset";
import { cn } from "@/lib/utils";

import { inputClass } from "./form-field";

/**
 * `allowed` is decided on the server when the page opens. It is latched here: updating the password signs the person out,
 * which makes the server think the link is gone, and that must not replace the "Password updated" message.
 */
export function ResetPasswordForm({ allowed }: { allowed: boolean }) {
  const [canUse] = useState(allowed);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [expired, setExpired] = useState(false);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = resetSchema.safeParse({ password, confirm });
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const i of parsed.error.issues) next[i.path[0] === "confirm" ? "confirm" : "password"] ??= i.message;
      return setErrors(next);
    }
    setErrors({});
    start(async () => {
      const r = await updatePassword({ password, confirm });
      if (r.ok) return setDone(true);
      if (r.expired) return setExpired(true);
      setErrors(r.field ? { [r.field]: r.message } : { form: r.message });
    });
  }

  if (done) {
    return (
      <div className="text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#DDF5E8] text-[#0B7A3B]">
          <ShieldCheck className="size-8" aria-hidden />
        </span>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#2A0F5C] sm:text-4xl">Password updated</h1>
        <p className="mt-3 text-lg text-[#4A4862]">You can now log in with your new password. We signed you out of all devices to keep your account safe.</p>
        <Link href="/login" className="mt-6 flex h-14 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-lg font-bold text-white outline-none hover:opacity-95 focus-visible:ring-4 focus-visible:ring-[#6D28F2]/25">
          Log In
        </Link>
      </div>
    );
  }

  if (expired || !canUse) return <ExpiredLink />;

  return (
    <form noValidate onSubmit={submit}>
      <h1 className="text-4xl font-extrabold tracking-tight text-[#2A0F5C] sm:text-5xl">New Password</h1>
      <p className="mt-3 text-lg text-[#4A4862]">Choose a new password for your Convena account.</p>

      <label htmlFor="rp-password" className="mt-8 mb-2 block text-base font-bold text-[#2A0F5C]">
        New password
      </label>
      <div className="relative">
        <Lock className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#4B0F93]" aria-hidden />
        <input
          id="rp-password"
          type={show ? "text" : "password"}
          autoComplete="new-password"
          autoFocus
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setErrors((x) => ({ ...x, password: undefined, form: undefined }));
          }}
          aria-invalid={!!errors.password || undefined}
          aria-describedby={errors.password ? "rp-password-error rp-rules" : "rp-rules"}
          placeholder="Create a strong password"
          className={cn(inputClass(!!errors.password), "pr-14 pl-12")}
        />
        <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} aria-label={show ? "Hide password" : "Show password"} className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-[#5B5B70] outline-none hover:text-[#14122B] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          {show ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
        </button>
      </div>
      {errors.password && (
        <p id="rp-password-error" role="alert" className="mt-1.5 text-sm font-medium text-[#BE123C]">
          {errors.password}
        </p>
      )}
      <ul id="rp-rules" aria-label="Password requirements" className="mt-3 flex flex-wrap gap-x-6 gap-y-2 px-1">
        {passwordRules.map((rule) => {
          const met = rule.test(password);
          return (
            <li key={rule.id} className="flex items-center gap-2 text-sm text-[#3D3B55]">
              {met ? <CircleCheck className="size-5 text-[#16A34A]" aria-hidden /> : <Circle className="size-5 text-[#B9B3CB]" aria-hidden />}
              {rule.label}
              <span className="sr-only">{met ? " (met)" : " (not met)"}</span>
            </li>
          );
        })}
      </ul>

      <label htmlFor="rp-confirm" className="mt-6 mb-2 block text-base font-bold text-[#2A0F5C]">
        Confirm new password
      </label>
      <div className="relative">
        <Lock className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#4B0F93]" aria-hidden />
        <input
          id="rp-confirm"
          type={show ? "text" : "password"}
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            setErrors((x) => ({ ...x, confirm: undefined }));
          }}
          aria-invalid={!!errors.confirm || undefined}
          aria-describedby={errors.confirm ? "rp-confirm-error" : undefined}
          placeholder="Type it again"
          className={cn(inputClass(!!errors.confirm), "pl-12")}
        />
      </div>
      {errors.confirm && (
        <p id="rp-confirm-error" role="alert" className="mt-1.5 text-sm font-medium text-[#BE123C]">
          {errors.confirm}
        </p>
      )}

      {errors.form && (
        <p role="alert" className="mt-5 rounded-xl bg-[#FFF1F2] px-4 py-3 text-sm font-medium text-[#9F1239]">
          {errors.form}
        </p>
      )}

      <button type="submit" disabled={pending} className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-lg font-bold text-white shadow-[0_14px_28px_-14px_rgba(106,18,184,0.8)] outline-none hover:opacity-95 focus-visible:ring-4 focus-visible:ring-[#6D28F2]/25 disabled:opacity-70">
        {pending && <Loader2 className="size-5 animate-spin" aria-hidden />} Update Password
      </button>
    </form>
  );
}

export function ExpiredLink() {
  return (
    <div className="text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#FFE3E1] text-[#B42318]">
        <Lock className="size-8" aria-hidden />
      </span>
      <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#2A0F5C] sm:text-4xl">Link expired</h1>
      <p className="mt-3 text-lg text-[#4A4862]">This reset link has expired or was already used. Ask for a new one and try again.</p>
      <Link href="/forgot-password" className="mt-6 flex h-14 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#7B1FD0] text-lg font-bold text-white outline-none hover:opacity-95 focus-visible:ring-4 focus-visible:ring-[#6D28F2]/25">
        Get a new link
      </Link>
    </div>
  );
}
