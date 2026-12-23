import type { Metadata } from "next";
import { BarChart3, CalendarPlus, Users } from "lucide-react";

import { AuthShowcase } from "@/components/auth/auth-showcase";
import { OrganizerSignup } from "@/components/auth/organizer-signup";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Create organizer account | Convena",
  description:
    "Set up your Convena organizer account to start creating and managing events.",
};

export default function OrganizerSignupPage() {
  return (
    <main className={cn(jakarta.className, "grid min-h-screen grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]")}>
      <AuthShowcase
        image="/images/auth/organizer.jpg"
        imageAlt="An event organizer smiling as he works on a laptop at a Convena event"
        imagePosition="10% 18%"
        mobileLabel="For Event Organizers"
        badge={{ label: "For Event Organizers", Icon: CalendarPlus }}
        heading="Bring your events to life with Convena"
        body="Create, manage and grow your events, reach the right audience and sell tickets seamlessly."
        highlights={[
          { lines: ["Create Events", "in Minutes"], Icon: CalendarPlus },
          { lines: ["Track Sales", "& Attendance"], Icon: BarChart3 },
          { lines: ["Reach a", "Larger Audience"], Icon: Users },
        ]}
      />
      <OrganizerSignup />
    </main>
  );
}
