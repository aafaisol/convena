/* PLACEHOLDER DATA. A deterministic set of 1,248 events so paging, filters and counts behave like a real list.
   Replace with a Supabase query (paged and filtered on the server) once real events exist. */
import { MOCK_TODAY } from "@/lib/dashboard-data";

export const MANAGED_STATUSES = ["Pending Review", "Published", "Ongoing", "Completed", "Cancelled", "Draft"] as const;
export type ManagedStatus = (typeof MANAGED_STATUSES)[number];

export const EVENT_CATEGORIES = [
  "Tech & Innovation",
  "Business & Startup",
  "Creative & Design",
  "Leadership",
  "Education & Training",
  "Community & Social",
  "Music & Entertainment",
] as const;
export type EventCategoryName = string;

export type ManagedEvent = {
  id: string;
  title: string;
  description: string;
  organizer: string;
  organizerInitials: string;
  category: EventCategoryName;
  /** YYYY-MM-DD */
  date: string;
  time: string;
  location: string;
  ticketsSold: number;
  revenue: number;
  status: ManagedStatus;
};

const ORGANIZERS: [string, string][] = [
  ["Fountain University Osogbo", "FU"],
  ["Students Union (Network)", "SU"],
  ["Qalb Creatives", "QC"],
  ["MCAN Lagos Chapter", "MC"],
  ["Skeeli Africa", "SK"],
  ["Lagos Tech Collective", "LT"],
  ["Abuja Founders Club", "AF"],
  ["Ibadan Creatives Hub", "IC"],
  ["Kwara Youth Network", "KY"],
  ["Naija Data Circle", "ND"],
  ["Harmattan Live", "HL"],
  ["Greenfield Academy", "GA"],
];
export const ORGANIZER_NAMES = ORGANIZERS.map(([name]) => name);

const KINDS: { noun: string; category: EventCategoryName; blurb: string }[] = [
  { noun: "Tech Summit", category: "Tech & Innovation", blurb: "A day of talks and demos on building and shipping technology." },
  { noun: "Hackathon", category: "Tech & Innovation", blurb: "Teams build working prototypes over one weekend." },
  { noun: "Startup Pitch Day", category: "Business & Startup", blurb: "Early-stage founders pitch to investors and mentors." },
  { noun: "Founders Meetup", category: "Business & Startup", blurb: "An evening for founders to swap notes and make introductions." },
  { noun: "Design Sprint", category: "Creative & Design", blurb: "A hands-on workshop on solving product problems quickly." },
  { noun: "Creators Fair", category: "Creative & Design", blurb: "Showcase, sell and learn from independent creators." },
  { noun: "Leadership Forum", category: "Leadership", blurb: "Conversations on leading teams, communities and campuses." },
  { noun: "Career Fair", category: "Education & Training", blurb: "Meet employers and learn what they look for in graduates." },
  { noun: "Data Bootcamp", category: "Education & Training", blurb: "A practical introduction to working with data." },
  { noun: "Community Day", category: "Community & Social", blurb: "Volunteering, games and food for the whole neighbourhood." },
  { noun: "Charity Run", category: "Community & Social", blurb: "A friendly run to raise funds for local projects." },
  { noun: "Music Night", category: "Music & Entertainment", blurb: "Live sets from rising artists and a headline act." },
  { noun: "Film Screening", category: "Music & Entertainment", blurb: "A screening of short films followed by a Q&A." },
];
const PLACES = ["Lagos", "Abuja", "Ibadan", "Osogbo", "Ilorin", "Port Harcourt", "Kano", "Enugu", "Benin City", "Virtual"];
const PREFIXES = ["Lagos", "Naija", "Campus", "Future", "Harmattan", "Unity", "Rising", "Horizon", "Pan-African", "Savannah", "Lekki", "Ilorin", "Gateway", "Pioneer"];
const TIMES = ["9:00 AM", "10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM", "6:00 PM"];
const PRICES = [0, 1_000, 2_000, 3_000, 5_000, 7_500, 10_000, 15_000];

