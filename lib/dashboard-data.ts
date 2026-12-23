/* PLACEHOLDER DATA. Replace each export with a Supabase query once events and orders exist. */

export const organizer = {
  name: "Faisol Abdulakeem",
  firstName: "Faisol",
  initials: "FA",
  email: "faisol@example.com",
};

/* ---------- Formatting ---------- */

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

export function formatNaira(amount: number) {
  return naira.format(amount);
}

const eventDate = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function formatEventDate(iso: string) {
  if (!iso) return "Date not set";
  return eventDate.format(new Date(`${iso}T00:00:00Z`));
}

/* ---------- Summary cards ---------- */

export type StatKey = "events" | "tickets" | "attendees" | "revenue";

export const stats: {
  key: StatKey;
  label: string;
  value: number;
  currency?: boolean;
  delta: string;
}[] = [
  { key: "events", label: "Total Events", value: 12, delta: "+3" },
  { key: "tickets", label: "Tickets Sold", value: 2847, delta: "+18%" },
  { key: "attendees", label: "Total Attendees", value: 2631, delta: "+16%" },
  { key: "revenue", label: "Total Revenue", value: 4275000, currency: true, delta: "+22%" },
];

/* ---------- Event performance chart ---------- */

export type SeriesPoint = { label: string; value: number };
export type RangeKey = "7" | "30" | "90";

export const RANGES: { key: RangeKey; label: string }[] = [
  { key: "7", label: "Last 7 Days" },
  { key: "30", label: "Last 30 Days" },
  { key: "90", label: "Last 90 Days" },
];

// Fixed "today" for the mock data (20 Dec 2026), so nothing here reads the clock.
const TODAY_UTC = Date.UTC(2026, 11, 20);
const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function labelFor(daysAgo: number) {
  return shortDate.format(new Date(TODAY_UTC - daysAgo * 86_400_000));
}

// 31 daily values, 20 Nov to 20 Dec. The peak is 842 on 14 Dec.
const LAST_31_DAYS = [
  40, 85, 150, 210, 270, 260, 240, 255, 300, 340, 390, 430, 420, 380, 340, 310,
  330, 400, 470, 520, 560, 600, 680, 760, 842, 720, 640, 560, 590, 640, 600,
];

// 59 earlier days, generated with a fixed seed so the chart is the same every time.
function earlierDays(count: number) {
  let seed = 7;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: count }, (_, k) =>
    Math.max(20, Math.round(120 + 90 * Math.sin(k / 5.5) + (random() - 0.5) * 80 + (k / count) * 40)),
  );
}

const values90 = [...earlierDays(59), ...LAST_31_DAYS];
const points90: SeriesPoint[] = values90.map((value, k) => ({
  label: labelFor(values90.length - 1 - k),
  value,
}));

// 90 older days (before the 90 above) so the Analytics page can compare a period with the one before it.
function olderDays(count: number) {
  let seed = 11;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: count }, (_, k) =>
    Math.max(20, Math.round(110 + 80 * Math.sin(k / 6.5) + (random() - 0.5) * 70 + (k / count) * 30)),
  );
}

/** PLACEHOLDER. 180 daily ticket totals, oldest first. The last one is MOCK_TODAY. */
export const dailyTickets: number[] = [...olderDays(90), ...values90];

/** "Dec 14, 2026" for the day `daysAgo` days before MOCK_TODAY. */
export function longDayLabel(daysAgo: number) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
    new Date(TODAY_UTC - daysAgo * 86_400_000),
  );
}

/** "Dec 14" for the day `daysAgo` days before MOCK_TODAY. */
export function dayLabel(daysAgo: number) {
  return labelFor(daysAgo);
}

export const performanceSeries: Record<RangeKey, SeriesPoint[]> = {
  "7": points90.slice(-7),
  "30": points90.slice(-31),
  "90": points90,
};

/* ---------- Events ---------- */

export type EventStatus = "Upcoming" | "Ongoing" | "Completed" | "Draft" | "In review" | "Cancelled";
export type EventCategory =
  | "technology"
  | "sports"
  | "community"
  | "business"
  | "education"
  | "music";

export type DashboardEvent = {
  slug: string;
  title: string;
  category: EventCategory;
  /** Label shown on the category chip */
  categoryLabel: string;
  /** YYYY-MM-DD */
  date: string;
  /** YYYY-MM-DD the event ends (same as date for one-day events) */
  endDate?: string;
  /** Display text, e.g. "10:00 AM – 4:00 PM" */
  time: string;
  sold: number;
  capacity: number;
  /** Naira */
  revenue: number;
  status: EventStatus;
};

