import { BookOpen, Briefcase, Cpu, Music, Trophy, Users, type LucideIcon } from "lucide-react";

import type { EventCategory, EventStatus } from "@/lib/dashboard-data";

// Mapped here (not in the data file) because components can't be passed from server to client.
export const CATEGORY: Record<EventCategory, { Icon: LucideIcon; gradient: string }> = {
  technology: { Icon: Cpu, gradient: "from-[#3E0A78] to-[#6D28F2]" },
  sports: { Icon: Trophy, gradient: "from-[#0B7A3B] to-[#2FBF71]" },
  community: { Icon: Users, gradient: "from-[#B01DC9] to-[#F0524D]" },
  business: { Icon: Briefcase, gradient: "from-[#1F3A8A] to-[#5B8DEF]" },
  education: { Icon: BookOpen, gradient: "from-[#C2410C] to-[#F59E0B]" },
  music: { Icon: Music, gradient: "from-[#6D28F2] to-[#F0524D]" },
};

export const STATUS_STYLE: Record<EventStatus, string> = {
  Upcoming: "bg-[#F1EAFE] text-[#5B1FD1]",
  Ongoing: "bg-[#FFF1D6] text-[#9A5B00]",
  Completed: "bg-[#D3F2E2] text-[#0B7A3B]",
  Draft: "bg-[#ECEBF2] text-[#4A4862]",
  "In review": "bg-[#FFF1D6] text-[#9A5B00]",
  Cancelled: "bg-[#FFE3E1] text-[#B42318]",
};

