import type { ReactNode } from "react";

/** The white panel every settings section sits in: an icon, a title and a line about the section, then the content. */
export function AdminSettingsPanel({ id, icon, title, description, children }: { id: string; icon: ReactNode; title: string; description: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="self-start rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]">
      <header className="flex items-center gap-4 border-b border-[#EFE8FA] px-5 py-5 sm:px-8">
        <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6A12B8]">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 id={id} className="text-xl font-extrabold text-[#14122B] sm:text-2xl">
            {title}
          </h2>
          <p className="text-sm text-[#5B5B70] sm:text-base">{description}</p>
        </div>
      </header>
      <div className="p-5 sm:p-8">{children}</div>
    </section>
  );
}