export const events: DashboardEvent[] = [
  { slug: "sarelo-fellowship-demo-day", title: "Sarelo Fellowship Demo Day", category: "music", categoryLabel: "Tech & Innovation", date: "2026-12-27", time: "10:00 AM – 4:00 PM", sold: 842, capacity: 1000, revenue: 1263000, status: "Upcoming" },
  { slug: "fu-techfest-2026", title: "FU Techfest 2026", category: "technology", categoryLabel: "Conference", date: "2026-12-19", time: "9:00 AM – 5:00 PM", sold: 1420, capacity: 1500, revenue: 2130000, status: "Completed" },
  { slug: "campus-champions-league", title: "Campus Champions League", category: "sports", categoryLabel: "Sports", date: "2026-12-09", time: "4:00 PM – 8:00 PM", sold: 585, capacity: 600, revenue: 882000, status: "Completed" },
  { slug: "year-end-hackathon", title: "Year-End Hackathon", category: "technology", categoryLabel: "Tech & Innovation", date: "2026-12-20", time: "9:00 AM – 9:00 PM", sold: 310, capacity: 400, revenue: 465000, status: "Ongoing" },
  { slug: "lagos-product-design-meetup", title: "Lagos Product Design Meetup", category: "business", categoryLabel: "Meetup", date: "2027-01-09", time: "2:00 PM – 6:00 PM", sold: 128, capacity: 300, revenue: 384000, status: "Upcoming" },
  { slug: "osogbo-creators-weekend", title: "Osogbo Creators Weekend", category: "community", categoryLabel: "Community", date: "2027-01-23", time: "10:00 AM – 6:00 PM", sold: 64, capacity: 250, revenue: 160000, status: "Upcoming" },
  { slug: "founders-roundtable", title: "Founders Roundtable", category: "business", categoryLabel: "Business", date: "2027-02-06", time: "11:00 AM – 2:00 PM", sold: 41, capacity: 120, revenue: 205000, status: "Upcoming" },
  { slug: "freshers-welcome-night", title: "Freshers' Welcome Night", category: "music", categoryLabel: "Music & Entertainment", date: "2026-11-28", time: "6:00 PM – 11:00 PM", sold: 740, capacity: 800, revenue: 740000, status: "Completed" },
  { slug: "career-fair-2026", title: "Career Fair 2026", category: "education", categoryLabel: "Education", date: "2026-11-14", time: "10:00 AM – 4:00 PM", sold: 460, capacity: 500, revenue: 230000, status: "Completed" },
  { slug: "startup-pitch-night", title: "Startup Pitch Night", category: "business", categoryLabel: "Business", date: "2026-10-30", time: "5:00 PM – 8:00 PM", sold: 210, capacity: 250, revenue: 420000, status: "Completed" },
  { slug: "design-sprint-workshop", title: "Design Sprint Workshop", category: "education", categoryLabel: "Workshop", date: "2026-10-17", time: "9:00 AM – 3:00 PM", sold: 95, capacity: 100, revenue: 285000, status: "Completed" },
  { slug: "alumni-homecoming", title: "Alumni Homecoming", category: "community", categoryLabel: "Community", date: "2026-10-03", time: "12:00 PM – 6:00 PM", sold: 380, capacity: 450, revenue: 570000, status: "Completed" },
];

/** Unpublished events. Shown only on the Events page's Drafts tab, not counted in "All Events". */
export const drafts: DashboardEvent[] = [
  { slug: "women-in-tech-summit", title: "Women in Tech Summit", category: "technology", categoryLabel: "Conference", date: "2027-02-06", time: "9:00 AM – 4:00 PM", sold: 0, capacity: 300, revenue: 0, status: "Draft" },
];

/** The fixed "today" used by the mock data (see performanceSeries). */
export const MOCK_TODAY = "2026-12-20";

/* ---------- Tickets (per event) ---------- */

export type TicketStatus = "Active" | "Paused" | "Sold out" | "Draft";

export type TicketType = {
  id: string;
  name: string;
  description: string;
  /** Naira */
  price: number;
  quantity: number;
  sold: number;
  status: TicketStatus;
  /** Which icon the row uses (mapped to a component inside the client component) */
  icon: "general" | "premium";
};

