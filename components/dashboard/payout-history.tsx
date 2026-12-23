"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Copy, Eye, Filter, MoreVertical, Search } from "lucide-react";

import { bankAccounts, formatClock, formatNaira, formatShortDate, type BankAccount, type Payout, type PayoutStatus } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

import { BankMark } from "./bank-mark";
import { menuItemClass, PopoverMenu } from "./popover-menu";
import { SelectFilter, selectWrap } from "./select-filter";

const STATUS_STYLE: Record<PayoutStatus, string> = {
  Pending: "bg-[#FFF1D6] text-[#9A5B00]",
  Completed: "bg-[#D3F2E2] text-[#0B7A3B]",
  Failed: "bg-[#FFE3E1] text-[#B42318]",
};

const UNKNOWN_ACCOUNT: BankAccount = { id: "", bank: "Bank account", currency: "NGN", number: "", holder: "" };

const when = (iso: string) => `${formatShortDate(iso)}, ${formatClock(iso)}`;

/** In the narrower settings card the date and time sit on two lines so every column fits. */
function When({ iso, stacked }: { iso: string; stacked: boolean }) {
  if (!stacked) return <>{when(iso)}</>;
  return (
    <>
      <span className="block whitespace-nowrap">{formatShortDate(iso)}</span>
      <span className="block whitespace-nowrap text-xs">{formatClock(iso)}</span>
    </>
  );
}

