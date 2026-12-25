import Link from "next/link";
import { CalendarCog, Megaphone, Plus, ScanLine } from "lucide-react";

// Targets below don't exist yet.
const ACTIONS = [
  { href: "/dashboard/events/new", label: "Create New Event", Icon: Plus, primary: true },
  { href: "/dashboard/events", label: "Manage Events", Icon: CalendarCog },
  { href: "/dashboard/tickets?section=check-ins", label: "Check In Attendees", Icon: ScanLine },
  { href: "/dashboard/promote", label: "Promote an Event", Icon: Megaphone },
];

export function QuickActions() {
  return (
    <section aria-labelledby="quick-actions-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-6">
      <h2 id="quick-actions-title" className="text-lg font-extrabold text-[#14122B]">
        Quick Actions
      </h2>
      <ul className="mt-4 space-y-3">
        {ACTIONS.map(({ href, label, Icon, primary }) => (
          <li key={label}>
            <Link
              href={href}
              className={
                primary
                  ? "flex items-center gap-3 rounded-xl bg-gradient-to-r from-[#6D28F2] to-[#8B2BE0] px-4 py-3 text-sm font-bold text-white outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
                  : "flex items-center gap-3 rounded-xl border border-[#E4DAF6] bg-white px-4 py-3 text-sm font-semibold text-[#14122B] outline-none transition-colors hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
              }
            >
              <Icon className={primary ? "size-5" : "size-5 text-[#6D28F2]"} aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
