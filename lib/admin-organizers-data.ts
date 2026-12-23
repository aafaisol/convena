/* PLACEHOLDER DATA. A deterministic set of 3,420 organizers so paging, filters and counts behave like a real list.
   Replace with a Supabase query (paged and filtered on the server) once real accounts exist. */
import { MOCK_TODAY } from "@/lib/dashboard-data";

export const ORGANIZER_STATUSES = ["Verified", "Pending", "Suspended", "Unverified"] as const;
export type OrganizerStatus = (typeof ORGANIZER_STATUSES)[number];
export const ACCOUNT_TYPES = ["Organization", "Business", "Individual"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export type ManagedOrganizer = {
  id: string;
  name: string;
  initials: string;
  email: string;
  type: AccountType;
  events: number;
  ticketsSold: number;
  revenue: number;
  status: OrganizerStatus;
  /** YYYY-MM-DD */
  joined: string;
};

export const TOTAL_ORGANIZERS = 3_420;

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

const FIXED: ManagedOrganizer[] = [
  { id: "ORG-3420", name: "Fountain University Osogbo", initials: "FU", email: "events@fuo.edu.ng", type: "Organization", events: 48, ticketsSold: 12_480, revenue: 24_600_000, status: "Verified", joined: "2025-01-12" },
  { id: "ORG-3419", name: "Students Union (Fountain)", initials: "SU", email: "su@fuo.edu.ng", type: "Organization", events: 32, ticketsSold: 6_820, revenue: 12_400_000, status: "Verified", joined: "2025-02-03" },
  { id: "ORG-3418", name: "Qalb Creatives", initials: "QC", email: "hello@qalbcreatives.com", type: "Business", events: 15, ticketsSold: 3_260, revenue: 6_800_000, status: "Verified", joined: "2025-02-20" },
  { id: "ORG-3417", name: "Skeeli Africa", initials: "SK", email: "hello@skeeliafrica.com", type: "Business", events: 27, ticketsSold: 5_920, revenue: 11_200_000, status: "Verified", joined: "2025-03-01" },
  { id: "ORG-3416", name: "MCAN Lagos Chapter", initials: "MC", email: "lagos@mcan.org.ng", type: "Organization", events: 14, ticketsSold: 4_980, revenue: 9_400_000, status: "Pending", joined: "2025-03-08" },
  { id: "ORG-3415", name: "Aisha Olamide", initials: "AO", email: "aishaolamide@gmail.com", type: "Individual", events: 6, ticketsSold: 1_240, revenue: 2_100_000, status: "Verified", joined: "2025-03-10" },
  { id: "ORG-3414", name: "Tawakal Olatunji", initials: "TO", email: "tawakalolatunji@gmail.com", type: "Individual", events: 3, ticketsSold: 680, revenue: 1_200_000, status: "Suspended", joined: "2025-02-25" },
];

const ORG_WORDS = ["Lagos", "Abuja", "Ibadan", "Kwara", "Naija", "Harmattan", "Lekki", "Savannah", "Horizon", "Pioneer", "Unity", "Gateway", "Rising", "Eko", "Zenith"];
const ORG_KINDS: { word: string; type: AccountType }[] = [
  { word: "Tech Collective", type: "Organization" },
  { word: "Youth Network", type: "Organization" },
  { word: "Alumni Association", type: "Organization" },
  { word: "Students Union", type: "Organization" },
  { word: "Church Youth Fellowship", type: "Organization" },
  { word: "Creatives", type: "Business" },
  { word: "Events Co.", type: "Business" },
  { word: "Media House", type: "Business" },
  { word: "Studios", type: "Business" },
  { word: "Ventures", type: "Business" },
  { word: "Academy", type: "Business" },
];
const FIRST = ["Aisha", "Mubaraq", "Fatima", "Ismail", "Zainab", "Tunde", "Chioma", "Emeka", "Halima", "Segun", "Ngozi", "Yusuf", "Adaeze", "Kareem", "Bisi", "Idris", "Folake", "Musa", "Amaka", "Sade"];
const LAST = ["Olamide", "Kareem", "Salihu", "Bello", "Adeyemi", "Okafor", "Balogun", "Ibrahim", "Eze", "Lawal", "Abdullahi", "Okonkwo", "Danjuma", "Ogunleye", "Nwosu"];
const PRICES = [1_000, 2_000, 3_000, 5_000, 7_500, 10_000];

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function build(): ManagedOrganizer[] {
  const rand = rng(3420);
  const pool: OrganizerStatus[] = [
    ...Array<OrganizerStatus>(2_855).fill("Verified"),
    ...Array<OrganizerStatus>(319).fill("Pending"),
    ...Array<OrganizerStatus>(27).fill("Suspended"),
    ...Array<OrganizerStatus>(212).fill("Unverified"),
  ];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const rows: ManagedOrganizer[] = [...FIXED];
  pool.forEach((status, k) => {
    const n = FIXED.length + k;
    const individual = rand() < 0.25;
    let name: string;
    let type: AccountType;
    if (individual) {
      name = `${pick(FIRST)} ${pick(LAST)}`;
      type = "Individual";
    } else {
      const kind = pick(ORG_KINDS);
      name = `${pick(ORG_WORDS)} ${kind.word}`;
      type = kind.type;
    }
    const initials = name.replace(/\(.*\)/, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
    const handle = slug(name);
    const email = individual ? `${handle}${Math.floor(rand() * 90) + 10}@${pick(["gmail.com", "yahoo.com", "outlook.com"])}` : `hello@${handle}.${pick(["com", "org.ng", "com.ng"])}`;
    const events =
      status === "Verified" ? 1 + Math.floor(rand() * (individual ? 12 : 50))
      : status === "Suspended" ? 1 + Math.floor(rand() * 8)
      : status === "Pending" ? Math.floor(rand() * 4)
      : 0;
    const sold = events === 0 || status === "Pending" ? 0 : events * (20 + Math.floor(rand() * 380));
    rows.push({
      id: `ORG-${TOTAL_ORGANIZERS - n}`,
      name,
      initials,
      email,
      type,
      events,
      ticketsSold: sold,
      revenue: sold * pick(PRICES),
      status,
      joined: isoPlus("2025-01-01", Math.floor(rand() * 720)),
    });
  });
  return rows;
}

/** PLACEHOLDER. Newest first. */
export const managedOrganizers: ManagedOrganizer[] = build();

export const JOINED_BOUNDS = {
  ago30: isoPlus(MOCK_TODAY, -30),
  ago90: isoPlus(MOCK_TODAY, -90),
  ago365: isoPlus(MOCK_TODAY, -365),
  yearStart: `${MOCK_TODAY.slice(0, 4)}-01-01`,
};