export const TOTAL_EVENTS = 1_248;

/** Small seeded generator, so the list is identical on the server and in the browser. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoPlus(base: string, days: number) {
  return new Date(Date.parse(`${base}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

const FIXED: ManagedEvent[] = [
  { id: "EVT-1248", title: "Techfest 2027", description: "A tech and innovation conference for young builders.", organizer: "Fountain University Osogbo", organizerInitials: "FU", category: "Tech & Innovation", date: "2027-01-22", time: "10:00 AM", location: "Lagos", ticketsSold: 2480, revenue: 12_400_000, status: "Published" },
  { id: "EVT-1247", title: "Campus Startup Summit", description: "A gathering of student founders, investors and ecosystem players.", organizer: "Students Union (Network)", organizerInitials: "SU", category: "Business & Startup", date: "2027-02-14", time: "9:00 AM", location: "Abuja", ticketsSold: 1260, revenue: 6_300_000, status: "Published" },
  { id: "EVT-1246", title: "Design Bootcamp 2.0", description: "A hands-on bootcamp for aspiring product designers.", organizer: "Qalb Creatives", organizerInitials: "QC", category: "Creative & Design", date: "2026-12-19", time: "2:00 PM", location: "Virtual", ticketsSold: 320, revenue: 1_600_000, status: "Ongoing" },
  { id: "EVT-1245", title: "Students Leadership Conference", description: "Leadership, service and impact for the next generation.", organizer: "MCAN Lagos Chapter", organizerInitials: "MC", category: "Leadership", date: "2027-03-06", time: "9:00 AM", location: "Ilorin", ticketsSold: 0, revenue: 0, status: "Pending Review" },
  { id: "EVT-1244", title: "AI for Students", description: "A practical workshop on using AI for study, work and productivity.", organizer: "Skeeli Africa", organizerInitials: "SK", category: "Education & Training", date: "2027-03-15", time: "4:00 PM", location: "Virtual", ticketsSold: 0, revenue: 0, status: "Draft" },
];

function build(): ManagedEvent[] {
  const rand = rng(1248);
  // Counts that match the status tabs; the first five rows above already use one each.
  const pool: ManagedStatus[] = [
    ...Array<ManagedStatus>(1_020).fill("Published"),
    ...Array<ManagedStatus>(17).fill("Ongoing"),
    ...Array<ManagedStatus>(41).fill("Pending Review"),
    ...Array<ManagedStatus>(29).fill("Draft"),
    ...Array<ManagedStatus>(123).fill("Completed"),
    ...Array<ManagedStatus>(13).fill("Cancelled"),
  ];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const rows: ManagedEvent[] = [...FIXED];
  pool.forEach((status, k) => {
    const n = FIXED.length + k;
    const kind = pick(KINDS);
    const [organizer, organizerInitials] = pick(ORGANIZERS);
    const edition = rand() < 0.3 ? ` ${2 + Math.floor(rand() * 3)}.0` : rand() < 0.5 ? " 2027" : "";
    const day = Math.floor(rand() * 200);
    const date =
      status === "Ongoing" ? isoPlus("2026-12-17", Math.floor(rand() * 5))
      : status === "Completed" ? isoPlus("2026-06-01", Math.floor(rand() * 200))
      : status === "Cancelled" ? isoPlus("2026-10-01", Math.floor(rand() * 200))
      : isoPlus("2026-12-22", day + 1);
    const price = pick(PRICES);
    const sold =
      status === "Published" ? 20 + Math.floor(rand() * 1_780)
      : status === "Ongoing" ? 100 + Math.floor(rand() * 800)
      : status === "Completed" ? 150 + Math.floor(rand() * 2_350)
      : status === "Cancelled" ? Math.floor(rand() * 120)
      : 0;
    rows.push({
      id: `EVT-${TOTAL_EVENTS - n}`,
      title: `${pick(PREFIXES)} ${kind.noun}${edition}`,
      description: kind.blurb,
      organizer,
      organizerInitials,
      category: kind.category,
      date,
      time: pick(TIMES),
      location: pick(PLACES),
      ticketsSold: sold,
      // Cancelled events are refunded, so they keep no revenue.
      revenue: status === "Cancelled" ? 0 : sold * price,
      status,
    });
  });
  return rows;
}

/** PLACEHOLDER. Newest first. */
export const managedEvents: ManagedEvent[] = build();

