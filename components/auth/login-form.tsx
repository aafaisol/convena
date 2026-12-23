"use client";

import { useId, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User, Users } from "lucide-react";

import { logIn } from "@/app/actions/auth";
import { Field, IconInput, inputClass } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { validateLogin, type LoginErrors, type LoginRole } from "@/lib/validation/login";

const ROLES: { value: LoginRole; label: string; Icon: typeof User }[] = [
  { value: "organizer", label: "Organizer", Icon: User },
  { value: "attendee", label: "Attendee", Icon: Users },
];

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

function AppleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden>
      <path d="M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.21 3.09 3.79 3.04 1.52-.07 2.09-.99 3.94-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.16-1.69 1.64-3.33 1.66-3.42-.04-.01-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.61 1.09Zm3.38-3.07c.84-1.01 1.4-2.43 1.25-3.83-1.21.05-2.66.8-3.53 1.82-.78.9-1.45 2.34-1.27 3.71 1.34.1 2.71-.69 3.55-1.7Z" />
    </svg>
  );
}

export function LoginForm() {
  const router = useRouter();
  const groupId = useId();
  const [role, setRole] = useState<LoginRole>("organizer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  function clear(key: keyof LoginErrors) {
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
    setFormError("");
    setNotice("");

    const errs = validateLogin({ role, email, password });
    setErrors(errs);
    if (errs.email) return document.getElementById("login-email")?.focus();
    if (errs.password) return document.getElementById("login-password")?.focus();

    startTransition(async () => {
      const result = await logIn({ role, email, password }, new URLSearchParams(window.location.search).get("next"));
      if (!result.ok) {
        setFormError(result.message);
        return;
      }
      router.push(result.redirectTo);
    });
  }

  function socialSignIn(provider: string) {
    setFormError("");
    // TODO(convena): wire up Supabase OAuth for Google and Apple.
    setNotice(`${provider} sign-in isn't available yet. Log in with your email and password.`);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-10">
      {/* Role toggle */}
      <fieldset className="mx-auto w-full max-w-md">
        <legend className="sr-only">Log in as</legend>
        <div className="grid grid-cols-2 gap-1 rounded-full border border-[#E4DAF6] bg-white p-1 shadow-[0_8px_22px_-16px_rgba(76,29,149,0.5)]">
          {ROLES.map(({ value, label, Icon }) => (
            <label
              key={value}
              className={cn(
                "flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full text-base font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#6D28F2] has-[:focus-visible]:ring-offset-2",
                role === value
                  ? "bg-[#6A12B8] text-white shadow-[0_10px_22px_-12px_rgba(106,18,184,0.9)]"
                  : "text-[#4A4862] hover:bg-[#F6F1FF]",
              )}
            >
              <input
                type="radio"
                name={`${groupId}-role`}
                value={value}
                checked={role === value}
                onChange={() => setRole(value)}
                className="sr-only"
              />
              <Icon className="size-5" aria-hidden />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-8 space-y-5">
        <Field id="login-email" label="Email Address" required error={errors.email}>
          <IconInput
            Icon={Mail}
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clear("email");
            }}
            invalid={!!errors.email}
            aria-required
            aria-describedby={errors.email ? "login-email-error" : undefined}
          />
        </Field>

        <Field id="login-password" label="Password" required error={errors.password}>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#5B5B70]"
              aria-hidden
            />
            <input
              id="login-password"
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
              aria-describedby={errors.password ? "login-password-error" : undefined}
              className={cn(inputClass(!!errors.password), "pr-14 pl-12")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-2 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#5B5B70] hover:text-[#14122B] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:outline-none"
            >
              {showPassword ? (
                <EyeOff className="size-5" aria-hidden />
              ) : (
                <Eye className="size-5" aria-hidden />
              )}
            </button>
          </div>
        </Field>
      </div>

      <div className="mt-3 flex justify-end">
        <Link
          href="/forgot-password"
          className="rounded text-base font-bold text-[#6A12B8] hover:text-[#4A0B86] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:outline-none"
        >
          Forgot password?
        </Link>
      </div>

      {formError && (
        <p
          role="alert"
          className="mt-5 rounded-xl bg-[#FFF1F2] px-4 py-3 text-sm font-medium text-[#9F1239]"
        >
          {formError}
        </p>
      )}

      <Button
        type="submit"
        disabled={pending}
        className="mt-6 h-14 w-full rounded-xl bg-[linear-gradient(90deg,#6A12B8,#7B1FD0)] text-lg font-semibold text-white shadow-[0_14px_28px_-14px_rgba(106,18,184,0.8)] hover:opacity-95 disabled:opacity-70"
      >
        {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
        Log In
        {!pending && <ArrowRight className="size-5" aria-hidden />}
      </Button>

      {process.env.NODE_ENV === "development" && (
        <p className="mt-3 rounded-lg bg-[#FFF7E0] px-3 py-2 text-sm text-[#6B4E00]">
          Dev stub: any valid email and password will log you in. No session is created.
        </p>
      )}

      {/* Social */}
      <div className="mt-8 flex items-center gap-4 text-[#4A4862]" aria-hidden>
        <span className="h-px flex-1 bg-[#E4DAF6]" />
        <span className="text-base">Or continue with</span>
        <span className="h-px flex-1 bg-[#E4DAF6]" />
      </div>
      <p className="sr-only">Or continue with</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {[
          { name: "Google", Logo: GoogleLogo },
          { name: "Apple", Logo: AppleLogo },
        ].map(({ name, Logo }) => (
          <Button
            key={name}
            type="button"
            variant="outline"
            onClick={() => socialSignIn(name)}
            className="h-14 rounded-xl border border-[#E4DAF6] bg-white text-base font-semibold text-[#14122B] hover:bg-[#F6F1FF]"
          >
            <Logo />
            Continue with {name}
          </Button>
        ))}
      </div>
      <p role="status" className="mt-3 min-h-5 text-sm text-[#4A4862]">
        {notice}
      </p>

      <p className="mt-5 text-center text-lg text-[#4A4862]">
        Don&apos;t have an account?{" "}
        <Link
          href="/signup/organizer"
          className="rounded font-bold text-[#6A12B8] hover:text-[#4A0B86] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:outline-none"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
