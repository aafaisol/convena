import type { Metadata } from "next";

import { PayoutsSettingsView } from "@/components/dashboard/payouts-settings-view";

export const metadata: Metadata = {
  title: "Payouts & Bank Details | Convena",
  robots: { index: false },
};

export default function PayoutsSettingsPage() {
  return <PayoutsSettingsView />;
}
