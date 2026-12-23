import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Lock } from "lucide-react";

import { CheckoutForm } from "@/components/checkout/checkout-form";
import { getSessionUser } from "@/lib/auth/session";
import { loadCheckoutEvent } from "@/lib/checkout";
import { jakarta } from "@/lib/fonts";

export const metadata: Metadata = { title: "Checkout | Convena", robots: { index: false, follow: false } };

type Params = Promise<{ slug: string }>;
type Search = Promise<{ ticket?: string }>;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${jakarta.className} relative min-h-dvh overflow-hidden bg-gradient-to-b from-[#F8F4FF] to-[#EFE6FD]`}>
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-32 size-[34rem] rounded-full bg-gradient-to-tr from-[#D9B8FF] to-[#EBD8FF] opacity-70 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -right-40 bottom-0 size-[38rem] rounded-full bg-gradient-to-tl from-[#C79CFF] to-[#E9D6FF] opacity-60 blur-2xl" />
      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-10">
        <Link href="/" aria-label="Convena home" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2">
          <Image src="/brand/convena-logo.png" alt="Convena" width={640} height={173} priority className="h-9 w-auto sm:h-11" />
        </Link>
        <span className="inline-flex items-center gap-2.5 font-bold text-[#14122B]">
          <Lock className="size-6 text-[#4B0F93]" aria-hidden /> <span className="hidden sm:inline">Secure Checkout</span><span className="sm:hidden">Secure</span>
        </span>
      </header>
      <main className="relative">{children}</main>
    </div>
  );
}

async function Content({ params, searchParams }: { params: Params; searchParams: Search }) {
  await connection();
  const [{ slug }, { ticket }] = await Promise.all([params, searchParams]);
  const [event, user] = await Promise.all([loadCheckoutEvent(slug), getSessionUser()]);
  if (!event) notFound();

  if (event.closed) {
    return (
      <div className="mx-auto max-w-xl px-5 pb-20 text-center">
        <div className="rounded-3xl bg-white/95 p-8 shadow-sm ring-1 ring-[#EDE5FA]">
          <h1 className="text-2xl font-extrabold text-[#14122B]">{event.title}</h1>
          <p className="mt-3 text-[#3A3852]">{event.closed}</p>
          <Link href={`/events/${event.slug}`} className="mt-6 inline-flex h-12 items-center rounded-xl bg-[#4B0F93] px-6 font-bold text-white hover:bg-[#3E0C7B]">Back to event</Link>
        </div>
      </div>
    );
  }

  const { closed: _closed, ...form } = event;
  return <CheckoutForm event={form} initialTicketId={ticket} initialName={user?.name && user.name !== user.email ? user.name : ""} initialEmail={user?.email ?? ""} />;
}

export default function CheckoutPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return (
    <Shell>
      <Suspense fallback={<div className="mx-auto h-[40rem] max-w-7xl animate-pulse rounded-3xl bg-white/60 px-4 sm:mx-8" aria-label="Loading checkout" />}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </Shell>
  );
}
