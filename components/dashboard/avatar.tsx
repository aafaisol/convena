const COLORS = [
  "from-[#6D28F2] to-[#B01DC9]",
  "from-[#B01DC9] to-[#F0524D]",
  "from-[#1F3A8A] to-[#5B8DEF]",
  "from-[#0B7A3B] to-[#2FBF71]",
  "from-[#C2410C] to-[#F59E0B]",
];

function initials(name: string) {
  return name
    .replace(/\(.*\)/, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function colorFor(name: string) {
  let h = 0;
  for (const ch of name.replace(/\(.*\)/, "").trim()) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return COLORS[h % COLORS.length];
}

/** Initials in a coloured circle, until real profile photos exist. */
export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br text-xs font-bold text-white ${colorFor(name)}`}>
      {initials(name)}
    </span>
  );
}
