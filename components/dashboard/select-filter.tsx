import { ChevronDown, type LucideIcon } from "lucide-react";

export const selectWrap =
  "relative flex h-11 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-3 text-sm font-medium text-[#14122B] focus-within:border-[#6D28F2] focus-within:ring-2 focus-within:ring-[#6D28F2]/25";

export function SelectFilter({
  idPrefix,
  label,
  Icon,
  value,
  onChange,
  options,
}: {
  idPrefix: string;
  label: string;
  Icon: LucideIcon;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
}) {
  const id = `${idPrefix}-${label.replace(/\s+/g, "-")}`;
  return (
    <div className={selectWrap}>
      <Icon className="size-4 shrink-0 text-[#6D28F2]" aria-hidden />
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full min-w-0 cursor-pointer appearance-none bg-transparent pr-6 outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" aria-hidden />
    </div>
  );
}
