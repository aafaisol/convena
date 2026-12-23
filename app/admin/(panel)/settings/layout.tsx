import type { ReactNode } from "react";

import { AdminSettingsNav } from "@/components/admin/admin-settings-nav";

export default function AdminSettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[96rem] grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)]">
      <AdminSettingsNav />
      {/* "contents": the page's sections become grid items, so one can span both columns (Payouts & Bank Details does). */}
      <div className="contents">{children}</div>
    </div>
  );
}
