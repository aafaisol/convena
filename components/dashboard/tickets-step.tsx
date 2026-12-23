"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Copy, GripVertical, MoreVertical, Plus, Ticket, Trash2, Users } from "lucide-react";

import { MAX_TICKETS, NAME_MAX, SALES_TIME_SLOTS, TICKET_DESC_MAX, toInt, type TicketDraft, type TicketSettings } from "@/lib/validation/tickets";
import { cn } from "@/lib/utils";

import { DateField, TimeSelect } from "./event-fields";
import { menuItemClass, PopoverMenu } from "./popover-menu";
import { Switch } from "./switch";

const input =
  "w-full rounded-lg border bg-white px-3 text-sm font-medium text-[#14122B] outline-none focus:ring-2 placeholder:font-normal placeholder:text-[#8A86A0]";
const okC = "border-[#E4DAF6] focus:border-[#6D28F2] focus:ring-[#6D28F2]/25";
const badC = "border-[#B42318] focus:ring-[#B42318]/25";

const digits = (v: string) => {
  const d = v.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  return d ? Number(d).toLocaleString("en-US") : "";
};

function Err({ id, children }: { id: string; children?: string }) {
  return children ? (
    <p id={id} role="alert" className="mt-1 text-xs font-medium text-[#B42318]">
      {children}
    </p>
  ) : null;
}

