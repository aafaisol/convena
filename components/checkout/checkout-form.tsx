"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Building2, Calendar, Check, Clock, CreditCard, Loader2, Lock, MapPin, Minus, Plus, Ticket } from "lucide-react";

import { startCheckout } from "@/app/actions/checkout";
import { formatNaira } from "@/lib/dashboard-data";
import { normalisePhone } from "@/lib/phone";
import { cn } from "@/lib/utils";

export type CheckoutFormEvent = {
  slug: string;
  title: string;
  image: string | null;
  dateLabel: string;
  timeLabel: string;
  place: string;
  tickets: { id: string; name: string; description: string | null; price: number; min: number; max: number; blocked: string | null }[];
  methods: { card: boolean; bank_transfer: boolean; ussd: boolean };
  paymentsReady: boolean;
};

type Method = "card" | "bank_transfer" | "ussd";
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

const input = "h-12 w-full rounded-xl border bg-white px-4 text-[#14122B] outline-none transition placeholder:text-[#9A97AE] focus:border-[#6D28F2] focus:ring-2 focus:ring-[#6D28F2]/20";

function Steps({ current }: { current: 1 | 2 | 3 }) {
  const steps = ["Ticket Details", "Your Information", "Payment"];
  return (
    <ol className="mt-6 flex items-center gap-2 sm:gap-3" aria-label="Checkout progress">
      {steps.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={label} className="flex items-center gap-2 sm:gap-3 [&:not(:last-child)]:flex-1" aria-current={active ? "step" : undefined}>
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold sm:size-11 sm:text-lg", done || active ? "bg-[#6A12B8] text-white" : "border border-[#D9D2EA] bg-white text-[#14122B]", active && "ring-4 ring-[#6A12B8]/15")}>
              {done ? <Check className="size-4 sm:size-5" aria-hidden /> : n}
            </span>
            <span className={cn("text-xs font-bold whitespace-nowrap sm:text-sm", active || done ? "text-[#4B0F93]" : "text-[#14122B]", n !== current && "hidden sm:inline")}>{label}</span>
            {n < 3 && <span aria-hidden className="h-px min-w-3 flex-1 bg-[#CFC6E6]" />}
          </li>
        );
      })}
    </ol>
  );
}

function CardBrands() {
  return (
    <span className="ml-auto flex items-center gap-2" aria-hidden>
      <span className="rounded bg-[#1A1F71] px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white italic">VISA</span>
      <span className="relative inline-block h-5 w-8"><span className="absolute left-0 size-5 rounded-full bg-[#EB001B]" /><span className="absolute left-3 size-5 rounded-full bg-[#F79E1B]/90" /></span>
      <span className="text-sm font-extrabold text-[#14122B]">Verve</span>
    </span>
  );
}

