import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Hammer } from "lucide-react";

import { AdminSettingsPanel } from "@/components/admin/admin-settings-panel";
import { ADMIN_SETTINGS_SECTIONS } from "@/lib/admin-settings-config";

export const metadata: Metadata = { title: "Settings | Convena admin" };

/** Sections that aren't built yet. General, Branding, Payments, Payouts & Bank Details, Fees & Commissions, Notifications and Security have their own pages. */
const OTHERS = ADMIN_SETTINGS_SECTIONS.filter((s) => !["general", "branding", "payments", "payouts", "fees", "notifications", "security"].includes(s.slug));

export function generateStaticParams() {
  return OTHERS.map((s) => ({ section: s.slug }));
}

export default async function AdminSettingsSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const page = OTHERS.find((s) => s.slug === section);
  if (!page) notFound();

  return (
    <AdminSettingsPanel id="section-title" icon={<Hammer className="size-7" strokeWidth={1.75} />} title={page.title} description={page.description}>
      <div className="rounded-2xl border border-dashed border-[#D9C9F7] px-6 py-14 text-center">
        <p className="font-bold text-[#14122B]">This section is coming soon</p>
        <p className="mt-1 text-sm text-[#5B5B70]">It hasn&rsquo;t been built yet.</p>
      </div>
    </AdminSettingsPanel>
  );
}
