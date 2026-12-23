import { Info } from "lucide-react";

import { formatNaira } from "@/lib/dashboard-data";

export function PayoutOverview({ revenue, earnings, fee }: { revenue: number; earnings: number; fee: number }) {
  const rate = revenue > 0 ? fee / revenue : 0;
  const feePct = Math.round(rate * 100);
  const R = 52;
  const C = 2 * Math.PI * R;
  const feeLen = rate * C;

  return (
    <section aria-labelledby="overview-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
      <h2 id="overview-title" className="text-xl font-extrabold text-[#14122B]">
        Payout Overview
      </h2>
      <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-6">
        <div className="relative mx-auto size-48 shrink-0 sm:mx-0">
          <svg
            viewBox="0 0 140 140"
            className="size-full -rotate-90"
            role="img"
            aria-label={`Your earnings ${100 - feePct}% (${formatNaira(earnings)}), Convena fee ${feePct}% (${formatNaira(fee)})`}
          >
            <circle cx="70" cy="70" r={R} fill="none" stroke="#6A12B8" strokeWidth="20" />
            <circle cx="70" cy="70" r={R} fill="none" stroke="#D9B8F7" strokeWidth="20" strokeDasharray={`${feeLen} ${C}`} strokeDashoffset={-(C - feeLen)} />
          </svg>
          <div className="absolute inset-0 grid place-items-center px-10 text-center">
            <div>
              <p className="text-base font-extrabold leading-tight text-[#14122B]">{formatNaira(revenue)}</p>
              <p className="text-xs text-[#5B5B70]">Total Revenue</p>
            </div>
          </div>
        </div>

        <div className="min-w-[16rem] flex-1">
          <ul className="space-y-3.5 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2.5 text-[#14122B]">
                <span aria-hidden className="size-3.5 rounded-md bg-[#6A12B8]" /> Your Earnings ({100 - feePct}%)
              </span>
              <span className="font-bold text-[#14122B]">{formatNaira(earnings)}</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2.5 text-[#14122B]">
                <span aria-hidden className="size-3.5 rounded-md bg-[#D9B8F7]" /> Convena Fee ({feePct}%)
              </span>
              <span className="font-bold text-[#14122B]">{formatNaira(fee)}</span>
            </li>
          </ul>
          <p className="mt-5 flex items-start gap-2.5 rounded-xl bg-[#F1EAFE] px-4 py-3 text-sm text-[#4A4862]">
            <Info className="mt-0.5 size-4 shrink-0 text-[#6D28F2]" aria-hidden />
            {revenue > 0 ? `Convena kept ${feePct}% of ticket sales in this period.` : "Convena charges a platform fee on ticket sales. Your split shows here once you make a sale."}
          </p>
        </div>
      </div>
    </section>
  );
}