export function PayoutHistory({ payouts, accounts = bankAccounts, variant = "page" }: { payouts: Payout[]; accounts?: BankAccount[]; variant?: "page" | "settings" }) {
  const inSettings = variant === "settings";
  const px = inSettings ? "px-2" : "px-3";
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/,/g, "");
    return payouts.filter((p) => {
      const account = accounts.find((a) => a.id === p.accountId) ?? UNKNOWN_ACCOUNT;
      if (status !== "all" && p.status !== status) return false;
      if (!q) return true;
      return [p.id, account.bank, account.number, String(p.amount)].some((v) => v.toLowerCase().includes(q));
    });
  }, [payouts, accounts, query, status]);

  return (
    <section aria-labelledby="history-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="history-title" className="text-xl font-extrabold text-[#14122B]">
            Payout History
          </h2>
          <p className="mt-1 text-sm text-[#5B5B70]">
            {inSettings ? "A record of all your withdrawal requests and payouts." : "Track all your withdrawal requests and payout activities."}
          </p>
        </div>
        <div
          className={cn(
            "grid w-full grid-cols-[minmax(0,1fr)] gap-3",
            // The settings card is narrower, so its controls only shrink-wrap on wide screens.
            inSettings ? "sm:grid-cols-[minmax(0,1fr)_11rem] xl:w-auto xl:grid-cols-[14rem_11rem]" : "sm:w-auto sm:grid-cols-[16rem_11rem]",
          )}
        >
          <form role="search" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="payouts-search" className="sr-only">
              Search payouts
            </label>
            <div className={selectWrap}>
              <Search className="size-4 shrink-0 text-[#5B5B70]" aria-hidden />
              <input
                id="payouts-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search payouts…"
                className="w-0 min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8A86A0]"
              />
            </div>
          </form>
          <SelectFilter
            idPrefix="payouts"
            label="Status"
            Icon={Filter}
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All Statuses" },
              { value: "Pending", label: "Pending" },
              { value: "Completed", label: "Completed" },
              { value: "Failed", label: "Failed" },
            ]}
          />
        </div>
      </div>

      <div className="relative -mx-5 mt-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
        <table className={cn("w-full text-left text-sm", inSettings ? "min-w-[36rem]" : "min-w-[54rem]")}>
          <caption className="sr-only">Payout requests, newest first</caption>
          <thead>
            <tr className="bg-[#F6F1FD] text-xs font-bold text-[#14122B]">
              <th scope="col" className={cn("rounded-l-xl py-3", inSettings ? "px-3" : "px-4")}>Payout ID</th>
              <th scope="col" className={cn(px, "py-3")}>Amount</th>
              <th scope="col" className={cn(px, "py-3")}>Bank Account</th>
              <th scope="col" className={cn(px, "py-3")}>Requested On</th>
              <th scope="col" className={cn(px, "py-3")}>Processed On</th>
              <th scope="col" className={cn(px, "py-3")}>Status</th>
              <th scope="col" className={cn("rounded-r-xl py-3 text-right", inSettings ? "px-3" : "px-4")}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE8FA]">
            {rows.map((p) => {
              const account = accounts.find((a) => a.id === p.accountId) ?? UNKNOWN_ACCOUNT;
              return (
                <tr key={p.id}>
                  <th scope="row" className={cn("py-4 font-normal", inSettings ? "px-3" : "px-4")}>
                    <span className="whitespace-nowrap rounded-lg bg-[#F1EAFE] px-2.5 py-1.5 text-xs font-bold text-[#5B1FD1]">{p.id}</span>
                    {p.eventTitle && <span className="mt-1 block max-w-[14rem] truncate text-xs text-[#5B5B70]">{p.eventTitle}</span>}
                  </th>
                  <td className={cn("whitespace-nowrap py-4 font-bold text-[#14122B]", px)}>{formatNaira(p.amount)}</td>
                  <td className={cn("py-4", px)}>
                    <div className="flex items-center gap-2.5">
                      <BankMark bank={account.bank} size={inSettings ? "size-9" : "size-10"} />
                      <div>
                        <p className="whitespace-nowrap font-bold text-[#14122B]">{account.bank}</p>
                        <p className="text-xs text-[#5B5B70]">{account.number}</p>
                      </div>
                    </div>
                  </td>
                  <td className={cn("py-4 text-[#4A4862]", px, !inSettings && "whitespace-nowrap")}>
                    <When iso={p.requestedAt} stacked={inSettings} />
                  </td>
                  <td className={cn("py-4 text-[#4A4862]", px, !inSettings && "whitespace-nowrap")}>
                    {p.processedAt ? (
                      <When iso={p.processedAt} stacked={inSettings} />
                    ) : (
                      <>
                        <span aria-hidden>&mdash;</span>
                        <span className="sr-only">Not processed yet</span>
                      </>
                    )}
                  </td>
                  <td className={cn("py-4", px)}>
                    <span className={cn("inline-block rounded-full px-3 py-1 text-xs font-bold", STATUS_STYLE[p.status])}>{p.status}</span>
                  </td>
                  <td className={cn("py-4", inSettings ? "px-3" : "px-4")}>
                    <div className="flex items-center justify-end gap-1">
                      {!inSettings && <Link
                        href={`/dashboard/payouts/${p.id}`}
                        aria-label={`View payout ${p.id}`}
                        className="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                      >
                        <Eye className="size-[18px]" aria-hidden />
                      </Link>}
                      <PopoverMenu
                        label={`More actions for payout ${p.id}`}
                        triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                        trigger={<MoreVertical className="size-[18px]" aria-hidden />}
                      >
                        <Link href={`/dashboard/payouts/${p.id}`} className={menuItemClass}>
                          <Eye className="size-4" aria-hidden /> View details
                        </Link>
                        <button type="button" onClick={() => void navigator.clipboard?.writeText(p.id)} className={menuItemClass}>
                          <Copy className="size-4" aria-hidden /> Copy payout ID
                        </button>
                      </PopoverMenu>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {rows.length === 0 && (
        <div className="py-12 text-center">
          <p className="font-bold text-[#14122B]">{payouts.length === 0 ? "No payouts yet" : "No payouts match"}</p>
          <p className="mt-1 text-sm text-[#5B5B70]">
            {payouts.length === 0 ? "When you request a payout, it shows up here with its status." : "Try a different search or status."}
          </p>
        </div>
      )}
    </section>
  );
}
