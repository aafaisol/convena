import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

import { cn } from "@/lib/utils";

function PageButton({
  label,
  children,
  onClick,
  disabled,
  current,
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  current?: boolean;
}) {
  return (
    <li>
      <button
        type="button"
        aria-label={label}
        aria-current={current ? "page" : undefined}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          "grid h-9 min-w-9 place-items-center rounded-lg border px-2 sm:h-10 sm:min-w-10 text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40",
          current ? "border-[#6A12B8] bg-[#6A12B8] text-white" : "border-[#E4DAF6] bg-white text-[#14122B] hover:bg-[#F1EAFE]",
        )}
      >
        {children}
      </button>
    </li>
  );
}

/** Every page when there are few, otherwise the first, the last and the neighbours of the current page, with gaps as null. */
function pageList(page: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const keep = new Set([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => keep.add(n));
  if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => keep.add(n));
  const sorted = [...keep].filter((n) => n >= 1 && n <= pages).sort((x, y) => x - y);
  const out: (number | null)[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination">
      <ul className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <PageButton label="First page" disabled={page === 1} onClick={() => onChange(1)}>
          <ChevronsLeft className="size-4" aria-hidden />
        </PageButton>
        <PageButton label="Previous page" disabled={page === 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft className="size-4" aria-hidden />
        </PageButton>
        {pageList(page, pages).map((n, i) =>
          n === null ? (
            <li key={`gap-${i}`} aria-hidden className="grid size-6 place-items-center text-sm font-bold text-[#5B5B70]">
              &hellip;
            </li>
          ) : (
            <PageButton key={n} label={`Page ${n}`} current={n === page} onClick={() => onChange(n)}>
              {n}
            </PageButton>
          ),
        )}
        <PageButton label="Next page" disabled={page === pages} onClick={() => onChange(page + 1)}>
          <ChevronRight className="size-4" aria-hidden />
        </PageButton>
        <PageButton label="Last page" disabled={page === pages} onClick={() => onChange(pages)}>
          <ChevronsRight className="size-4" aria-hidden />
        </PageButton>
      </ul>
    </nav>
  );
}