/* ---------- Display helpers (kept here so server and client agree) ---------- */

export const CATEGORY_CHIP: Record<string, string> = {
  "Tech & Innovation": "bg-[#F1EAFE] text-[#5B1FD1]",
  "Business & Startup": "bg-[#FBE8F6] text-[#A3189E]",
  "Creative & Design": "bg-[#E4F1FF] text-[#1D5FB8]",
  Leadership: "bg-[#E8EBFF] text-[#3B3FD6]",
  "Education & Training": "bg-[#E4F7EE] text-[#0B7A3B]",
  "Community & Social": "bg-[#FFF1D6] text-[#9A5B00]",
  "Music & Entertainment": "bg-[#FFE6EC] text-[#BE123C]",
  "Music & Concerts": "bg-[#FFE6EC] text-[#BE123C]",
  "Business & Networking": "bg-[#FBE8F6] text-[#A3189E]",
  "Arts & Culture": "bg-[#E4F1FF] text-[#1D5FB8]",
  "Food & Drink": "bg-[#FFF1D6] text-[#9A5B00]",
  "Education & Workshops": "bg-[#E4F7EE] text-[#0B7A3B]",
  "Sports & Fitness": "bg-[#E8EBFF] text-[#3B3FD6]",
  "Faith & Community": "bg-[#FFF1D6] text-[#9A5B00]",
  "Comedy & Entertainment": "bg-[#FFE6EC] text-[#BE123C]",
  "Fashion & Lifestyle": "bg-[#FBE8F6] text-[#A3189E]",
};
export const DEFAULT_CHIP = "bg-[#ECEBF2] text-[#4A4862]";
export const DEFAULT_GRADIENT = "from-[#2A0A5E] to-[#6D28F2]";

export const CATEGORY_GRADIENT: Record<string, string> = {
  "Tech & Innovation": "from-[#2A0A5E] to-[#6D28F2]",
  "Business & Startup": "from-[#3E0A78] to-[#B01DC9]",
  "Creative & Design": "from-[#1E1B6B] to-[#6D5BF2]",
  Leadership: "from-[#2B1460] to-[#5B3FD6]",
  "Education & Training": "from-[#0B4F3B] to-[#12A150]",
  "Community & Social": "from-[#7A3B0B] to-[#E08A1E]",
  "Music & Entertainment": "from-[#6A0F3B] to-[#E11D48]",
  "Music & Concerts": "from-[#6A0F3B] to-[#E11D48]",
  "Business & Networking": "from-[#3E0A78] to-[#B01DC9]",
  "Arts & Culture": "from-[#1E1B6B] to-[#6D5BF2]",
  "Food & Drink": "from-[#7A3B0B] to-[#E08A1E]",
  "Education & Workshops": "from-[#0B4F3B] to-[#12A150]",
  "Sports & Fitness": "from-[#2B1460] to-[#5B3FD6]",
  "Faith & Community": "from-[#7A3B0B] to-[#E08A1E]",
  "Comedy & Entertainment": "from-[#6A0F3B] to-[#E11D48]",
  "Fashion & Lifestyle": "from-[#3E0A78] to-[#B01DC9]",
};

export const DATE_FILTER_BOUNDS = {
  today: MOCK_TODAY,
  in30: isoPlus(MOCK_TODAY, 30),
  ago30: isoPlus(MOCK_TODAY, -30),
};
