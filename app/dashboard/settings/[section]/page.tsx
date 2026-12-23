import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Hammer } from "lucide-react";

import { EXTRA_SETTINGS_PAGES, SETTINGS_SECTIONS } from "@/lib/settings-sections";

export const metadata: Metadata = {
  title: "Settings | Convena",
  robots: { index: false },
};

/** Sections that have their own page. */
const BUILT = ["profile", "payouts", "security", "notifications", "integrations", "preferences"];

function lookup(slug: string) {
  const section = SETTINGS_SECTIONS.find((s) => s.slug === slug && !BUILT.includes(s.slug));
  if (section) return { title: section.title, description: section.description };
  return EXTRA_SETTINGS_PAGES[slug] ?? null;
}

export function generateStaticParams() {
  return [...SETTINGS_SECTIONS.filter((s) => !BUILT.includes(s.slug)).map((s) => s.slug), ...Object.keys(EXTRA_SETTINGS_PAGES)].map((section) => ({ section }));
}

export default async function SettingsSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const page = lookup(section);
  if (!page) notFound();

  return (
    <section aria-labelledby="section-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-6 sm:p-8">
      <h2 id="section-title" className="text-2xl font-extrabold text-[#14122B]">
        {page.title}
      </h2>
      <p className="mt-1 text-[#5B5B70]">{page.description}</p>
      <div className="mt-8 rounded-2xl border border-dashed border-[#D9C9F7] px-6 py-14 text-center">
        <Hammer className="mx-auto size-8 text-[#6D28F2]" aria-hidden />
        <p className="mt-3 font-bold text-[#14122B]">This section is coming soon</p>
        <p className="mt-1 text-sm text-[#5B5B70]">It hasn&rsquo;t been built yet.</p>
      </div>
    </section>
  );
}
