"use client";

import { useState, useTransition } from "react";
import { Calendar, CheckCircle2, CircleCheck, CreditCard, Code2, LayoutGrid, Link2, Mail, MoreVertical, Unplug, Webhook, Zap, type LucideIcon } from "lucide-react";

import { connectIntegration, disconnectIntegration, requestApiKey } from "@/app/actions/integrations";
import { INITIAL_CONNECTED, INTEGRATION_CATEGORIES, INTEGRATIONS, type Integration } from "@/lib/integrations-config";
import { cn } from "@/lib/utils";

import { menuItemClass, PopoverMenu } from "./popover-menu";

const TAB_ICON: Record<(typeof INTEGRATION_CATEGORIES)[number]["icon"], LucideIcon> = { grid: LayoutGrid, card: CreditCard, mail: Mail, calendar: Calendar, zap: Zap };

function Tile({ item, size = "size-12" }: { item: Integration; size?: string }) {
  const Icon = item.icon === "webhook" ? Webhook : item.icon === "code" ? Code2 : null;
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-xl text-base font-extrabold text-white", size, item.tint)}>
      {Icon ? <Icon className="size-6" strokeWidth={1.75} /> : item.initial}
    </span>
  );
}

export function IntegrationsView() {
  const [category, setCategory] = useState<string>("all");
  const [connected, setConnected] = useState<string[]>(INITIAL_CONNECTED);
  const [removing, setRemoving] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const visible = INTEGRATIONS.filter((i) => category === "all" || i.category === category);
  const connectedItems = visible.filter((i) => connected.includes(i.id));
  const available = visible.filter((i) => !connected.includes(i.id));

  function run(item: Integration, action: () => Promise<{ ok: true } | { ok: false; message: string }>, done: () => void, message: string) {
    setNotice(null);
    setError(null);
    setBusy(item.id);
    startTransition(async () => {
      const result = await action();
      setBusy(null);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      done();
      setNotice(message);
    });
  }

  const connect = (i: Integration) =>
    run(i, () => connectIntegration(i.id), () => setConnected((c) => [...c, i.id]), `${i.name} connected.`);
  const disconnect = (i: Integration) =>
    run(i, () => disconnectIntegration(i.id), () => {
      setConnected((c) => c.filter((x) => x !== i.id));
      setRemoving(null);
    }, `${i.name} disconnected.`);
  const getKey = (i: Integration) => run(i, () => requestApiKey(), () => {}, "");

  return (
    <section aria-labelledby="section-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-6">
      <div className="flex items-center gap-4">
        <Link2 aria-hidden className="size-10 shrink-0 text-[#6A12B8]" strokeWidth={1.5} />
        <div>
          <h2 id="section-title" className="text-2xl font-extrabold text-[#14122B]">
            Integrations
          </h2>
          <p className="text-[#5B5B70]">Connect Convena with your favourite tools to streamline your event operations.</p>
        </div>
      </div>

      <div className="relative mt-6 overflow-hidden rounded-2xl bg-gradient-to-r from-[#3E0A78] via-[#4B0E8E] to-[#6A12B8] p-6 sm:p-8">
        <div aria-hidden className="absolute -right-10 -top-16 size-72 rounded-full bg-[#8B2BE0]/40 blur-2xl" />
        <div aria-hidden className="absolute bottom-[-6rem] right-24 size-64 rounded-full bg-[#B01DC9]/30 blur-2xl" />
        <div aria-hidden className="absolute right-6 top-1/2 hidden -translate-y-1/2 items-center gap-3 min-[1500px]:flex">
          {[CreditCard, Mail, Calendar, Zap].map((Icon, i) => (
            <span key={i} className={cn("grid size-16 place-items-center rounded-2xl bg-white text-[#6A12B8] shadow-lg", i % 2 ? "-translate-y-4 rotate-6" : "translate-y-3 -rotate-6")}>
              <Icon className="size-7" strokeWidth={1.75} />
            </span>
          ))}
        </div>
        <div className="relative max-w-md">
          <h3 className="text-2xl font-extrabold text-white sm:text-3xl">Do More with Integrations</h3>
          <p className="mt-2 text-white/85">Connect payment providers, email tools, and other apps to automate your event workflow.</p>
        </div>
      </div>

      <div role="group" aria-label="Filter integrations by category" className="mt-5 flex flex-wrap gap-2.5">
        {INTEGRATION_CATEGORIES.map((c) => {
          const Icon = TAB_ICON[c.icon];
          const on = category === c.key;
          return (
            <button
              key={c.key}
              type="button"
              aria-pressed={on}
              onClick={() => setCategory(c.key)}
              className={cn(
                "flex h-12 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2",
                on ? "border-transparent bg-gradient-to-r from-[#6D28F2] to-[#8B2BE0] text-white" : "border-[#E4DAF6] bg-white text-[#14122B] hover:bg-[#F6F1FD]",
              )}
            >
              <Icon className="size-[18px]" aria-hidden /> {c.label}
            </button>
          );
        })}
      </div>

      <div role="status" aria-live="polite">
        {notice && (
          <p className="mt-5 flex items-start gap-2 rounded-xl bg-[#E4F7EE] px-3.5 py-2.5 text-sm font-medium text-[#0B7A3B]">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> {notice}
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-[#FFE3E1] px-3.5 py-2.5 text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}

      <section aria-labelledby="connected-title" className="mt-6">
        <h3 id="connected-title" className="text-xl font-extrabold text-[#14122B]">
          Connected Integrations
        </h3>
        {connectedItems.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-[#D9C9F7] px-4 py-8 text-center text-sm text-[#5B5B70]">Nothing connected{category === "all" ? "" : " in this category"} yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#EFE8FA] rounded-2xl border border-[#E4DAF6]">
            {connectedItems.map((i) => (
              <li key={i.id} className="px-3 py-3 sm:px-4">
                <div className="flex items-center gap-3 sm:gap-4">
                  <Tile item={i} />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#14122B]">{i.name}</p>
                    <p className="text-sm text-[#4A4862]">{i.description}</p>
                  </div>
                  <span className="hidden shrink-0 items-center gap-1 rounded-full bg-[#D3F2E2] px-3 py-1 text-sm font-bold text-[#0B7A3B] sm:inline-flex">
                    <CircleCheck className="size-4" aria-hidden /> Connected
                  </span>
                  <PopoverMenu
                    label={`More actions for ${i.name}`}
                    triggerClassName="grid size-9 shrink-0 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                    trigger={<MoreVertical className="size-[18px]" aria-hidden />}
                  >
                    <button type="button" onClick={() => setRemoving(i.id)} className={cn(menuItemClass, "text-[#B42318]")}>
                      <Unplug className="size-4" aria-hidden /> Disconnect
                    </button>
                  </PopoverMenu>
                </div>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#D3F2E2] px-2.5 py-0.5 text-xs font-bold text-[#0B7A3B] sm:hidden">
                  <CircleCheck className="size-3.5" aria-hidden /> Connected
                </span>
                {removing === i.id && (
                  <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FFE3E1] px-3.5 py-2.5 text-sm text-[#7A1A12]">
                    <p className="font-medium">Disconnect {i.name}? It will stop syncing with Convena.</p>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setRemoving(null)} className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#14122B] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                        Cancel
                      </button>
                      <button type="button" disabled={busy === i.id} onClick={() => disconnect(i)} className="rounded-lg bg-[#B42318] px-3 py-1.5 text-xs font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#B42318] focus-visible:ring-offset-2 disabled:opacity-70">
                        {busy === i.id ? "Disconnecting…" : "Disconnect"}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="available-title" className="mt-6">
        <h3 id="available-title" className="text-xl font-extrabold text-[#14122B]">
          Available Integrations
        </h3>
        {available.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-[#D9C9F7] px-4 py-8 text-center text-sm text-[#5B5B70]">Everything{category === "all" ? "" : " in this category"} is connected.</p>
        ) : (
          <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-4 sm:max-[1023px]:grid-cols-2 min-[1200px]:max-[1359px]:grid-cols-2 min-[1360px]:grid-cols-3">
            {available.map((i) => (
              <li key={i.id} className="flex flex-col rounded-2xl border border-[#E4DAF6] p-4">
                <div className="flex items-start gap-3">
                  <Tile item={i} size="size-11" />
                  <div className="min-w-0">
                    <p className="font-bold text-[#14122B]">{i.name}</p>
                    <p className="mt-0.5 text-sm text-[#4A4862]">{i.description}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-1 items-end justify-end">
                  <button
                    type="button"
                    disabled={busy === i.id}
                    aria-label={`${i.kind === "key" ? "Get API key for" : "Connect"} ${i.name}`}
                    onClick={() => (i.kind === "key" ? getKey(i) : connect(i))}
                    className="h-10 rounded-xl border border-[#6D28F2] bg-white px-6 text-sm font-bold text-[#5B1FD1] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60"
                  >
                    {busy === i.id ? "Working…" : i.kind === "key" ? "Get API Key" : "Connect"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
