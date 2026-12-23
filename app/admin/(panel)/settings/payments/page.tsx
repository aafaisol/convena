import type { Metadata } from "next";
import { CreditCard } from "lucide-react";

import { AdminPaymentsSettings } from "@/components/admin/admin-payments-settings";
import { AdminSettingsPanel } from "@/components/admin/admin-settings-panel";

export const metadata: Metadata = { title: "Payments | Convena admin" };

export default function AdminPaymentsSettingsPage() {
  return (
    <AdminSettingsPanel id="payments-title" icon={<CreditCard className="size-7" strokeWidth={1.75} />} title="Payments" description="Set up and manage how users pay for tickets on Convena.">
      <AdminPaymentsSettings />
    </AdminSettingsPanel>
  );
}
