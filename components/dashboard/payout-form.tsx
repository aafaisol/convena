"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, CheckCircle2, ChevronDown, Landmark, Send } from "lucide-react";

import { requestPayout } from "@/app/actions/payouts";
import { formatEventDate, formatNaira, type BankAccount } from "@/lib/dashboard-data";
import type { PayoutEvent } from "@/lib/dashboard-queries";
import { cn } from "@/lib/utils";

import { BankMark } from "./bank-mark";
import { menuItemClass, PopoverMenu } from "./popover-menu";

const TRIGGER =
  "flex w-full items-center gap-3 rounded-xl border border-[#E4DAF6] bg-white p-2.5 text-left outline-none hover:bg-[#FBF8FF] focus-visible:border-[#6D28F2] focus-visible:ring-2 focus-visible:ring-[#6D28F2]/25";

export function PayoutForm({ events, accounts }: { events: PayoutEvent[]; accounts: BankAccount[] }) {
  const router = useRouter();
  const verified = accounts.filter((a) => a.status === "verified");
  const [slug, setSlug] = useState(events[0]?.slug ?? "");
  const [accountId, setAccountId] = useState((verified.find((a) => a.id) ?? verified[0])?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // After a request the event leaves the list, so fall back to the next one.
  const event = events.find((e) => e.slug === slug) ?? events[0];
  const account = verified.find((a) => a.id === accountId) ?? verified[0];

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    if (!event || !account) return;
    setError(null);
    startTransition(async () => {
      const result = await requestPayout({ eventSlug: event.slug, accountId: account.id });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setNotice(`Payout of ${formatNaira(event.net)} for ${event.title} requested to ${account.bank}. It is pending until it is processed.`);
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="request-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
      <h2 id="request-title" className="text-xl font-extrabold text-[#14122B]">
        Request a Payout
      </h2>
      <p className="mt-1 text-sm text-[#5B5B70]">Once an event has ended, withdraw what it earned to your bank account.</p>

      <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
        <div>
          <p className="mb-1.5 text-sm font-bold text-[#14122B]">Event</p>
          {events.length === 0 ? (
            <p className="rounded-xl bg-[#FBF8FF] px-4 py-4 text-sm text-[#5B5B70]">
              {notice ? "That was your only event with earnings to withdraw." : "Nothing to withdraw yet. Earnings from an event become available after the event has ended."}
            </p>
          ) : (
            <PopoverMenu
              label={`Event. Current: ${event.title}`}
              align="left"
              triggerClassName={TRIGGER}
              panelClassName="w-[min(26rem,calc(100vw-2rem))]"
              trigger={
                <>
                  <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6D28F2]">
                    <CalendarDays className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-[#14122B]">{event.title}</span>
                    <span className="block truncate text-sm text-[#5B5B70]">
                      {formatEventDate(event.date)} &middot; {formatNaira(event.net)} available
                    </span>
                  </span>
                  <ChevronDown className="mr-1 size-5 shrink-0 text-[#14122B]" aria-hidden />
                </>
              }
            >
              <ul>
                {events.map((e) => (
                  <li key={e.slug}>
                    <button
                      type="button"
                      aria-current={e.slug === event.slug ? "true" : undefined}
                      onClick={() => {
                        setSlug(e.slug);
                        setError(null);
                      }}
                      className={cn(menuItemClass, "gap-3 py-2", e.slug === event.slug && "bg-[#F1EAFE]")}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-bold">{e.title}</span>
                        <span className="block truncate text-xs font-normal text-[#5B5B70]">
                          {formatEventDate(e.date)} &middot; {formatNaira(e.net)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </PopoverMenu>
          )}
          {event && (
            <dl className="mt-3 space-y-1.5 rounded-xl bg-[#FBF8FF] px-4 py-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-[#5B5B70]">Ticket sales ({event.orders} {event.orders === 1 ? "order" : "orders"})</dt>
                <dd className="font-semibold text-[#14122B]">{formatNaira(event.gross)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#5B5B70]">Convena fee</dt>
                <dd className="font-semibold text-[#14122B]">&minus;{formatNaira(event.fee)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-[#EFE8FA] pt-1.5">
                <dt className="font-bold text-[#14122B]">You receive</dt>
                <dd className="font-extrabold text-[#14122B]">{formatNaira(event.net)}</dd>
              </div>
            </dl>
          )}
        </div>

        <div>
          <p id="payout-account-label" className="mb-1.5 text-sm font-bold text-[#14122B]">
            Bank account
          </p>
          {!account ? (
            <p className="rounded-xl bg-[#FFF1D6] px-4 py-3 text-sm text-[#9A5B00]">
              {accounts.length === 0 ? "Add a bank account in " : "Your bank account is waiting to be verified. You can manage it in "}
              <Link href="/dashboard/settings/payouts" className="font-bold underline">
                Settings &rsaquo; Payouts
              </Link>
              .
            </p>
          ) : (
            <PopoverMenu
              label={`Bank account. Current: ${account.bank}, ${account.number}`}
              align="left"
              triggerClassName={TRIGGER}
              panelClassName="w-[min(26rem,calc(100vw-2rem))]"
              trigger={
                <>
                  <BankMark bank={account.bank} size="size-11" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-[#14122B]">
                      {account.bank} ({account.currency})
                    </span>
                    <span className="block truncate text-sm text-[#5B5B70]">
                      {account.number} &ndash; {account.holder}
                    </span>
                  </span>
                  <ChevronDown className="mr-1 size-5 shrink-0 text-[#14122B]" aria-hidden />
                </>
              }
            >
              <ul>
                {verified.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      aria-current={a.id === account.id ? "true" : undefined}
                      onClick={() => setAccountId(a.id)}
                      className={cn(menuItemClass, "gap-3 py-2", a.id === account.id && "bg-[#F1EAFE]")}
                    >
                      <BankMark bank={a.bank} />
                      <span className="min-w-0">
                        <span className="block truncate font-bold">
                          {a.bank} ({a.currency})
                        </span>
                        <span className="block truncate text-xs font-normal text-[#5B5B70]">
                          {a.number} &ndash; {a.holder}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </PopoverMenu>
          )}
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-[#FFE3E1] px-3.5 py-2.5 text-sm font-medium text-[#B42318]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending || !event || !account}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] text-sm font-bold text-white outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {pending ? (
            "Requesting…"
          ) : (
            <>
              <Send className="size-4" aria-hidden /> Request Payout
            </>
          )}
        </button>

        <div role="status" aria-live="polite">
          {notice && (
            <p className="flex items-start gap-2 rounded-xl bg-[#E4F7EE] px-3.5 py-2.5 text-sm font-medium text-[#0B7A3B]">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> {notice}
            </p>
          )}
        </div>
        <p className="flex items-center gap-1.5 text-xs text-[#5B5B70]">
          <Landmark className="size-3.5" aria-hidden /> Payouts go only to verified bank accounts saved in your settings.
        </p>
      </form>
    </section>
  );
}
