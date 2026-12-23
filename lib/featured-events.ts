export type EventCategory =
  | "Technology"
  | "Networking"
  | "Business"
  | "Music"
  | "Education";

export type FeaturedEvent = {
  slug: string;
  title: string;
  subtitle?: string;
  category: EventCategory;
  /** YYYY-MM-DD */
  date: string;
  venue: string;
  city: string;
  /** Lowest ticket price in naira. 0 means free. */
  priceFrom: number;
  organiser: string;
  /** Optional cover photo, e.g. "/images/events/lagos-tech-summit.jpg". Placeholder art is used when omitted. */
  image?: string;
};

/* Placeholder data. Replace with a Supabase query once events exist. */
export const featuredEvents: FeaturedEvent[] = [
  {
    slug: "lagos-tech-summit",
    title: "Lagos Tech Summit",
    category: "Technology",
    date: "2027-03-21",
    venue: "Eko Convention Centre",
    city: "Lagos",
    priceFrom: 5000,
    organiser: "TechLagos",
  },
  {
    slug: "the-creative-connect",
    title: "The Creative Connect",
    category: "Networking",
    date: "2027-03-28",
    venue: "Transcorp Hilton",
    city: "Abuja",
    priceFrom: 3000,
    organiser: "CreativeHub",
  },
  {
    slug: "future-of-business-conference",
    title: "Future of Business Conference",
    category: "Business",
    date: "2027-04-10",
    venue: "Landmark Centre",
    city: "Lagos",
    priceFrom: 10000,
    organiser: "GrowthNigeria",
  },
  {
    slug: "abuja-music-experience",
    title: "Abuja Music Experience",
    category: "Music",
    date: "2027-04-18",
    venue: "Eagle Square Grounds",
    city: "Abuja",
    priceFrom: 7500,
    organiser: "LiveAfrika",
  },
  {
    slug: "product-design-workshop",
    title: "Product Design Workshop",
    subtitle: "UI/UX for Real-World Problems",
    category: "Education",
    date: "2027-04-26",
    venue: "University of Ibadan",
    city: "Ibadan",
    priceFrom: 5000,
    organiser: "DesignLab",
  },
  {
    slug: "startup-founders-meetup",
    title: "Startup Founders Meetup",
    category: "Business",
    date: "2027-05-03",
    venue: "Co-Creation Hub",
    city: "Lagos",
    priceFrom: 2500,
    organiser: "FoundersCircle",
  },
];
