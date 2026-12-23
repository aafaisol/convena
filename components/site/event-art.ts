import { Briefcase, Layers, GraduationCap, Laptop, Leaf, Music, Ticket, Users, type LucideIcon } from "lucide-react";

import type { PublicEvent } from "@/lib/public-data";

/* Icon for a category chip, picked from the category's name. Categories themselves come from the database. */
export function categoryIcon(name: string): LucideIcon {
  const n = name.toLowerCase();
  if (n.includes("tech")) return Laptop;
  if (n.includes("business") || n.includes("network")) return Briefcase;
  if (n.includes("music")) return Music;
  if (n.includes("educat") || n.includes("workshop")) return GraduationCap;
  if (n.includes("faith") || n.includes("communit")) return Users;
  if (n.includes("lifestyle") || n.includes("fashion") || n.includes("food")) return Leaf;
  if (n.includes("comedy") || n.includes("entertain") || n.includes("art")) return Ticket;
  return Layers;
}

/* Placeholder cover art until real event photos are uploaded. */
const artPalette = [
  "linear-gradient(135deg,#2B1A7A,#6D28F2 60%,#A855F7)",
  "linear-gradient(135deg,#5B1B7A,#B02BC4 60%,#FF7AA8)",
  "linear-gradient(135deg,#1B1740,#4A2BB5 60%,#8B5CF6)",
  "linear-gradient(135deg,#6D1B9E,#D6249F 60%,#FF8A3D)",
  "linear-gradient(135deg,#3B1A8F,#7B2FF7 55%,#FF8A3D)",
];

export function placeholderArt(event: PublicEvent) {
  let h = 0;
  for (const ch of event.slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { gradient: artPalette[h % artPalette.length], Icon: categoryIcon(event.category ?? "") };
}

