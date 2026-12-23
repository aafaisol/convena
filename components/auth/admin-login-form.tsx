"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

import { adminLogIn } from "@/app/actions/admin-auth";
import { Field, IconInput, inputClass } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { validateAdminLogin, type AdminLoginErrors } from "@/lib/validation/admin-login";

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z" />
    </svg>
  );
}

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<AdminLoginErrors>({});
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  function clear(key: keyof AdminLoginErrors) {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setFormError("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");
    setNotice("");

    const errs = validateAdminLogin({ email, password, remember });
    setErrors(errs);
    if (errs.email) return document.getElementById("admin-email")?.focus();
    if (errs.password) return document.getElementById("admin-password")?.focus();

    startTransition(async () => {
      const result = await adminLogIn({ email, password, remember });
      if (!result.ok) {
        setFormError(result.message);
        return;
      }
      router.push(result.redirectTo);
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-10">
      <div className="space-y-5">
        <Field id="admin-email" label="Email Address" required error={errors.email}>
          <IconInput
            Icon={Mail}
            id="admin-email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="Enter your admin email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clear("email");
            }}
            invalid={!!errors.email}
            aria-required
            aria-describedby={errors.email ? "admin-email-error" : undefined}
          />
        </Field>

        <Field id="admin-password" label="Password" required error={errors.password}>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#5B5B70]" aria-hidden />
            <input
              id="admin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clear("password");
              }}
              aria-required
              aria-invalid={!!errors.password || undefined}
              aria-describedby={errors.password ? "admin-password-error" : undefined}
              className={cn(inputClass(!!errors.password), "pr-14 pl-12")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-2 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#5B5B70] hover:text-[#14122B] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:outline-none"
            >
              {showPassword ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
            </button>
          </div>
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <label className="flex cursor-pointer items-center gap-3 text-base text-[#14122B]">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-5 rounded accent-[#6A12B8]" />
          Remember me
        </label>
        <Link
          href="/forgot-password"
          className="rounded text-base font-bold text-[#6A12B8] hover:text-[#4A0B86] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:outline-none"
        >
          Forgot password?
        </Link>
      </div>

      <div role="alert">
        {formError && <p className="mt-5 rounded-xl bg-[#FFF1F2] px-4 py-3 text-sm font-medium text-[#9F1239]">{formError}</p>}
      </div>

      <Button
        type="submit"
        disabled={pending}
        className="mt-6 h-14 w-full rounded-xl bg-[linear-gradient(90deg,#6A12B8,#7B1FD0)] text-lg font-semibold text-white shadow-[0_14px_28px_-14px_rgba(106,18,184,0.8)] hover:opacity-95 disabled:opacity-70"
      >
        {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
        Sign In
        {!pending && <ArrowRight className="size-5" aria-hidden />}
      </Button>

      {process.env.NODE_ENV === "development" && (
        <p className="mt-3 rounded-lg bg-[#FFF7E0] px-3 py-2 text-sm text-[#6B4E00]">Dev stub: any valid email and password will sign you in. No session is created.</p>
      )}

      <div className="mt-8 flex items-center gap-4 text-[#4A4862]" aria-hidden>
        <span className="h-px flex-1 bg-[#E4DAF6]" />
        <span className="text-base">or continue with</span>
        <span className="h-px flex-1 bg-[#E4DAF6]" />
      </div>
      <p className="sr-only">Or continue with</p>

      <Button
        type="button"
        variant="outline"
        onClick={() => {
          setFormError("");
          // TODO(convena): Google sign-in for admins only, limited to approved accounts, then the same role check and second factor.
          setNotice("Google sign-in isn't available yet. Sign in with your email and password.");
        }}
        className="mt-6 h-14 w-full rounded-xl border border-[#E4DAF6] bg-white text-base font-semibold text-[#14122B] hover:bg-[#F6F1FF]"
      >
        <GoogleLogo />
        Continue with Google
      </Button>
      <p role="status" className="mt-3 min-h-5 text-sm text-[#4A4862]">
        {notice}
      </p>
    </form>
  );
}
