import type { ReactNode } from "react";

/** Right-hand panel for the split auth pages, with the curved edge over the photo. */
export function AuthPanel({
  labelledBy,
  children,
}: {
  labelledBy: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className="relative z-10 flex min-h-screen flex-col bg-[#FDFBFF] px-5 py-10 sm:px-10 lg:justify-start lg:pt-[clamp(2.5rem,12vh,8rem)] lg:pb-12 xl:px-16"
    >
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-y-0 -left-[99px] hidden h-full w-[100px] lg:block"
      >
        <path d="M55 0 C 8 25, 0 65, 90 100 L100 100 L100 0 Z" fill="#FDFBFF" />
      </svg>
      <div className="mx-auto w-full max-w-[40rem]">{children}</div>
    </section>
  );
}
