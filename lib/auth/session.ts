import "server-only";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type SessionUser = {
  id: string;
  name: string;
  firstName: string;
  email: string;
  initials: string;
  role: "attendee" | "organizer" | "admin";
};

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

/** The signed-in, active user (checked with Supabase, not just the cookie), or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, role, status")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (!profile || profile.status !== "active") return null;

  const name = profile.full_name || profile.email;
  return {
    id: auth.user.id,
    name,
    firstName: name.trim().split(/\s+/)[0] ?? name,
    email: profile.email,
    initials: initialsOf(name),
    role: profile.role,
  };
}

/** For organizer pages. Sends everyone else to log in. Admins may look around too. */
export async function requireOrganizer(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard");
  if (user.role !== "organizer" && user.role !== "admin") redirect("/events");
  return user;
}

/** For admin pages. Anyone who isn't an active admin goes to the admin login. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") redirect("/admin/login");
  return user;
}