/** Events that are still selling. Completed events and drafts are not listed on the Tickets page. */
export const ticketEvents: { slug: string; venue: string; types: TicketType[] }[] = [
  {
    slug: "sarelo-fellowship-demo-day",
    venue: "Fountain University Auditorium",
    types: [
      { id: "sarelo-general", name: "General Admission", description: "Access to the main event and exhibitions.", price: 5000, quantity: 1500, sold: 1263, status: "Active", icon: "general" },
      { id: "sarelo-vip", name: "VIP", description: "Front-row seating, VIP lounge and event merchandise.", price: 20000, quantity: 300, sold: 240, status: "Active", icon: "premium" },
      { id: "sarelo-student", name: "Student", description: "Discounted access for full-time students.", price: 2000, quantity: 1800, sold: 1344, status: "Active", icon: "premium" },
    ],
  },
  {
    slug: "year-end-hackathon",
    venue: "Fountain University ICT Centre",
    types: [
      { id: "hack-participant", name: "Participant", description: "Build with a team. Meals and workspace included.", price: 1500, quantity: 300, sold: 250, status: "Active", icon: "general" },
      { id: "hack-spectator", name: "Spectator", description: "Watch the demos and final judging.", price: 500, quantity: 100, sold: 60, status: "Paused", icon: "premium" },
    ],
  },
  {
    slug: "lagos-product-design-meetup",
    venue: "Yaba Tech Hub, Lagos",
    types: [
      { id: "lpd-standard", name: "Standard", description: "Talks, networking and refreshments.", price: 3000, quantity: 250, sold: 100, status: "Active", icon: "general" },
      { id: "lpd-workshop", name: "Workshop Pass", description: "Everything in Standard plus the hands-on workshop.", price: 8000, quantity: 50, sold: 28, status: "Active", icon: "premium" },
    ],
  },
  {
    slug: "osogbo-creators-weekend",
    venue: "Osogbo Cultural Centre",
    types: [
      { id: "ocw-day", name: "Day Pass", description: "Entry for one day of the weekend.", price: 2000, quantity: 200, sold: 54, status: "Active", icon: "general" },
      { id: "ocw-weekend", name: "Weekend Pass", description: "Entry for both days.", price: 3500, quantity: 50, sold: 10, status: "Active", icon: "premium" },
    ],
  },
  {
    slug: "founders-roundtable",
    venue: "Ibadan Business Club",
    types: [
      { id: "fr-founder", name: "Founder", description: "Seat at the roundtable for early-stage founders.", price: 5000, quantity: 100, sold: 21, status: "Active", icon: "general" },
      { id: "fr-investor", name: "Investor", description: "Reserved seating and the investor lunch.", price: 10000, quantity: 20, sold: 20, status: "Sold out", icon: "premium" },
    ],
  },
];

/* ---------- Orders ---------- */

export type OrderStatus = "Completed" | "Pending" | "Cancelled";

export type Order = {
  id: string;
  buyer: string;
  email: string;
  eventSlug: string;
  /** Name of the ticket type bought, e.g. "VIP" */
  ticketType: string;
  quantity: number;
  /** Naira */
  amount: number;
  /** Convena's commission on this order, in naira */
  fee: number;
  /** Local (Lagos) time, "YYYY-MM-DDTHH:mm", no offset */
  placedAt: string;
  status: OrderStatus;
};

