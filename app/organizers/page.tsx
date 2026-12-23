import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { EventsHeader } from "@/components/site/events-header";
import { OrganizersBrowser } from "@/components/site/organizers-browser";
import { SiteFooter } from "@/components/site/site-footer";
import { getPublicOrganizers } from "@/lib/public-organizers";

export const metadata: Metadata = {
  title: "Organizers | Convena",
  description: "Meet the organizers behind amazing events on Convena and see what they have coming up.",
};

async function Content() {
  const organizers = await getPublicOrganizers();
  await connection();
  return <OrganizersBrowser organizers={organizers} now={Date.now()} />;
}

export default function OrganizersPage() {
  return (
    <>
      <EventsHeader active="Organizers" />
      <main>
        <Suspense fallback={<div className="h-[26rem] bg-[#2A0A57]" aria-busy="true" />}>
          <Content />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
