"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  CircleCheck,
  Circle,
  Eye,
  EyeOff,
  Globe,
  Link2,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react";

import { registerOrganizer, requestEmailCode } from "@/app/actions/organizer";
import {
  Field,
  IconInput,
  SelectInput,
  inputClass,
  wrapperFocusClass,
} from "@/components/auth/form-field";
import { OtpInput } from "@/components/auth/otp-input";
import { Button } from "@/components/ui/button";
import {
  COUNTRY_CODES,
  ORGANIZATION_TYPES,
  STATES,
  normalizeWebsite,
  passwordRules,
  validateAccount,
  validateOrganization,
  verificationSchema,
  type AccountValues,
  type FieldErrors,
  type OrganizationValues,
} from "@/lib/validation/organizer";
import { cn } from "@/lib/utils";

const STEPS = ["Account", "Organization", "Verification"] as const;
const RESEND_SECONDS = 30;

const ACCOUNT_ORDER = ["fullName", "email", "phone", "password"];
const ORG_ORDER = ["orgName", "orgType", "city", "state", "website"];

const primaryButton =
  "h-14 w-full rounded-xl bg-[linear-gradient(90deg,#6A12B8,#7B1FD0)] text-lg font-semibold text-white shadow-[0_14px_28px_-14px_rgba(106,18,184,0.8)] hover:opacity-95 disabled:opacity-70";

function NigeriaFlag() {
  return (
    <svg viewBox="0 0 24 16" className="h-4 w-6 rounded-[3px] ring-1 ring-black/10" aria-hidden>
      <rect width="8" height="16" fill="#008751" />
      <rect x="8" width="8" height="16" fill="#fff" />
      <rect x="16" width="8" height="16" fill="#008751" />
    </svg>
  );
}

