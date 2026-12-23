import Image from "next/image";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export type ShowcaseHighlight = { lines: [string, string]; Icon: LucideIcon };

const logo = (
  <Link
    href="/"
    aria-label="Convena home"
    className="inline-block rounded-lg focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
  >
    <Image
      src="/brand/convena-logo-white.png"
      alt="Convena"
      width={640}
      height={173}
      className="h-10 w-auto sm:h-12"
    />
  </Link>
);

export function AuthShowcase({
  image,
  imageAlt,
  imagePosition = "50% 18%",
  mobileLabel,
  badge,
  heading,
  body,
  highlights,
  stackedHighlights = false,
}: {
  image: string;
  imageAlt: string;
  /** CSS object-position, e.g. "10% 18%". */
  imagePosition?: string;
  /** Short label shown in the banner on small screens. */
  mobileLabel: string;
  badge?: { label: string; Icon: LucideIcon };
  heading: string;
  body: string;
  highlights: ShowcaseHighlight[];
  /** Put each highlight's label under its icon instead of beside it. */
  stackedHighlights?: boolean;
}) {
  return (
    <aside className="relative bg-[#3E0A78]">
      {/* Small screens: compact banner above the form */}
      <div className="flex items-center justify-between gap-4 bg-[linear-gradient(135deg,#3E0A78,#6D28F2)] px-5 py-5 sm:px-8 lg:hidden">
        {logo}
        <p className="text-sm font-semibold text-white/90">{mobileLabel}</p>
      </div>

      {/* Large screens: full-height panel */}
      <div className="relative hidden overflow-hidden lg:sticky lg:top-0 lg:block lg:h-screen">
        <Image
          src={image}
          alt={imageAlt}
          fill
          sizes="46vw"
          className="object-cover"
          style={{ objectPosition: imagePosition }}
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(42,10,94,0.55)_0%,rgba(42,10,94,0)_22%,rgba(62,10,120,0.1)_45%,rgba(62,10,120,0.88)_70%,#3E0A78_100%)]"
        />

        <div className="absolute top-10 left-10 xl:left-14">{logo}</div>

        <div className="absolute inset-x-0 bottom-0 px-10 pb-10 xl:px-14 xl:pb-14">
          {badge && (
            <p className="mb-6 inline-flex items-center gap-2 rounded-lg bg-[#7A1FD4] px-4 py-2.5 text-base font-semibold text-white">
              <badge.Icon className="size-5" aria-hidden />
              {badge.label}
            </p>
          )}
          <h2 className="max-w-lg text-4xl leading-[1.1] font-extrabold tracking-[-0.02em] text-white xl:text-5xl">
            {heading}
          </h2>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-white/90">{body}</p>

          <ul className={stackedHighlights ? "mt-10 flex flex-wrap gap-x-8 gap-y-5" : "mt-8 flex flex-wrap gap-x-5 gap-y-5 xl:flex-nowrap"}>
            {highlights.map(({ lines, Icon }) => (
              <li key={lines.join(" ")} className={stackedHighlights ? "flex w-20 flex-col items-center gap-2.5 text-center" : "flex items-center gap-3"}>
                <span
                  aria-hidden
                  className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/12 ring-1 ring-white/15 backdrop-blur-sm"
                >
                  <Icon className="size-6 text-white" strokeWidth={1.75} />
                </span>
                <span className={stackedHighlights ? "text-sm leading-snug font-medium text-white" : "text-sm leading-snug font-medium whitespace-nowrap text-white"}>
                  {lines[0]}
                  <br />
                  {lines[1]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