/** PLACEHOLDER. Newest first. */
export const orders: Order[] = [
  { id: "CNV-827493", buyer: "Adebayo Yusuf", email: "adebayo@gmail.com", eventSlug: "sarelo-fellowship-demo-day", ticketType: "General", quantity: 1, amount: 5000, fee: 0, placedAt: "2026-12-20T11:24", status: "Completed" },
  { id: "CNV-827492", buyer: "Zainab Ibrahim", email: "zainabibrahim@gmail.com", eventSlug: "sarelo-fellowship-demo-day", ticketType: "VIP", quantity: 2, amount: 40000, fee: 0, placedAt: "2026-12-20T11:02", status: "Completed" },
  { id: "CNV-827491", buyer: "Mubarak Sanni", email: "mubarak.sanni@gmail.com", eventSlug: "fu-techfest-2026", ticketType: "Student", quantity: 1, amount: 2000, fee: 0, placedAt: "2026-12-19T18:47", status: "Completed" },
  { id: "CNV-827490", buyer: "Aisha Salihu", email: "aisha.salihu@gmail.com", eventSlug: "campus-champions-league", ticketType: "General", quantity: 3, amount: 15000, fee: 0, placedAt: "2026-12-19T14:31", status: "Completed" },
  { id: "CNV-827489", buyer: "Ridwan Alabi", email: "ridwanalabi@gmail.com", eventSlug: "sarelo-fellowship-demo-day", ticketType: "VIP", quantity: 1, amount: 20000, fee: 0, placedAt: "2026-12-19T13:14", status: "Pending" },
  { id: "CNV-827488", buyer: "Hafsat Bello", email: "hafsatbello@gmail.com", eventSlug: "osogbo-creators-weekend", ticketType: "Day Pass", quantity: 1, amount: 2000, fee: 0, placedAt: "2026-12-18T22:09", status: "Cancelled" },
  { id: "CNV-827487", buyer: "Tunde Adeyemi", email: "tunde.adeyemi@gmail.com", eventSlug: "year-end-hackathon", ticketType: "Participant", quantity: 1, amount: 1500, fee: 0, placedAt: "2026-12-18T17:55", status: "Completed" },
  { id: "CNV-827486", buyer: "Blessing Okafor", email: "blessing.okafor@gmail.com", eventSlug: "lagos-product-design-meetup", ticketType: "Standard", quantity: 2, amount: 6000, fee: 0, placedAt: "2026-12-18T15:20", status: "Completed" },
  { id: "CNV-827485", buyer: "Ibrahim Lawal", email: "ibrahim.lawal@gmail.com", eventSlug: "fu-techfest-2026", ticketType: "General", quantity: 1, amount: 3000, fee: 0, placedAt: "2026-12-18T12:42", status: "Completed" },
  { id: "CNV-827484", buyer: "Khadijah Musa", email: "khadijah.musa@gmail.com", eventSlug: "sarelo-fellowship-demo-day", ticketType: "Student", quantity: 1, amount: 2000, fee: 0, placedAt: "2026-12-17T20:11", status: "Completed" },
  { id: "CNV-827483", buyer: "Emeka Nwosu", email: "emeka.nwosu@gmail.com", eventSlug: "founders-roundtable", ticketType: "Investor", quantity: 1, amount: 10000, fee: 0, placedAt: "2026-12-17T16:05", status: "Completed" },
  { id: "CNV-827482", buyer: "Fatima Abubakar", email: "fatima.abubakar@gmail.com", eventSlug: "osogbo-creators-weekend", ticketType: "Weekend Pass", quantity: 1, amount: 3500, fee: 0, placedAt: "2026-12-17T09:48", status: "Pending" },
  { id: "CNV-827481", buyer: "Oluwaseun Bakare", email: "oluwaseun.bakare@gmail.com", eventSlug: "campus-champions-league", ticketType: "General", quantity: 4, amount: 20000, fee: 0, placedAt: "2026-12-16T19:30", status: "Completed" },
  { id: "CNV-827480", buyer: "Halima Garba", email: "halima.garba@gmail.com", eventSlug: "sarelo-fellowship-demo-day", ticketType: "General", quantity: 2, amount: 10000, fee: 0, placedAt: "2026-12-16T11:12", status: "Completed" },
  { id: "CNV-827479", buyer: "Segun Ogunleye", email: "segun.ogunleye@gmail.com", eventSlug: "year-end-hackathon", ticketType: "Spectator", quantity: 1, amount: 500, fee: 0, placedAt: "2026-12-15T21:03", status: "Cancelled" },
  { id: "CNV-827478", buyer: "Maryam Yakubu", email: "maryam.yakubu@gmail.com", eventSlug: "lagos-product-design-meetup", ticketType: "Workshop Pass", quantity: 1, amount: 8000, fee: 0, placedAt: "2026-12-15T14:27", status: "Completed" },
  { id: "CNV-827477", buyer: "Chinedu Obi", email: "chinedu.obi@gmail.com", eventSlug: "fu-techfest-2026", ticketType: "General", quantity: 3, amount: 9000, fee: 0, placedAt: "2026-12-14T10:58", status: "Completed" },
  { id: "CNV-827476", buyer: "Rukayat Lasisi", email: "rukayat.lasisi@gmail.com", eventSlug: "sarelo-fellowship-demo-day", ticketType: "VIP", quantity: 1, amount: 20000, fee: 0, placedAt: "2026-12-14T08:40", status: "Completed" },
  { id: "CNV-827475", buyer: "Daniel Eze", email: "daniel.eze@gmail.com", eventSlug: "founders-roundtable", ticketType: "Founder", quantity: 1, amount: 5000, fee: 0, placedAt: "2026-12-13T17:19", status: "Completed" },
  { id: "CNV-827474", buyer: "Sadiq Olanrewaju", email: "sadiq.olanrewaju@gmail.com", eventSlug: "campus-champions-league", ticketType: "General", quantity: 2, amount: 10000, fee: 0, placedAt: "2026-12-12T13:36", status: "Pending" },
  { id: "CNV-827473", buyer: "Taiwo Balogun", email: "taiwo.balogun@gmail.com", eventSlug: "osogbo-creators-weekend", ticketType: "Day Pass", quantity: 2, amount: 4000, fee: 0, placedAt: "2026-12-11T18:44", status: "Completed" },
  { id: "CNV-827472", buyer: "Nafisat Aliyu", email: "nafisat.aliyu@gmail.com", eventSlug: "sarelo-fellowship-demo-day", ticketType: "Student", quantity: 1, amount: 2000, fee: 0, placedAt: "2026-12-10T12:25", status: "Completed" },
  { id: "CNV-827471", buyer: "Kelechi Anya", email: "kelechi.anya@gmail.com", eventSlug: "year-end-hackathon", ticketType: "Participant", quantity: 1, amount: 1500, fee: 0, placedAt: "2026-12-09T16:50", status: "Completed" },
  { id: "CNV-827470", buyer: "Amina Danjuma", email: "amina.danjuma@gmail.com", eventSlug: "fu-techfest-2026", ticketType: "Student", quantity: 1, amount: 2000, fee: 0, placedAt: "2026-12-08T09:15", status: "Cancelled" },
];

const orderDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

/** "Dec 27, 2026" from a YYYY-MM-DD or YYYY-MM-DDTHH:mm string (read as-is, no time-zone shift). */
export function formatShortDate(iso: string) {
  return orderDate.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));
}

/** "11:24 AM" from a YYYY-MM-DDTHH:mm string (read as-is, no time-zone shift). */
export function formatClock(iso: string) {
  return clock.format(new Date(`${iso}:00Z`));
}

/* ---------- Attendees ---------- */

export type Attendee = {
  id: string;
  orderId: string;
  /** Guests on a multi-ticket order are labelled "Name (guest 2)" until they are named. */
  name: string;
  email: string;
  eventSlug: string;
  ticketType: string;
  /** "YYYY-MM-DDTHH:mm" local time, or null if not checked in */
  checkedInAt: string | null;
  /** When the ticket was issued, "YYYY-MM-DDTHH:mm" Lagos time */
  issuedAt: string;
};

/** Events shown in the Attendees page's selector, in order. */
export const attendeeEventSlugs = [
  "campus-champions-league",
  "fu-techfest-2026",
  "year-end-hackathon",
  "sarelo-fellowship-demo-day",
  "lagos-product-design-meetup",
  "osogbo-creators-weekend",
  "founders-roundtable",
];

function startMinutes(time: string) {
  const m = /^(\d+):(\d+) (AM|PM)/.exec(time);
  if (!m) return 9 * 60;
  return (Number(m[1]) % 12) * 60 + Number(m[2]) + (m[3] === "PM" ? 12 * 60 : 0);
}

function hashOf(text: string) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 100003;
  return h;
}

/**
 * PLACEHOLDER. One attendee per ticket on every completed order. Events that have already started are
 * mostly checked in (arrival times spread over the first hour); events still to come have no check-ins.
 */