export function TicketsStep({
  tickets,
  setTickets,
  settings,
  setSettings,
  errors,
  clearError,
  onBack,
  onNext,
}: {
  tickets: TicketDraft[];
  setTickets: Dispatch<SetStateAction<TicketDraft[]>>;
  settings: TicketSettings;
  setSettings: Dispatch<SetStateAction<TicketSettings>>;
  errors: Record<string, string>;
  clearError: (key: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const counter = useRef(10);
  const [dragId, setDragId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [focusId, setFocusId] = useState<string | null>(null);

  // Move focus once the element it points at has been rendered.
  useEffect(() => {
    if (!focusId) return;
    document.getElementById(focusId)?.focus();
    setFocusId(null);
  }, [focusId, tickets]);

  const patch = (id: string, change: Partial<TicketDraft>) => setTickets((all) => all.map((t) => (t.id === id ? { ...t, ...change } : t)));
  const setS = <K extends keyof TicketSettings>(key: K, value: TicketSettings[K]) => setSettings((s) => ({ ...s, [key]: value }));

  function add() {
    counter.current += 1;
    const id = `t${counter.current}`;
    setTickets((all) => [...all, { id, name: "", description: "", price: "", quantity: "", active: true }]);
    setFocusId(`tk-${id}-name`);
  }

  function duplicate(t: TicketDraft) {
    counter.current += 1;
    const id = `t${counter.current}`;
    setTickets((all) => {
      const i = all.findIndex((x) => x.id === t.id);
      const copy = { ...t, id, name: `${t.name.trim() || "Ticket"} (copy)`.slice(0, NAME_MAX) };
      return [...all.slice(0, i + 1), copy, ...all.slice(i + 1)];
    });
    setAnnounce(`Duplicated ${t.name.trim() || "ticket"}.`);
  }

  function remove(t: TicketDraft) {
    setTickets((all) => all.filter((x) => x.id !== t.id));
    setAnnounce(`Removed ${t.name.trim() || "ticket"}.`);
  }

  function move(id: string, to: number) {
    setTickets((all) => {
      const from = all.findIndex((t) => t.id === id);
      if (from < 0 || to < 0 || to >= all.length || from === to) return all;
      const next = [...all];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      setAnnounce(`${item.name.trim() || "Ticket"} moved to position ${to + 1} of ${all.length}.`);
      return next;
    });
  }

  const total = tickets.filter((t) => t.active).reduce((sum, t) => sum + (toInt(t.quantity) || 0), 0);

  return (
    <div className="mt-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#14122B]">Tickets</h2>
          <p className="text-[#5B5B70]">Create ticket types, set prices, and manage availability for your event.</p>
        </div>
        <div role="radiogroup" aria-label="Event type" className="grid grid-cols-2 gap-1 rounded-xl border border-[#E4DAF6] bg-[#F6F1FD] p-1">
          {(
            [
              [true, "Paid Event"],
              [false, "Free Event"],
            ] as const
          ).map(([paid, label]) => (
            <label key={label} className="relative cursor-pointer">
              <input type="radio" name="ticket-kind" checked={settings.paid === paid} onChange={() => setS("paid", paid)} className="peer sr-only" />
              <span className="flex h-9 items-center justify-center whitespace-nowrap rounded-lg border border-transparent px-4 text-sm font-semibold text-[#14122B] peer-checked:border-[#8B2BE0] peer-checked:bg-white peer-checked:text-[#5B1FD1] peer-focus-visible:ring-2 peer-focus-visible:ring-[#6D28F2]">
                {label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div role="status" aria-live="polite" className="sr-only">
        {announce}
      </div>

      {errors["tk-list"] && (
        <p id="tk-list" tabIndex={-1} role="alert" className="rounded-xl bg-[#FFE3E1] px-3.5 py-2.5 text-sm font-medium text-[#B42318]">
          {errors["tk-list"]}
        </p>
      )}

      <ul aria-label="Ticket types" className="space-y-3">
        {tickets.map((t, index) => {
          const nameErr = errors[`tk-${t.id}-name`];
          const descErr = errors[`tk-${t.id}-description`];
          const priceErr = errors[`tk-${t.id}-price`];
          const qtyErr = errors[`tk-${t.id}-quantity`];
          const label = t.name.trim() || `Ticket ${index + 1}`;
          return (
            <li
              key={t.id}
              onDragOver={(e) => {
                if (dragId) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragId && dragId !== t.id) move(dragId, index);
                setDragId(null);
              }}
              className={cn("flex flex-wrap items-start gap-x-3 gap-y-3 rounded-2xl border border-[#E4DAF6] bg-white p-3 sm:p-4", dragId === t.id && "opacity-50", !t.active && "bg-[#FBF8FF]")}
            >
              <button
                id={`tk-${t.id}-handle`}
                type="button"
                draggable
                aria-label={`Reorder ${label}. Use the up and down arrow keys.`}
                onDragStart={(e) => {
                  setDragId(t.id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", t.id);
                  const row = e.currentTarget.closest("li");
                  if (row) e.dataTransfer.setDragImage(row, 24, 24);
                }}
                onDragEnd={() => setDragId(null)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                    e.preventDefault();
                    move(t.id, index + (e.key === "ArrowUp" ? -1 : 1));
                    setFocusId(`tk-${t.id}-handle`);
                  }
                }}
                className="mt-1 grid size-8 shrink-0 cursor-grab place-items-center rounded-lg text-[#5B5B70] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2] active:cursor-grabbing"
              >
                <GripVertical className="size-5" aria-hidden />
              </button>

              <div className="min-w-0 flex-1 basis-44 space-y-1.5">
                <div>
                  <label htmlFor={`tk-${t.id}-name`} className="sr-only">
                    Ticket name
                  </label>
                  <input
                    id={`tk-${t.id}-name`}
                    value={t.name}
                    maxLength={NAME_MAX}
                    placeholder="Ticket name"
                    autoComplete="off"
                    aria-invalid={nameErr ? true : undefined}
                    aria-describedby={nameErr ? `tk-${t.id}-name-error` : undefined}
                    onChange={(e) => {
                      patch(t.id, { name: e.target.value });
                      clearError(`tk-${t.id}-name`);
                    }}
                    className={cn(input, "h-9 text-base font-bold", nameErr ? badC : "border-transparent hover:border-[#E4DAF6] focus:border-[#6D28F2] focus:ring-[#6D28F2]/25")}
                  />
                  <Err id={`tk-${t.id}-name-error`}>{nameErr}</Err>
                </div>
                <div>
                  <label htmlFor={`tk-${t.id}-description`} className="sr-only">
                    Ticket description
                  </label>
                  <textarea
                    id={`tk-${t.id}-description`}
                    rows={2}
                    value={t.description}
                    maxLength={TICKET_DESC_MAX}
                    placeholder="Short description (optional)"
                    aria-invalid={descErr ? true : undefined}
                    aria-describedby={descErr ? `tk-${t.id}-description-error` : undefined}
                    onKeyDown={(e) => {
                      // One short paragraph only.
                      if (e.key === "Enter") e.preventDefault();
                    }}
                    onChange={(e) => {
                      patch(t.id, { description: e.target.value.replace(/\n/g, " ") });
                      clearError(`tk-${t.id}-description`);
                    }}
                    className={cn(input, "block resize-none py-1.5 text-[13px] font-normal leading-snug text-[#4A4862]", descErr ? badC : "border-transparent hover:border-[#E4DAF6] focus:border-[#6D28F2] focus:ring-[#6D28F2]/25")}
                  />
                  <Err id={`tk-${t.id}-description-error`}>{descErr}</Err>
                </div>
              </div>

              <div className="flex w-full items-start gap-3 sm:w-auto">
                {settings.paid && (
                  <div className="w-32 min-w-0 flex-1 sm:flex-none">
                    <label htmlFor={`tk-${t.id}-price`} className="mb-1 block text-xs font-bold text-[#14122B]">
                      Price
                    </label>
                    <div className="relative">
                      <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-[#14122B]">₦</span>
                      <input
                        id={`tk-${t.id}-price`}
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="0"
                        value={t.price}
                        aria-invalid={priceErr ? true : undefined}
                        aria-describedby={priceErr ? `tk-${t.id}-price-error` : undefined}
                        onChange={(e) => {
                          patch(t.id, { price: digits(e.target.value) });
                          clearError(`tk-${t.id}-price`);
                        }}
                        className={cn(input, "h-11 pl-7", priceErr ? badC : okC)}
                      />
                    </div>
                    <Err id={`tk-${t.id}-price-error`}>{priceErr}</Err>
                  </div>
                )}
                <div className="w-24 min-w-0 flex-1 sm:flex-none">
                  <label htmlFor={`tk-${t.id}-quantity`} className="mb-1 block text-xs font-bold text-[#14122B]">
                    Quantity
                  </label>
                  <input
                    id={`tk-${t.id}-quantity`}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    value={t.quantity}
                    aria-invalid={qtyErr ? true : undefined}
                    aria-describedby={qtyErr ? `tk-${t.id}-quantity-error` : undefined}
                    onChange={(e) => {
                      patch(t.id, { quantity: digits(e.target.value) });
                      clearError(`tk-${t.id}-quantity`);
                    }}
                    className={cn(input, "h-11", qtyErr ? badC : okC)}
                  />
                  <Err id={`tk-${t.id}-quantity-error`}>{qtyErr}</Err>
                </div>
                <div className="flex shrink-0 items-center gap-1 pt-6">
                  <span id={`tk-${t.id}-on`} className="sr-only">
                    {label} on sale
                  </span>
                  <Switch checked={t.active} labelledBy={`tk-${t.id}-on`} onChange={(v) => patch(t.id, { active: v })} />
                  <PopoverMenu
                    label={`More actions for ${label}`}
                    triggerClassName="grid size-9 shrink-0 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                    trigger={<MoreVertical className="size-[18px]" aria-hidden />}
                  >
                    <button type="button" disabled={tickets.length >= MAX_TICKETS} onClick={() => duplicate(t)} className={cn(menuItemClass, "disabled:opacity-50")}>
                      <Copy className="size-4" aria-hidden /> Duplicate
                    </button>
                    <button type="button" disabled={tickets.length <= 1} onClick={() => remove(t)} className={cn(menuItemClass, "text-[#B42318] disabled:opacity-50")}>
                      <Trash2 className="size-4" aria-hidden /> {tickets.length <= 1 ? "Delete (keep one)" : "Delete"}
                    </button>
                  </PopoverMenu>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        disabled={tickets.length >= MAX_TICKETS}
        onClick={add}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#B79BF0] bg-[#FBF8FF] text-base font-bold text-[#5B1FD1] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Plus className="size-5" aria-hidden /> {tickets.length >= MAX_TICKETS ? `Up to ${MAX_TICKETS} ticket types` : "Add Another Ticket"}
      </button>

      <section aria-labelledby="ticket-settings-title" className="pt-1">
        <h3 id="ticket-settings-title" className="text-xl font-extrabold text-[#14122B]">
          Ticket Settings
        </h3>
        <ul className="mt-3 divide-y divide-[#EFE8FA] rounded-2xl border border-[#E4DAF6]">
          <li className="flex flex-wrap items-start gap-x-4 gap-y-3 p-3 sm:p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
              <CalendarDays className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 basis-40">
              <p className="font-bold text-[#14122B]">Ticket Sales Period</p>
              <p className="text-sm text-[#5B5B70]">Set when ticket sales start and end. Leave the start empty to open sales when you publish.</p>
            </div>
            <div className="grid w-full grid-cols-[minmax(0,1fr)] gap-3 sm:max-[1279px]:grid-cols-2 min-[1700px]:max-w-[40rem] min-[1700px]:grid-cols-2">
              {(
                [
                  ["Sales Start", "salesStartDate", "salesStartTime"],
                  ["Sales End", "salesEndDate", "salesEndTime"],
                ] as const
              ).map(([label, dateKey, timeKey]) => {
                const err = errors[`tk-${dateKey}`];
                return (
                  <fieldset key={dateKey} className="min-w-0">
                    <legend className="mb-1 text-xs font-bold text-[#14122B]">{label}</legend>
                    <div className="grid grid-cols-[minmax(0,1fr)_6.75rem] gap-2">
                      <div>
                        <label htmlFor={`tk-${dateKey}`} className="sr-only">
                          {label} date
                        </label>
                        <DateField
                          id={`tk-${dateKey}`}
                          value={settings[dateKey]}
                          onChange={(v) => {
                            setS(dateKey, v);
                            clearError(`tk-${dateKey}`);
                          }}
                          error={err}
                        />
                      </div>
                      <div>
                        <label htmlFor={`tk-${timeKey}`} className="sr-only">
                          {label} time
                        </label>
                        <TimeSelect
                          id={`tk-${timeKey}`}
                          value={settings[timeKey]}
                          slots={SALES_TIME_SLOTS}
                          onChange={(v) => {
                            setS(timeKey, v);
                            clearError(`tk-${dateKey}`);
                          }}
                        />
                      </div>
                    </div>
                    {err && (
                      <p id={`tk-${dateKey}-error`} role="alert" className="mt-1 text-xs font-medium text-[#B42318]">
                        {err}
                      </p>
                    )}
                  </fieldset>
                );
              })}
            </div>
          </li>

          <li className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3 sm:p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
              <Users className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 basis-40">
              <p id="tk-limit-label" className="font-bold text-[#14122B]">
                Attendee Limit
              </p>
              <p className="text-sm text-[#5B5B70]">Set a total number of tickets for the event.</p>
              {settings.limitOn && total > 0 && <p className="mt-0.5 text-xs text-[#5B5B70]">Your ticket types add up to {total.toLocaleString("en-US")}.</p>}
            </div>
            <div className="flex items-center gap-3">
              {settings.limitOn && (
                <div>
                  <label htmlFor="tk-limit" className="sr-only">
                    Total attendee limit
                  </label>
                  <input
                    id="tk-limit"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="e.g. 850"
                    value={settings.limit}
                    aria-invalid={errors["tk-limit"] ? true : undefined}
                    aria-describedby={errors["tk-limit"] ? "tk-limit-error" : undefined}
                    onChange={(e) => {
                      setS("limit", digits(e.target.value));
                      clearError("tk-limit");
                    }}
                    className={cn(input, "h-11 w-36", errors["tk-limit"] ? badC : okC)}
                  />
                  <Err id="tk-limit-error">{errors["tk-limit"]}</Err>
                </div>
              )}
              <Switch
                checked={settings.limitOn}
                labelledBy="tk-limit-label"
                onChange={(v) => {
                  setS("limitOn", v);
                  if (v && !settings.limit && total > 0) setS("limit", total.toLocaleString("en-US"));
                  clearError("tk-limit");
                }}
              />
            </div>
          </li>

          <li className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3 sm:p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
              <Ticket className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 basis-40">
              <p id="tk-transfer-label" className="font-bold text-[#14122B]">
                Allow Ticket Transfers
              </p>
              <p className="text-sm text-[#5B5B70]">Let attendees transfer their tickets to others.</p>
            </div>
            <Switch checked={settings.transfers} labelledBy="tk-transfer-label" onChange={(v) => setS("transfers", v)} />
          </li>
        </ul>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="flex h-12 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-5 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back: Event Details
        </button>
        <button
          type="button"
          onClick={onNext}
          className="flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-6 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
        >
          Next: Additional Settings <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