export function CheckoutForm({ event, initialTicketId, initialName, initialEmail }: { event: CheckoutFormEvent; initialTicketId?: string; initialName: string; initialEmail: string }) {
  const firstOpen = event.tickets.find((t) => !t.blocked);
  const preset = event.tickets.find((t) => t.id === initialTicketId && !t.blocked);
  const [ticketId, setTicketId] = useState((preset ?? firstOpen)?.id ?? "");
  const ticket = event.tickets.find((t) => t.id === ticketId);
  const [qty, setQty] = useState(ticket?.min ?? 1);
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const available = (["card", "bank_transfer", "ussd"] as const).filter((m) => event.methods[m]);
  const [method, setMethod] = useState<Method>(available[0] ?? "card");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<Partial<Record<"name" | "email" | "phone", string>>>({});
  const [pending, start] = useTransition();
  const [redirecting, setRedirecting] = useState(false);

  const free = !!ticket && ticket.price === 0;
  const subtotal = ticket ? ticket.price * qty : 0;
  const errors = useMemo(
    () => ({
      name: name.trim().length < 2 ? "Enter the ticket holder's full name" : "",
      email: !emailOk(email) ? "Enter a valid email address" : "",
      phone: !normalisePhone(phone) ? "Enter a valid Nigerian phone number" : "",
    }),
    [name, email, phone],
  );
  const infoValid = !errors.name && !errors.email && !errors.phone;
  const anyTouched = Object.values(touched).some(Boolean);
  const step: 1 | 2 | 3 = !ticket ? 1 : infoValid ? 3 : anyTouched ? 2 : 1;
  const show = (k: "name" | "email" | "phone") => (touched[k] && errors[k]) || fieldError[k] || "";

  function pickTicket(id: string) {
    const t = event.tickets.find((x) => x.id === id);
    if (!t || t.blocked) return;
    setTicketId(id);
    setQty((q) => Math.min(t.max, Math.max(t.min, q)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldError({});
    setTouched({ name: true, email: true, phone: true });
    if (!ticket || !infoValid) return;
    start(async () => {
      const res = await startCheckout({ slug: event.slug, ticketTypeId: ticket.id, quantity: qty, name, email, phone, method });
      if (res.ok) {
        setRedirecting(true);
        window.location.assign(res.redirect);
        return;
      }
      setError(res.error);
      if (res.field) setFieldError({ [res.field]: res.error });
    });
  }

  const busy = pending || redirecting;
  const canPay = !!ticket && (free || (event.paymentsReady && available.length > 0));
  const payLabel = free ? "Get free ticket" : `Pay ${formatNaira(subtotal)}`;

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-8">
      <section className="rounded-3xl bg-white/95 p-5 shadow-[0_20px_60px_-30px_rgba(76,29,149,0.35)] ring-1 ring-[#EDE5FA] sm:p-9">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#2A0A57] sm:text-4xl">Complete Your Purchase</h1>
        <p className="mt-2 text-[#3A3852]">You&rsquo;re one step away from attending this event.</p>
        <Steps current={step} />

        <fieldset className="mt-9">
          <legend className="text-2xl font-extrabold text-[#14122B]">Select Ticket Type</legend>
          <div role="radiogroup" className="mt-4 space-y-3">
            {event.tickets.map((t) => {
              const on = t.id === ticketId;
              return (
                <label key={t.id} className={cn("flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition sm:px-5", on ? "border-[#8B3DDB] bg-[#F1E6FF] ring-1 ring-[#8B3DDB]" : "border-[#DDD6EE] bg-white hover:border-[#B99BE6]", t.blocked && "cursor-not-allowed opacity-55 hover:border-[#DDD6EE]")}>
                  <input type="radio" name="ticket" value={t.id} checked={on} disabled={!!t.blocked} onChange={() => pickTicket(t.id)} className="peer sr-only" />
                  <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-[#6D28F2] peer-focus-visible:ring-offset-2", on ? "border-[#6A12B8]" : "border-[#B9B2CC]")}>
                    {on && <span className="size-3 rounded-full bg-[#6A12B8]" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-extrabold text-[#14122B]">{t.name}</span>
                    <span className="block text-sm text-[#3A3852]">{t.blocked ?? t.description ?? "General access to the event"}</span>
                  </span>
                  <span className="shrink-0 text-xl font-extrabold text-[#14122B]">{t.price === 0 ? "Free" : formatNaira(t.price)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-7">
          <p id="qty-label" className="text-lg font-extrabold text-[#14122B]">Quantity</p>
          <div role="group" aria-labelledby="qty-label" className="mt-3 inline-flex h-14 items-center rounded-xl border border-[#DDD6EE] bg-white">
            <button type="button" aria-label="Fewer tickets" disabled={!ticket || qty <= ticket.min} onClick={() => setQty((q) => q - 1)} className="grid h-full w-14 place-items-center rounded-l-xl text-[#14122B] outline-none hover:bg-[#F6F1FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:opacity-35">
              <Minus className="size-5" aria-hidden />
            </button>
            <span aria-live="polite" className="grid h-full w-14 place-items-center border-x border-[#EDE5FA] text-lg font-bold">{qty}</span>
            <button type="button" aria-label="More tickets" disabled={!ticket || qty >= ticket.max} onClick={() => setQty((q) => q + 1)} className="grid h-full w-14 place-items-center rounded-r-xl text-[#14122B] outline-none hover:bg-[#F6F1FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:opacity-35">
              <Plus className="size-5" aria-hidden />
            </button>
          </div>
          {ticket && qty >= ticket.max && <p className="mt-2 text-sm text-[#5B5B70]">That&rsquo;s the most you can buy in one order.</p>}
        </div>

        <div className="mt-9">
          <h2 className="text-2xl font-extrabold text-[#14122B]">Attendee Information</h2>
          <p className="mt-1 text-[#3A3852]">Enter the details for the ticket holder. Your tickets are shown on screen after payment.</p>
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="co-name" className="mb-1.5 block text-sm font-bold text-[#14122B]">Full Name <span className="text-[#D92D20]">*</span></label>
              <input id="co-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, name: true }))} aria-invalid={!!show("name")} aria-describedby="co-name-err" placeholder="e.g. Faisol Abdulakeem" className={cn(input, show("name") ? "border-[#D92D20]" : "border-[#DDD6EE]")} />
              <p id="co-name-err" role="alert" className="mt-1 min-h-0 text-sm text-[#D92D20]">{show("name")}</p>
            </div>
            <div>
              <label htmlFor="co-email" className="mb-1.5 block text-sm font-bold text-[#14122B]">Email Address <span className="text-[#D92D20]">*</span></label>
              <input id="co-email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, email: true }))} aria-invalid={!!show("email")} aria-describedby="co-email-err" placeholder="you@example.com" className={cn(input, show("email") ? "border-[#D92D20]" : "border-[#DDD6EE]")} />
              <p id="co-email-err" role="alert" className="mt-1 text-sm text-[#D92D20]">{show("email")}</p>
            </div>
            <div>
              <label htmlFor="co-phone" className="mb-1.5 block text-sm font-bold text-[#14122B]">Phone Number <span className="text-[#D92D20]">*</span></label>
              <div className={cn("flex h-12 overflow-hidden rounded-xl border bg-white focus-within:border-[#6D28F2] focus-within:ring-2 focus-within:ring-[#6D28F2]/20", show("phone") ? "border-[#D92D20]" : "border-[#DDD6EE]")}>
                <span className="flex shrink-0 items-center gap-2 border-r border-[#DDD6EE] px-3 text-sm font-semibold text-[#14122B]" aria-hidden>
                  <span className="grid h-4 w-6 grid-cols-3 overflow-hidden rounded-[3px]"><i className="bg-[#008751]" /><i className="bg-white" /><i className="bg-[#008751]" /></span>+234
                </span>
                <input id="co-phone" type="tel" autoComplete="tel-national" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, phone: true }))} aria-invalid={!!show("phone")} aria-describedby="co-phone-err" placeholder="802 345 6789" className="min-w-0 flex-1 bg-transparent px-3 text-[#14122B] outline-none placeholder:text-[#9A97AE]" />
              </div>
              <p id="co-phone-err" role="alert" className="mt-1 text-sm text-[#D92D20]">{show("phone")}</p>
            </div>
          </div>
        </div>

        <Link href={`/events/${event.slug}`} className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl border border-[#DDD6EE] bg-white px-5 font-bold text-[#4B0F93] outline-none hover:bg-[#F6F1FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          <ArrowLeft className="size-4" aria-hidden /> Back to Event
        </Link>
      </section>

      <aside className="h-fit rounded-3xl bg-white/95 p-4 shadow-[0_20px_60px_-30px_rgba(76,29,149,0.35)] ring-1 ring-[#EDE5FA] sm:p-6 lg:sticky lg:top-6">
        <div className="relative aspect-[16/6.5] overflow-hidden rounded-2xl bg-gradient-to-br from-[#3B0F7A] to-[#7B1FD0]">
          {event.image ? <Image src={event.image} alt="" fill unoptimized sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" /> : <Ticket aria-hidden className="absolute top-1/2 left-1/2 size-14 -translate-x-1/2 -translate-y-1/2 text-white/30" strokeWidth={1.25} />}
        </div>
        <h2 className="mt-4 text-xl font-extrabold text-[#14122B]">{event.title}</h2>
        <ul className="mt-2 space-y-1.5 text-sm text-[#3A3852]">
          <li className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
            <span className="inline-flex items-center gap-2"><Calendar className="size-4 text-[#6A12B8]" aria-hidden />{event.dateLabel}</span>
            <span className="inline-flex items-center gap-2"><Clock className="size-4 text-[#6A12B8]" aria-hidden />{event.timeLabel}</span>
          </li>
          <li className="flex items-center gap-2"><MapPin className="size-4 shrink-0 text-[#6A12B8]" aria-hidden />{event.place}</li>
        </ul>

        <h3 className="mt-6 text-xl font-extrabold text-[#14122B]">Order Summary</h3>
        <dl className="mt-3 space-y-2 text-sm text-[#3A3852]">
          <div className="flex justify-between"><dt>Ticket Type</dt><dd className="font-bold text-[#14122B]">{ticket?.name ?? "—"}</dd></div>
          <div className="flex justify-between"><dt>Quantity</dt><dd className="font-bold text-[#14122B]">{qty}</dd></div>
          <div className="flex justify-between"><dt>Price per Ticket</dt><dd className="font-bold text-[#14122B]">{ticket ? (free ? "Free" : formatNaira(ticket.price)) : "—"}</dd></div>
          <div className="flex justify-between border-t border-[#EDE5FA] pt-2"><dt>Subtotal</dt><dd className="font-bold text-[#14122B]">{formatNaira(subtotal)}</dd></div>
        </dl>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-[#EADCFD] px-4 py-3">
          <span className="font-extrabold text-[#14122B]">Total Payable</span>
          <span aria-live="polite" className="text-2xl font-extrabold text-[#2A0A57]">{formatNaira(subtotal)}</span>
        </div>

        {!free && (
          <fieldset className="mt-6">
            <legend className="text-lg font-extrabold text-[#14122B]">Payment Method</legend>
            {available.length === 0 ? (
              <p className="mt-3 text-sm text-[#5B5B70]">No payment methods are switched on right now.</p>
            ) : (
              <div role="radiogroup" className="mt-3 space-y-2.5">
                {available.map((m) => {
                  const on = m === method;
                  const Icon = m === "card" ? CreditCard : m === "bank_transfer" ? Building2 : null;
                  return (
                    <label key={m} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition", on ? "border-[#8B3DDB] bg-[#F1E6FF]" : "border-[#DDD6EE] bg-white hover:border-[#B99BE6]")}>
                      <input type="radio" name="method" value={m} checked={on} onChange={() => setMethod(m)} className="peer sr-only" />
                      <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-[#6D28F2] peer-focus-visible:ring-offset-2", on ? "border-[#6A12B8]" : "border-[#B9B2CC]")}>{on && <span className="size-2.5 rounded-full bg-[#6A12B8]" />}</span>
                      {Icon ? <Icon className="size-6 text-[#14122B]" aria-hidden /> : <span aria-hidden className="grid size-6 place-items-center text-2xl leading-none font-bold">&#10033;</span>}
                      <span className="font-bold text-[#14122B]">{m === "card" ? "Pay with Card" : m === "bank_transfer" ? "Pay with Bank Transfer" : "Pay with USSD"}</span>
                      {m === "card" && <CardBrands />}
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>
        )}

        {!free && !event.paymentsReady && <p role="status" className="mt-4 rounded-xl bg-[#FFF4E5] px-4 py-3 text-sm text-[#7A4A00]">Online payments aren&rsquo;t switched on yet, so this ticket can&rsquo;t be bought right now.</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-[#FEECEC] px-4 py-3 text-sm font-medium text-[#B42318]">{error}</p>}

        <button type="submit" disabled={busy || !canPay} className="mt-5 inline-flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#5A0FA0] to-[#7B1FD0] text-lg font-extrabold text-white shadow-[0_12px_28px_-12px_rgba(90,15,160,0.7)] outline-none transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55">
          {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Lock className="size-5" aria-hidden />}
          {redirecting ? (free ? "Opening your ticket…" : "Taking you to payment…") : pending ? "Please wait…" : payLabel}
        </button>
        <p className="mt-3 text-center text-xs text-[#5B5B70]">{free ? "No payment needed." : "Payments are processed securely by Flutterwave."} Your tickets are held for 30 minutes while you pay.</p>
      </aside>
    </form>
  );
}