function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center justify-center gap-3 sm:gap-5" aria-label="Registration progress">
      {STEPS.map((label, i) => {
        const done = step > i;
        const active = step === i;
        return (
          <li
            key={label}
            aria-current={active ? "step" : undefined}
            className="flex items-center gap-3 sm:gap-5"
          >
            <span className="flex items-center gap-2.5">
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full text-base font-bold",
                  done || active ? "bg-[#6A12B8] text-white" : "bg-[#EEE9F7] text-[#5B5B70]",
                )}
              >
                {done ? <Check className="size-5" aria-hidden /> : i + 1}
              </span>
              <span
                className={cn(
                  "text-base font-semibold",
                  active ? "text-[#6A12B8]" : "hidden text-[#5B5B70] sm:inline",
                  done && "text-[#14122B]",
                )}
              >
                {label}
                {done && <span className="sr-only"> (completed)</span>}
              </span>
            </span>
            {i < STEPS.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "hidden h-px w-8 sm:block md:w-12",
                  done ? "bg-[#6A12B8]" : "bg-[#DDD5EE]",
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function OrganizerSignup() {
  const [step, setStep] = useState(0);
  const [account, setAccount] = useState<AccountValues>({
    fullName: "",
    email: "",
    countryCode: "+234",
    phone: "",
    password: "",
  });
  const [org, setOrg] = useState<OrganizationValues>({
    orgName: "",
    orgType: "",
    city: "",
    state: "",
    website: "",
  });
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [pending, startTransition] = useTransition();
  const focusTarget = useRef<string | null>(null);

  // Move focus to the new step so keyboard and screen-reader users land in the right place.
  // Waits for `pending` to clear, because the code boxes are disabled while a request runs.
  useEffect(() => {
    if (pending || !focusTarget.current) return;
    document.getElementById(focusTarget.current)?.focus();
    focusTarget.current = null;
  }, [step, pending]);

  function goTo(next: number) {
    focusTarget.current = next === 2 ? "otp-0" : `step-heading-${next}`;
    setStep(next);
  }

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  function clearError(key: string) {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setFormError("");
  }

  function setAcc<K extends keyof AccountValues>(key: K, value: AccountValues[K]) {
    setAccount((prev) => ({ ...prev, [key]: value }));
    clearError(key);
  }

  function setOrgValue<K extends keyof OrganizationValues>(key: K, value: OrganizationValues[K]) {
    setOrg((prev) => ({ ...prev, [key]: value }));
    clearError(key);
  }

  function focusFirstError(errs: FieldErrors, order: string[]) {
    const first = order.find((key) => errs[key]);
    if (first) document.getElementById(`field-${first}`)?.focus();
  }

  function sendCode(onDone?: () => void) {
    startTransition(async () => {
      const result = await requestEmailCode({ account, organization: org });
      if (!result.ok) {
        setFormError(result.message);
        return;
      }
      setCooldown(RESEND_SECONDS);
      onDone?.();
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setNotice("");

    if (step === 0) {
      const errs = validateAccount(account);
      setErrors(errs);
      if (Object.keys(errs).length) return focusFirstError(errs, ACCOUNT_ORDER);
      goTo(1);
      return;
    }

    if (step === 1) {
      const errs = validateOrganization(org);
      setErrors(errs);
      if (Object.keys(errs).length) return focusFirstError(errs, ORG_ORDER);
      setCode("");
      sendCode(() => goTo(2));
      return;
    }

    if (step === 2) {
      const parsed = verificationSchema.safeParse({ code });
      if (!parsed.success) {
        setErrors({ code: parsed.error.issues[0]?.message ?? "Enter the 6-digit code" });
        document.getElementById("otp-0")?.focus();
        return;
      }
      setErrors({});
      startTransition(async () => {
        const result = await registerOrganizer({
          account,
          organization: org,
          verification: { code },
        });
        if (!result.ok) {
          setFormError(result.message);
          return;
        }
        goTo(3);
      });
    }
  }

  function resend() {
    setFormError("");
    sendCode(() => setNotice("A new code is on its way."));
  }

  const firstName = account.fullName.trim().split(/\s+/)[0] ?? "";
  const selectedCountry = COUNTRY_CODES.find((c) => c.code === account.countryCode);
  const headingClass = "text-2xl font-extrabold tracking-tight text-[#14122B] outline-none";

  return (
    <section
      aria-labelledby="signup-title"
      className="relative z-10 flex min-h-screen flex-col bg-[#FDFBFF] px-5 py-10 sm:px-10 lg:justify-start lg:pt-[clamp(2.5rem,9vh,6.5rem)] lg:pb-12 xl:px-16"
    >
      {/* Curved edge over the photo panel */}
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-y-0 -left-[99px] hidden h-full w-[100px] lg:block"
      >
        <path d="M55 0 C 8 25, 0 65, 90 100 L100 100 L100 0 Z" fill="#FDFBFF" />
      </svg>

      <div className="mx-auto w-full max-w-[42rem]">
        <header className="relative text-center">
          <svg
            aria-hidden
            viewBox="0 0 48 40"
            className="absolute -top-3 right-2 hidden h-10 w-12 text-[#6A12B8] sm:block"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
          >
            <path d="M8 6 L8 16" />
            <path d="M24 4 L16 18" />
            <path d="M44 22 L32 25" />
          </svg>
          <h1
            id="signup-title"
            className="text-3xl leading-tight font-extrabold tracking-[-0.02em] text-[#14122B] sm:text-4xl"
          >
            Create Organizer Account
          </h1>
          <p className="mx-auto mt-3 max-w-md text-lg leading-relaxed text-[#4A4862]">
            Set up your organizer account to start creating and managing events
            on Convena.
          </p>
        </header>

        <div className="mt-8">
          <Stepper step={step} />
        </div>

        {step === 3 ? (
          <div className="mt-10 text-center" role="status">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#E8F7EE] text-[#16A34A]">
              <Check className="size-8" strokeWidth={3} aria-hidden />
            </span>
            <h2 id="step-heading-3" tabIndex={-1} className={cn(headingClass, "mt-5 text-3xl")}>
              Welcome to Convena{firstName ? `, ${firstName}` : ""}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-lg text-[#4A4862]">
              Your organizer account for {org.orgName.trim()} is ready. You can
              start creating your first event.
            </p>
            <Button asChild className={cn(primaryButton, "mt-8 max-w-xs")}>
              <Link href="/dashboard">
                Go to dashboard
                <ArrowRight className="size-5" aria-hidden />
              </Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-10">
            {/* ---------- Step 1: Account ---------- */}
            {step === 0 && (
              <div>
                <h2 id="step-heading-0" tabIndex={-1} className="sr-only">
                  Account details
                </h2>
                <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                  <Field id="field-fullName" label="Full Name" required error={errors.fullName}>
                    <IconInput
                      Icon={User}
                      id="field-fullName"
                      name="name"
                      autoComplete="name"
                      placeholder="Enter your full name"
                      value={account.fullName}
                      onChange={(e) => setAcc("fullName", e.target.value)}
                      invalid={!!errors.fullName}
                      aria-required
                      aria-describedby={errors.fullName ? "field-fullName-error" : undefined}
                    />
                  </Field>
                  <Field id="field-email" label="Email Address" required error={errors.email}>
                    <IconInput
                      Icon={Mail}
                      id="field-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter your email address"
                      value={account.email}
                      onChange={(e) => setAcc("email", e.target.value)}
                      invalid={!!errors.email}
                      aria-required
                      aria-describedby={errors.email ? "field-email-error" : undefined}
                    />
                  </Field>
                </div>

                <Field
                  id="field-phone"
                  label="Phone Number"
                  required
                  error={errors.phone}
                  className="mt-5"
                >
                  <div
                    className={cn(
                      "flex h-14 items-center rounded-xl border bg-white transition-[border-color,box-shadow]",
                      wrapperFocusClass,
                      errors.phone ? "border-[#E11D48]" : "border-[#E4DAF6]",
                    )}
                  >
                    <Phone className="mx-4 size-5 shrink-0 text-[#5B5B70]" aria-hidden />
                    <div className="relative flex h-8 shrink-0 items-center gap-2 border-x border-[#E4DAF6] px-3">
                      {account.countryCode === "+234" ? (
                        <NigeriaFlag />
                      ) : (
                        <Globe className="size-5 text-[#5B5B70]" aria-hidden />
                      )}
                      <span className="text-base font-medium text-[#14122B]">
                        {account.countryCode}
                      </span>
                      <ChevronDown className="size-4 text-[#5B5B70]" aria-hidden />
                      <select
                        aria-label="Country code"
                        value={account.countryCode}
                        onChange={(e) => setAcc("countryCode", e.target.value)}
                        className="absolute inset-0 cursor-pointer opacity-0"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label} ({c.code})
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      id="field-phone"
                      name="tel-national"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="Enter your phone number"
                      value={account.phone}
                      onChange={(e) => setAcc("phone", e.target.value)}
                      aria-required
                      aria-invalid={!!errors.phone || undefined}
                      aria-describedby={errors.phone ? "field-phone-error" : undefined}
                      className="h-full w-0 min-w-0 flex-1 rounded-r-xl bg-transparent px-4 text-base text-[#14122B] outline-none placeholder:text-[#6B6B80]"
                    />
                  </div>
                  <span className="sr-only">
                    Country code {selectedCountry?.label} {account.countryCode}
                  </span>
                </Field>

                <Field
                  id="field-password"
                  label="Password"
                  required
                  error={errors.password}
                  className="mt-5"
                >
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#5B5B70]"
                      aria-hidden
                    />
                    <input
                      id="field-password"
                      name="new-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Create a strong password"
                      value={account.password}
                      onChange={(e) => setAcc("password", e.target.value)}
                      aria-required
                      aria-invalid={!!errors.password || undefined}
                      aria-describedby={
                        errors.password
                          ? "field-password-error password-rules"
                          : "password-rules"
                      }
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

                <ul
                  id="password-rules"
                  aria-label="Password requirements"
                  className="mt-3 flex flex-wrap gap-x-6 gap-y-2 px-1"
                >
                  {passwordRules.map((rule) => {
                    const met = rule.test(account.password);
                    return (
                      <li key={rule.id} className="flex items-center gap-2 text-sm text-[#3D3B55]">
                        {met ? (
                          <CircleCheck className="size-5 text-[#16A34A]" aria-hidden />
                        ) : (
                          <Circle className="size-5 text-[#B9B3CB]" aria-hidden />
                        )}
                        {rule.label}
                        <span className="sr-only">{met ? " (met)" : " (not met)"}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* ---------- Step 2: Organization ---------- */}
            {step === 1 && (
              <div>
                <h2 id="step-heading-1" tabIndex={-1} className={headingClass}>
                  Tell us about your organization
                </h2>
                <p className="mt-1 text-[#4A4862]">
                  This appears on your event pages and tickets.
                </p>
                <div className="mt-6 space-y-5">
                  <Field
                    id="field-orgName"
                    label="Organization Name"
                    required
                    error={errors.orgName}
                  >
                    <IconInput
                      Icon={Building2}
                      id="field-orgName"
                      name="organization"
                      autoComplete="organization"
                      placeholder="Enter your organization's name"
                      value={org.orgName}
                      onChange={(e) => setOrgValue("orgName", e.target.value)}
                      invalid={!!errors.orgName}
                      aria-required
                      aria-describedby={errors.orgName ? "field-orgName-error" : undefined}
                    />
                  </Field>

                  <Field
                    id="field-orgType"
                    label="Organization Type"
                    required
                    error={errors.orgType}
                  >
                    <SelectInput
                      id="field-orgType"
                      value={org.orgType}
                      onChange={(e) => setOrgValue("orgType", e.target.value)}
                      invalid={!!errors.orgType}
                      aria-required
                      aria-describedby={errors.orgType ? "field-orgType-error" : undefined}
                      className={cn(!org.orgType && "text-[#6B6B80]")}
                    >
                      <option value="">Select organization type</option>
                      {ORGANIZATION_TYPES.map((t) => (
                        <option key={t.value} value={t.value} className="text-[#14122B]">
                          {t.label}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>

                  <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                    <Field id="field-city" label="City" required error={errors.city}>
                      <IconInput
                        Icon={MapPin}
                        id="field-city"
                        name="city"
                        autoComplete="address-level2"
                        placeholder="e.g. Lagos"
                        value={org.city}
                        onChange={(e) => setOrgValue("city", e.target.value)}
                        invalid={!!errors.city}
                        aria-required
                        aria-describedby={errors.city ? "field-city-error" : undefined}
                      />
                    </Field>
                    <Field id="field-state" label="State" required error={errors.state}>
                      <SelectInput
                        id="field-state"
                        autoComplete="address-level1"
                        value={org.state}
                        onChange={(e) => setOrgValue("state", e.target.value)}
                        invalid={!!errors.state}
                        aria-required
                        aria-describedby={errors.state ? "field-state-error" : undefined}
                        className={cn(!org.state && "text-[#6B6B80]")}
                      >
                        <option value="">Select state</option>
                        {STATES.map((s) => (
                          <option key={s} value={s} className="text-[#14122B]">
                            {s}
                          </option>
                        ))}
                      </SelectInput>
                    </Field>
                  </div>

                  <Field
                    id="field-website"
                    label="Website or Social Link"
                    error={errors.website}
                    hint="Your website, Instagram or X page."
                  >
                    <IconInput
                      Icon={Link2}
                      id="field-website"
                      name="website"
                      type="text"
                      inputMode="url"
                      autoComplete="url"
                      placeholder="e.g. instagram.com/yourpage"
                      value={org.website}
                      onChange={(e) => setOrgValue("website", e.target.value)}
                      onBlur={() => setOrg((p) => ({ ...p, website: normalizeWebsite(p.website) }))}
                      invalid={!!errors.website}
                      aria-describedby={
                        errors.website ? "field-website-error" : "field-website-hint"
                      }
                    />
                  </Field>
                </div>
              </div>
            )}

            {/* ---------- Step 3: Verification ---------- */}
            {step === 2 && (
              <div>
                <h2 id="step-heading-2" tabIndex={-1} className={headingClass}>
                  Verify your email
                </h2>
                <p className="mt-2 text-lg text-[#4A4862]">
                  Enter the 6-digit code we sent to{" "}
                  <strong className="font-semibold break-all text-[#14122B]">
                    {account.email}
                  </strong>
                  .{" "}
                  <button
                    type="button"
                    onClick={() => goTo(0)}
                    className="rounded font-semibold text-[#6A12B8] underline underline-offset-2 hover:text-[#4A0B86] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:outline-none"
                  >
                    Wrong email?
                  </button>
                </p>

                <div className="mt-6">
                  <OtpInput
                    value={code}
                    onChange={(next) => {
                      setCode(next);
                      clearError("code");
                    }}
                    invalid={!!errors.code}
                    disabled={pending}
                    describedBy={errors.code ? "code-error" : undefined}
                  />
                  {errors.code && (
                    <p id="code-error" role="alert" className="mt-2 text-sm font-medium text-[#BE123C]">
                      {errors.code}
                    </p>
                  )}
                </div>

                <p className="mt-5 text-[#4A4862]">
                  Didn&apos;t get a code?{" "}
                  {cooldown > 0 ? (
                    <span>Resend in 0:{String(cooldown).padStart(2, "0")}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={resend}
                      disabled={pending}
                      className="rounded font-semibold text-[#6A12B8] underline underline-offset-2 hover:text-[#4A0B86] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:outline-none disabled:opacity-60"
                    >
                      Resend code
                    </button>
                  )}
                </p>

                {process.env.NODE_ENV === "development" && (
                  <p className="mt-3 rounded-lg bg-[#FFF7E0] px-3 py-2 text-sm text-[#6B4E00]">
                    Dev stub: no email is sent and any 6-digit code is accepted.
                  </p>
                )}
              </div>
            )}

            {/* Status and errors */}
            <div aria-live="polite" className="min-h-0">
              {notice && <p className="mt-4 text-sm font-medium text-[#15803D]">{notice}</p>}
            </div>
            {formError && (
              <p
                role="alert"
                className="mt-4 rounded-xl bg-[#FFF1F2] px-4 py-3 text-sm font-medium text-[#9F1239]"
              >
                {formError}
              </p>
            )}

            {/* Actions */}
            <div className={cn("mt-8", step > 0 && "flex flex-col-reverse gap-3 sm:flex-row")}>
              {step > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setErrors({});
                    setFormError("");
                    setNotice("");
                    goTo(step - 1);
                  }}
                  disabled={pending}
                  className="h-14 rounded-xl border border-[#D9CCFA] bg-white px-6 text-lg font-semibold text-[#14122B] hover:bg-[#F6F1FF] sm:w-auto"
                >
                  <ArrowLeft className="size-5" aria-hidden />
                  Back
                </Button>
              )}
              <Button type="submit" disabled={pending} className={cn(primaryButton, step > 0 && "sm:flex-1")}>
                {pending ? (
                  <Loader2 className="size-5 animate-spin" aria-hidden />
                ) : null}
                {step === 2 ? "Verify and create account" : "Continue"}
                {!pending && <ArrowRight className="size-5" aria-hidden />}
              </Button>
            </div>

            {step === 0 && (
              <p className="mt-6 text-center text-lg text-[#4A4862]">
                Already have an organizer account?{" "}
                <Link
                  href="/login"
                  className="rounded font-bold text-[#6A12B8] hover:text-[#4A0B86] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:outline-none"
                >
                  Log in
                </Link>
              </p>
            )}
            {step === 2 && (
              <p className="mt-5 text-center text-sm text-[#4A4862]">
                By creating an account you agree to our{" "}
                <Link href="/terms" className="font-semibold text-[#6A12B8] underline underline-offset-2">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="font-semibold text-[#6A12B8] underline underline-offset-2">
                  Privacy Policy
                </Link>
                .
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  );
}