export const attendees: Attendee[] = orders
  .filter((o) => o.status === "Completed")
  .flatMap((o) => {
    const event = events.find((e) => e.slug === o.eventSlug)!;
    const started = event.date <= MOCK_TODAY;
    return Array.from({ length: o.quantity }, (_, n) => {
      const id = `${o.id}-${n + 1}`;
      const h = hashOf(id);
      let checkedInAt: string | null = null;
      if (started && h % 7 !== 0) {
        const t = startMinutes(event.time) + (h % 55);
        checkedInAt = `${event.date}T${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
      }
      return {
        id,
        orderId: o.id,
        name: n === 0 ? o.buyer : `${o.buyer} (guest ${n + 1})`,
        email: o.email,
        eventSlug: o.eventSlug,
        ticketType: o.ticketType,
        checkedInAt,
        issuedAt: o.placedAt,
      };
    });
  });

/* ---------- Payouts ---------- */

/** Share of ticket sales Convena keeps. */
export const PLATFORM_FEE_RATE = 0.05;

/** PLACEHOLDER balance the organizer can withdraw right now (after the pending request below). */
export const INITIAL_AVAILABLE = 1_263_000;

export type BankAccount = { id: string; bank: string; currency: string; number: string; holder: string; status?: "pending" | "verified" | "rejected" };

/** PLACEHOLDER accounts. */
export const bankAccounts: BankAccount[] = [
  { id: "gtb", bank: "GTBank", currency: "NGN", number: "0123456789", holder: "Faisol Abdulakeem" },
  { id: "access", bank: "Access Bank", currency: "NGN", number: "0987654321", holder: "Faisol Abdulakeem" },
];

/** PLACEHOLDER lifetime ticket revenue shown on Settings > Payouts. Earnings and fee are derived from it. */
export const LIFETIME_REVENUE = 4_275_000;

export type PayoutStatus = "Pending" | "Completed" | "Failed";

export type Payout = {
  id: string;
  amount: number;
  accountId: string;
  /** The event this payout settles */
  eventTitle?: string | null;
  /** "YYYY-MM-DDTHH:mm" Lagos time */
  requestedAt: string;
  processedAt: string | null;
  status: PayoutStatus;
};

/** PLACEHOLDER history, newest first. */
export const payouts: Payout[] = [
  { id: "PAY-000124", amount: 500000, accountId: "gtb", requestedAt: "2026-12-20T11:30", processedAt: null, status: "Pending" },
  { id: "PAY-000123", amount: 850000, accountId: "gtb", requestedAt: "2026-12-12T16:21", processedAt: "2026-12-12T18:47", status: "Completed" },
  { id: "PAY-000122", amount: 1000000, accountId: "gtb", requestedAt: "2026-12-05T10:14", processedAt: "2026-12-05T13:36", status: "Completed" },
  { id: "PAY-000121", amount: 700000, accountId: "gtb", requestedAt: "2026-11-27T09:08", processedAt: "2026-11-27T12:11", status: "Completed" },
  { id: "PAY-000120", amount: 250000, accountId: "access", requestedAt: "2026-11-14T15:42", processedAt: "2026-11-14T16:05", status: "Failed" },
];

/* ---------- Settings ---------- */

/** PLACEHOLDER profile and organization details. */
export const profileSettings = {
  fullName: organizer.name,
  email: organizer.email,
  countryCode: "+234",
  phone: "810 234 5678",
  role: "Event Organizer" as const,
  orgName: "Sarelo Events",
  handle: "sareloevents",
  description: "We organize impactful events, programmes and community experiences for students and young professionals.",
  showOnEventPages: true,
};

/** PLACEHOLDER payout preferences. */
export const payoutPreferences = { minAmount: 10_000, schedule: "manual" as const };

/** PLACEHOLDER security state and signed-in devices (newest activity first). */
export const securityDefaults = { twoFactor: true, loginAlerts: true };

export type LoginSession = {
  id: string;
  device: string;
  browser: string;
  kind: "laptop" | "phone";
  location: string;
  /** "YYYY-MM-DDTHH:mm" Lagos time. Null for the session being used right now. */
  lastActive: string | null;
  current: boolean;
};

export const loginSessions: LoginSession[] = [
  { id: "s1", device: "Windows", browser: "Chrome", kind: "laptop", location: "Lagos, Nigeria", lastActive: null, current: true },
  { id: "s2", device: "iPhone", browser: "Safari", kind: "phone", location: "Osogbo, Nigeria", lastActive: "2026-12-20T10:24", current: false },
  { id: "s3", device: "Windows", browser: "Edge", kind: "laptop", location: "Abuja, Nigeria", lastActive: "2026-12-18T19:40", current: false },
];

/* ---------- Recent sales ---------- */

export const recentSales: {
  id: string;
  item: string;
  quantity: number;
  /** Placeholder text. Real data will store a timestamp and format it on the client. */
  when: string;
  amount: number;
}[] = [
  { id: "s1", item: "General Admission", quantity: 2, when: "2 minutes ago", amount: 10000 },
  { id: "s2", item: "VIP", quantity: 1, when: "8 minutes ago", amount: 20000 },
  { id: "s3", item: "General Admission", quantity: 3, when: "15 minutes ago", amount: 15000 },
  { id: "s4", item: "Student Ticket", quantity: 1, when: "20 minutes ago", amount: 5000 },
];
