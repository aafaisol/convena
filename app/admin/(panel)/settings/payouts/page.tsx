import type { Metadata } from "next";
import { Landmark } from "lucide-react";

import { OrganizerBankAccounts, PayoutSettingsPanelBody } from "@/components/admin/admin-payout-settings";
import { AdminSettingsPanel } from "@/components/admin/admin-settings-panel";

export const metadata: Metadata = { title: "Payouts & Bank Details | Convena admin" };

/** Two grid items of the settings layout: the panel next to the section list, then the accounts table across the full width. */
export default function AdminPayoutSettingsPage() {
  return (
    <>
      <AdminSettingsPanel id="payouts-title" icon={<Landmark className="size-7" strokeWidth={1.75} />} title="Payouts & Bank Details" description="Manage how organizer earnings are settled and configure payout rules.">
        <PayoutSettingsPanelBody />
      </AdminSettingsPanel>
      <OrganizerBankAccounts className="lg:col-span-2" />
    </>
  );
}
