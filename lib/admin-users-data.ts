/* PLACEHOLDER DATA. A deterministic set of 24,860 users so paging, filters and counts behave like a real list.
   Organizer accounts come from the organizers list, so the two pages agree.
   Replace with a Supabase query (paged and filtered on the server) once real accounts exist. */
import { MOCK_TODAY } from "@/lib/dashboard-data";
import { managedOrganizers } from "@/lib/admin-organizers-data";

export const USER_ROLES = ["Attendee", "Organizer", "Admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];
export const USER_STATUSES = ["Active", "Pending", "Suspended"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export type ManagedUser = {
  id: string;
  name: string;
  initials: string;
  email: string;
  phone: string;
  role: UserRole;
  /** null for admins, who don't buy tickets */
  eventsAttended: number | null;
  ticketsPurchased: number | null;
  totalSpent: number | null;
  status: UserStatus;
  /** YYYY-MM-DD */
  joined: string;
  lastActive: string;
};

export const TOTAL_USERS = 24_860;
const ATTENDEES = 21_430;
const ADMINS = 10;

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
function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

const FIRST = ["Aisha", "Mubaraq", "Fatima", "Ismail", "Zainab", "Tunde", "Chioma", "Emeka", "Halima", "Segun", "Ngozi", "Yusuf", "Adaeze", "Kareem", "Bisi", "Idris", "Folake", "Musa", "Amaka", "Sade", "Tawakal", "Olumide", "Khadija", "Chinedu", "Rukayat", "Femi", "Hauwa", "Obinna", "Temitope", "Abdulrahman", "Blessing", "Daniel", "Maryam", "Victor", "Nafisat", "Samuel", "Latifat", "Joseph", "Habeeb", "Esther"];
const LAST = ["Olamide", "Kareem", "Salihu", "Bello", "Adeyemi", "Okafor", "Balogun", "Ibrahim", "Eze", "Lawal", "Abdullahi", "Okonkwo", "Danjuma", "Ogunleye", "Nwosu", "Edun", "Olatunji", "Afolabi", "Suleiman", "Adebayo", "Umar", "Onyeka", "Akinola", "Yakubu", "Oyelaran", "Aliyu", "Chukwu", "Ogundipe", "Mohammed", "Fashola"];
const PREFIXES = ["803", "806", "810", "813", "816", "901", "903", "701", "705", "802", "907"];
const PRICES = [1_000, 2_000, 3_000, 5_000, 7_500, 10_000];

function initialsOf(name: string) {
  return name.replace(/\(.*\)/, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

type Draft = Omit<ManagedUser, "id">;

const FIXED: Draft[] = [
  { name: "Aisha Olamide", initials: "AO", email: "aishaolamide@gmail.com", phone: "+234 803 412 7781", role: "Attendee", eventsAttended: 12, ticketsPurchased: 18, totalSpent: 45_000, status: "Active", joined: "2025-01-10", lastActive: "2026-12-17" },
  { name: "Tawakal Olatunji", initials: "TK", email: "tawakalolatunji@gmail.com", phone: "+234 806 220 4419", role: "Attendee", eventsAttended: 8, ticketsPurchased: 11, totalSpent: 27_500, status: "Active", joined: "2025-02-03", lastActive: "2026-12-16" },
  { name: "Qalb Creatives", initials: "QC", email: "hello@qalbcreatives.com", phone: "+234 810 556 3092", role: "Organizer", eventsAttended: 42, ticketsPurchased: 120, totalSpent: 312_000, status: "Active", joined: "2025-02-20", lastActive: "2026-12-17" },
  { name: "Fountain University Osogbo", initials: "FU", email: "events@fuo.edu.ng", phone: "+234 813 904 1127", role: "Organizer", eventsAttended: 48, ticketsPurchased: 2_480, totalSpent: 12_400_000, status: "Active", joined: "2025-01-12", lastActive: "2026-12-17" },
  { name: "Skeeli Africa", initials: "SK", email: "hello@skeeliafrica.com", phone: "+234 816 337 8850", role: "Organizer", eventsAttended: 27, ticketsPurchased: 920, totalSpent: 4_600_000, status: "Active", joined: "2025-03-01", lastActive: "2026-12-15" },
  { name: "Admin User", initials: "AD", email: "admin@convena.com", phone: "+234 901 000 1001", role: "Admin", eventsAttended: null, ticketsPurchased: null, totalSpent: null, status: "Active", joined: "2025-01-01", lastActive: "2026-12-17" },
  { name: "Mubaraq Edun", initials: "ME", email: "mubaraqedun@gmail.com", phone: "+234 705 118 6643", role: "Attendee", eventsAttended: 5, ticketsPurchased: 7, totalSpent: 16_000, status: "Suspended", joined: "2025-02-25", lastActive: "2026-12-10" },
];
const FIXED_ORG_EMAILS = new Set(FIXED.filter((f) => f.role === "Organizer").map((f) => f.email));

function build(): ManagedUser[] {
  const rand = rng(24860);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const phone = () => `+234 ${pick(PREFIXES)} ${100 + Math.floor(rand() * 900)} ${1000 + Math.floor(rand() * 9000)}`;
  const joinedDate = () => isoPlus("2025-01-01", Math.floor(rand() * 720));

  function activity(status: UserStatus, joined: string) {
    const span = Math.max(0, daysBetween(joined, MOCK_TODAY));
    if (status === "Pending") return joined;
    if (status === "Suspended") return isoPlus(joined, Math.floor(rand() * Math.max(1, span - 10)));
    const recent = Math.min(span, 60);
    return isoPlus(MOCK_TODAY, -Math.floor(rand() * (recent + 1)));
  }
  function purchases(status: UserStatus) {
    if (status === "Pending") return { eventsAttended: 0, ticketsPurchased: 0, totalSpent: 0 };
    const events = Math.floor(rand() ** 2 * 25);
    const tickets = events === 0 ? 0 : events + Math.floor(rand() * events);
    return { eventsAttended: events, ticketsPurchased: tickets, totalSpent: tickets * pick(PRICES) };
  }
  const attendeeStatus = (): UserStatus => {
    const r = rand();
    return r < 0.94 ? "Active" : r < 0.98 ? "Pending" : "Suspended";
  };

  const drafts: Draft[] = [];

  // Attendees (3 are already in FIXED).
  for (let i = 0; i < ATTENDEES - 3; i++) {
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    const status = attendeeStatus();
    const joined = joinedDate();
    drafts.push({
      name,
      initials: initialsOf(name),
      email: `${name.toLowerCase().replace(/[^a-z]+/g, "")}${10 + Math.floor(rand() * 90)}@${pick(["gmail.com", "yahoo.com", "outlook.com", "gmail.com"])}`,
      phone: phone(),
      role: "Attendee",
      ...purchases(status),
      status,
      joined,
      lastActive: activity(status, joined),
    });
  }

  // Organizers come from the organizers list; three of them are in FIXED with their own figures.
  for (const o of managedOrganizers) {
    if (FIXED_ORG_EMAILS.has(o.email)) continue;
    const status: UserStatus = o.status === "Pending" ? "Pending" : o.status === "Suspended" ? "Suspended" : "Active";
    drafts.push({
      name: o.name,
      initials: o.initials,
      email: o.email,
      phone: phone(),
      role: "Organizer",
      ...purchases(status),
      status,
      joined: o.joined,
      lastActive: activity(status, o.joined),
    });
  }

  // Admins (one is in FIXED).
  for (let i = 0; i < ADMINS - 1; i++) {
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    drafts.push({
      name,
      initials: initialsOf(name),
      email: `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@convena.com`,
      phone: phone(),
      role: "Admin",
      eventsAttended: null,
      ticketsPurchased: null,
      totalSpent: null,
      status: "Active",
      joined: isoPlus("2025-01-01", Math.floor(rand() * 300)),
      lastActive: isoPlus(MOCK_TODAY, -Math.floor(rand() * 10)),
    });
  }

  // Mix the roles together, keeping the first rows fixed.
  for (let i = drafts.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [drafts[i], drafts[j]] = [drafts[j], drafts[i]];
  }
  return [...FIXED, ...drafts].map((d, i) => ({ ...d, id: `USR-${TOTAL_USERS - i}` }));
}

/** PLACEHOLDER. */
export const managedUsers: ManagedUser[] = build();
