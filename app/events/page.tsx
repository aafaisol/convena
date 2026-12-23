import type { Metadata } from "next";
import { Suspense } from "react";

import { EventsBrowser } from "@/components/site/events-browser";
import { EventsHeader } from "@/components/site/events-header";
import { SiteFooter } from "@/components/site/site-footer";
import { getCategories, getUpcomingEvents } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Discover Events | Convena",
  description: "Find conferences, concerts, workshops and more near you, and get your tickets on Convena.",
};

type Search = Promise<{ category?: string | string[]; q?: string | string[] }>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function Content({ searchParams }: { searchParams: Search }) {
  const [{ category, q }, { events }, categories] = await Promise.all([searchParams, getUpcomingEvents(60), getCategories()]);
  return <EventsBrowser events={events} categories={categories} initialCategory={first(category)} initialQuery={first(q).slice(0, 100)} />;
}

export default function EventsPage({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <EventsHeader active="Events" />
      <main>
        <Suspense fallback={<div className="h-[28rem] bg-[#2A0A57]" aria-busy="true" />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
