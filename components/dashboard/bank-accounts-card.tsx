"use client";

import { useId, useRef, useState, useTransition } from "react";
import { BadgeCheck, ChevronDown, CircleCheck, Clock, MoreVertical, PlusCircle, Trash2 } from "lucide-react";

import { addBankAccount } from "@/app/actions/payout-settings";
import { bankAccounts as seed, organizer } from "@/lib/dashboard-data";
import { BANKS, bankAccountSchema } from "@/lib/validation/bank";
import { cn } from "@/lib/utils";

import { BankMark } from "./bank-mark";
import { menuItemClass, PopoverMenu } from "./popover-menu";

type Account = { id: string; bank: string; number: string; holder: string; verified: boolean };

const field =
  "h-11 w-full rounded-xl border bg-white px-3 text-sm font-medium text-[#14122B] outline-none focus:ring-2 placeholder:text-[#8A86A0]";
const ok = "border-[#E4DAF6] focus:border-[#6D28F2] focus:ring-[#6D28F2]/25";
const bad = "border-[#B42318] focus:ring-[#B42318]/25";

export function BankAccountsCard() {
  const first = seed[0];
  const [accounts, setAccounts] = useState<Account[]>([{ id: first.id, bank: first.bank, number: first.number, holder: first.holder, verified: true }]);
  const [activeId, setActiveId] = useState(first.id);
  const [removing, setRemoving] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [bank, setBank] = useState("");
  const [number, setNumber] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const bankRef = useRef<HTMLSelectElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const counter = useRef(0);
  const formId = useId();

  function closeForm() {
    setAdding(false);
    setBank("");
    setNumber("");
    setErrors({});
    addButton.current?.focus();
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setNotice(null);
    const parsed = bankAccountSchema.safeParse({ bank, number });
    const next: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!next[key]) next[key] = issue.message;
      }
    } else if (accounts.some((a) => a.number === number)) {
      next.number = "You've already added this account";
    }
    if (Object.keys(next).length) {
      setErrors(next);
      (next.bank ? bankRef : numberRef).current?.focus();
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await addBankAccount({ bank, number });
      if (!result.ok) {
        setErrors(result.errors);
        (result.errors.bank ? bankRef : numberRef).current?.focus();
        return;
      }
      counter.current += 1;
      setAccounts((prev) => [...prev, { id: `new-${counter.current}`, bank, number, holder: result.holder, verified: result.verified }]);
      setNotice(`${bank} account added. It will be ready to use once it is verified.`);
      setAdding(false);
      setBank("");
      setNumber("");
      addButton.current?.focus();
    });
  }

  function confirmRemove(id: string) {
    const gone = accounts.find((a) => a.id === id);
    // TODO(convena): delete the bank_accounts row.
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    setRemoving(null);
    setNotice(gone ? `${gone.bank} account removed.` : null);
  }

  return (
    <section aria-labelledby="bank-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5">
      <h3 id="bank-title" className="text-lg font-extrabold text-[#14122B]">
        Your Bank Account
      </h3>
      <p className="mt-1 text-sm text-[#5B5B70]">Add and manage the bank account where you receive payouts.</p>

      <ul className="mt-4 space-y-3">
        {accounts.map((a) => {
          const active = a.id === activeId;
          return (
            <li key={a.id} className={cn("rounded-xl border p-3 sm:p-4", active ? "border-[#CDB7F5] bg-[#FBF8FF]" : "border-[#E4DAF6] bg-white")}>
              <div className="flex items-center gap-3">
                <BankMark bank={a.bank} size="size-12" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-[#14122B]">{a.bank}</p>
                  <p className="text-sm text-[#4A4862]">{a.number}</p>
                  <p className="truncate text-sm text-[#4A4862]">{a.holder}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {active && <span className="rounded-full bg-[#F1EAFE] px-2.5 py-1 text-xs font-bold text-[#5B1FD1]">Active</span>}
                  {a.verified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#D3F2E2] px-2.5 py-1 text-xs font-bold text-[#0B7A3B]">
                      <CircleCheck className="size-3.5" aria-hidden /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1D6] px-2.5 py-1 text-xs font-bold text-[#9A5B00]">
                      <Clock className="size-3.5" aria-hidden /> Pending verification
                    </span>
                  )}
                </div>
                </div>
                <PopoverMenu
                  label={`More actions for ${a.bank} account ${a.number}`}
                  triggerClassName="grid size-9 shrink-0 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                  trigger={<MoreVertical className="size-[18px]" aria-hidden />}
                >
                  {active ? (
                    <p className="px-3 py-2 text-xs text-[#5B5B70]">This is the account payouts go to.</p>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!a.verified}
                        onClick={() => {
                          // TODO(convena): save the active account.
                          setActiveId(a.id);
                          setNotice(`${a.bank} is now your active account.`);
                        }}
                        className={cn(menuItemClass, "disabled:opacity-50")}
                      >
                        <BadgeCheck className="size-4" aria-hidden /> {a.verified ? "Set as active" : "Set as active (verify first)"}
                      </button>
                      <button type="button" onClick={() => setRemoving(a.id)} className={cn(menuItemClass, "text-[#B42318]")}>
                        <Trash2 className="size-4" aria-hidden /> Remove account
                      </button>
                    </>
                  )}
                </PopoverMenu>
              </div>
              {removing === a.id && (
                <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FFE3E1] px-3.5 py-2.5 text-sm text-[#7A1A12]">
                  <p className="font-medium">
                    Remove {a.bank} ({a.number})?
                  </p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setRemoving(null)} className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#14122B] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                      Cancel
                    </button>
                    <button type="button" onClick={() => confirmRemove(a.id)} className="rounded-lg bg-[#B42318] px-3 py-1.5 text-xs font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#B42318] focus-visible:ring-offset-2">
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div role="status" aria-live="polite">
        {notice && <p className="mt-3 rounded-xl bg-[#E4F7EE] px-3.5 py-2.5 text-sm font-medium text-[#0B7A3B]">{notice}</p>}
      </div>

      <div className="mt-3 rounded-xl border border-dashed border-[#B79BF0] bg-[#FBF8FF]">
        <button
          ref={addButton}
          type="button"
          aria-expanded={adding}
          aria-controls={formId}
          onClick={() => {
            setNotice(null);
            setAdding((v) => !v);
          }}
          className="flex w-full items-center gap-3 rounded-xl p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] sm:p-4"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6D28F2]">
            <PlusCircle className="size-6" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-[#6D28F2]">Add Another Bank Account</span>
            <span className="block text-sm text-[#4A4862]">You can add multiple accounts, but only one can be active for payouts at a time.</span>
          </span>
          <ChevronDown className={cn("size-5 shrink-0 text-[#6D28F2] transition-transform", adding && "rotate-180")} aria-hidden />
        </button>

        <form id={formId} hidden={!adding} onSubmit={onSubmit} noValidate className="space-y-4 border-t border-dashed border-[#B79BF0] p-4">
          <div>
            <label htmlFor="bank-name" className="mb-1.5 block text-sm font-bold text-[#14122B]">
              Bank
            </label>
            <div className="relative">
              <select
                ref={bankRef}
                id="bank-name"
                value={bank}
                disabled={pending}
                aria-invalid={errors.bank ? true : undefined}
                aria-describedby={errors.bank ? "bank-name-error" : undefined}
                onChange={(e) => {
                  setBank(e.target.value);
                  setErrors((p) => ({ ...p, bank: "" }));
                }}
                className={cn(field, "cursor-pointer appearance-none pr-9", errors.bank ? bad : ok)}
              >
                <option value="">Select a bank</option>
                {BANKS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#5B5B70]" aria-hidden />
            </div>
            {errors.bank && (
              <p id="bank-name-error" role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
                {errors.bank}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="bank-number" className="mb-1.5 block text-sm font-bold text-[#14122B]">
              Account number
            </label>
            <input
              ref={numberRef}
              id="bank-number"
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              placeholder="10-digit account number"
              value={number}
              disabled={pending}
              aria-invalid={errors.number ? true : undefined}
              aria-describedby={errors.number ? "bank-number-error" : "bank-number-hint"}
              onChange={(e) => {
                setNumber(e.target.value.replace(/\D/g, ""));
                setErrors((p) => ({ ...p, number: "" }));
              }}
              className={cn(field, errors.number ? bad : ok)}
            />
            {errors.number ? (
              <p id="bank-number-error" role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
                {errors.number}
              </p>
            ) : (
              <p id="bank-number-hint" className="mt-1.5 text-xs text-[#5B5B70]">
                The account name must match {organizer.name} or your organization.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={pending}
              onClick={closeForm}
              className="h-11 rounded-xl border border-[#E4DAF6] bg-white px-5 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className="h-11 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-6 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-70"
            >
              {pending ? "Verifying…" : "Add Account"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
