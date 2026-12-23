const TINT: Record<string, string> = {
  GTBank: "bg-[#E8590C]",
  "Access Bank": "bg-[#1F3A8A]",
};

/** A small coloured badge with the bank's initials. These are not the banks' logos. */
export function BankMark({ bank, size = "size-10" }: { bank: string; size?: string }) {
  const words = bank.split(" ");
  const letters = (words.length > 1 ? words.map((w) => w[0]).join("") : bank).slice(0, 2).toUpperCase();
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-lg text-xs font-extrabold text-white ${size} ${TINT[bank] ?? "bg-[#6A12B8]"}`}>
      {letters}
    </span>
  );
}
