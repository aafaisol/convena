"use client";

import { useRef, useState, useTransition } from "react";
import { CheckCircle2, ChevronDown, Info } from "lucide-react";

import { savePayoutSettings } from "@/app/actions/payout-settings";
import { formatNaira, payoutPreferences } from "@/lib/dashboard-data";
import { payoutSettingsSchema, SCHEDULES, type Schedule } from "@/lib/validation/bank";
import { cn } from "@/lib/utils";

const pretty = (n: number) => n.toLocaleString("en-US");

export function PayoutSettingsCard() {
  const [saved, setSaved] = useState({ amount: pretty(payoutPreferences.minAmount), schedule: payoutPreferences.schedule as Schedule });
  const [amount, setAmount] = useState(saved.amount);
  const [schedule, setSchedule] = useState<Schedule>(saved.schedule);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const dirty = amount !== saved.amount || schedule !== saved.schedule;

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setNotice(null);
    const digits = amount.replace(/[\s,]/g, "");
    if (digits && !/^\d+$/.test(digits)) {
      setError("Enter a whole number of naira, digits only");
      input.current?.focus();
      return;
    }
    const values = { minAmount: digits ? Number(digits) : Number.NaN, schedule };
    const parsed = payoutSettingsSchema.safeParse(values);
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path[0] === "minAmount");
      setError(issue?.message ?? "Check your payout settings");
      input.current?.focus();
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await savePayoutSettings(parsed.data);
      if (!result.ok) {
        setError(result.errors.minAmount ?? "Check your payout settings");
        input.current?.focus();
        return;
      }
      const next = { amount: pretty(parsed.data.minAmount), schedule: parsed.data.schedule };
      setSaved(next);
      setAmount(next.amount);
      setNotice("Your payout settings have been saved.");
    });
  }

  return (
    <section aria-labelledby="payset-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5">
      <h3 id="payset-title" className="text-lg font-extrabold text-[#14122B]">
        Payout Settings
      </h3>
      <p className="mt-1 text-sm text-[#5B5B70]">Configure your withdrawal preferences.</p>

      <form onSubmit={onSubmit} noValidate className="mt-4 space-y-4">
        <div>
          <label htmlFor="min-payout" className="mb-1.5 block text-sm font-bold text-[#14122B]">
            Minimum Payout Amount
          </label>
          <div
            className={cn(
              "flex h-12 items-center gap-2 rounded-xl border bg-white px-3 focus-within:ring-2",
              error ? "border-[#B42318] focus-within:ring-[#B42318]/25" : "border-[#E4DAF6] focus-within:border-[#6D28F2] focus-within:ring-[#6D28F2]/25",
            )}
          >
            <span aria-hidden className="font-bold text-[#14122B]">₦</span>
            <input
              ref={input}
              id="min-payout"
              inputMode="numeric"
              autoComplete="off"
              value={amount}
              disabled={pending}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "min-payout-error" : showInfo ? "min-payout-info" : undefined}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "");
                setAmount(digits ? pretty(Number(digits)) : "");
                setError(null);
                setNotice(null);
              }}
              className="w-0 min-w-0 flex-1 bg-transparent text-base font-semibold text-[#14122B] outline-none placeholder:text-[#8A86A0]"
            />
            <button
              type="button"
              aria-label="What is the minimum payout amount?"
              aria-expanded={showInfo}
              onClick={() => setShowInfo((v) => !v)}
              className="grid size-8 shrink-0 place-items-center rounded-lg text-[#5B5B70] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
            >
              <Info className="size-[18px]" aria-hidden />
            </button>
          </div>
          {error && (
            <p id="min-payout-error" role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
              {error}
            </p>
          )}
          {showInfo && (
            <p id="min-payout-info" className="mt-1.5 rounded-lg bg-[#F1EAFE] px-3 py-2 text-xs text-[#4A4862]">
              You can only request a payout of {formatNaira(Number(amount.replace(/,/g, "")) || 0)} or more. Convena&rsquo;s own minimum is ₦1,000.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="payout-schedule" className="mb-1.5 block text-sm font-bold text-[#14122B]">
            Payout Schedule
          </label>
          <div className="relative">
            <select
              id="payout-schedule"
              value={schedule}
              disabled={pending}
              onChange={(e) => {
                setSchedule(e.target.value as Schedule);
                setNotice(null);
              }}
              className="h-12 w-full cursor-pointer appearance-none rounded-xl border border-[#E4DAF6] bg-white px-3 pr-10 text-sm font-medium 2xl:text-base text-[#14122B] outline-none focus:border-[#6D28F2] focus:ring-2 focus:ring-[#6D28F2]/25"
            >
              {SCHEDULES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-[#14122B]" aria-hidden />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={!dirty || pending}
            className="h-11 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-6 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save Settings"}
          </button>
        </div>
        <div role="status" aria-live="polite">
          {notice && (
            <p className="flex items-start gap-2 rounded-xl bg-[#E4F7EE] px-3.5 py-2.5 text-sm font-medium text-[#0B7A3B]">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> {notice}
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
