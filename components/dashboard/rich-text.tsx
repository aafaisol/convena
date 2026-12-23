"use client";

import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Bold, Italic, Link2, List, ListOrdered, Underline } from "lucide-react";

import { cn } from "@/lib/utils";

/* The description uses a tiny markup so it can be shown without ever turning user text into HTML:
   **bold**  *italic*  ++underline++  [text](https://link)  "- " bullet lines  "1. " numbered lines */

const INLINE = /\*\*(.+?)\*\*|\+\+(.+?)\+\+|\*(.+?)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/;

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = text;
  let n = 0;
  while (rest) {
    const m = INLINE.exec(rest);
    if (!m) {
      out.push(rest);
      break;
    }
    if (m.index) out.push(rest.slice(0, m.index));
    const key = `${keyBase}-${n++}`;
    if (m[1] !== undefined) out.push(<strong key={key}>{inline(m[1], key)}</strong>);
    else if (m[2] !== undefined) out.push(<u key={key}>{inline(m[2], key)}</u>);
    else if (m[3] !== undefined) out.push(<em key={key}>{inline(m[3], key)}</em>);
    else
      out.push(
        <a key={key} href={m[5]} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-[#6D28F2] underline underline-offset-2">
          {m[4]}
        </a>,
      );
    rest = rest.slice(m.index + m[0].length);
  }
  return out;
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^- /.test(line) || /^\d+\. /.test(line)) {
      const ordered = /^\d+\. /.test(line);
      const re = ordered ? /^\d+\. / : /^- /;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i])) items.push(lines[i++].replace(re, ""));
      const Tag = ordered ? "ol" : "ul";
      blocks.push(
        <Tag key={`b${blocks.length}`} className={cn("my-1 space-y-0.5 pl-5", ordered ? "list-decimal" : "list-disc")}>
          {items.map((t, k) => (
            <li key={k}>{inline(t, `l${blocks.length}-${k}`)}</li>
          ))}
        </Tag>,
      );
    } else {
      if (line.trim()) blocks.push(<p key={`b${blocks.length}`}>{inline(line, `p${blocks.length}`)}</p>);
      i++;
    }
  }
  return <div className={cn("space-y-1.5 break-words", className)}>{blocks.map((b, k) => <Fragment key={k}>{b}</Fragment>)}</div>;
}

/* ---------- Editor ---------- */

export function RichTextEditor({
  id,
  value,
  onChange,
  max,
  invalid,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  max: number;
  invalid?: boolean;
  describedBy?: string;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const pendingSelection = useRef<[number, number] | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const linkId = useId();
  const linkInput = useRef<HTMLInputElement>(null);

  // Put the selection back after React has rendered the new text.
  useEffect(() => {
    if (pendingSelection.current && area.current) {
      area.current.focus();
      area.current.setSelectionRange(...pendingSelection.current);
      pendingSelection.current = null;
    }
  }, [value]);

  function apply(next: string, selStart: number, selEnd: number) {
    if (next.length > max) return;
    pendingSelection.current = [selStart, selEnd];
    onChange(next);
  }

  function wrap(open: string, close: string, placeholder: string) {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const chosen = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + open + chosen + close + value.slice(e);
    apply(next, s + open.length, s + open.length + chosen.length);
  }

  function prefixLines(kind: "ul" | "ol") {
    const el = area.current;
    if (!el) return;
    const start = value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    let end = value.indexOf("\n", el.selectionEnd);
    if (end === -1) end = value.length;
    const lines = value.slice(start, end).split("\n");
    const re = kind === "ul" ? /^- / : /^\d+\. /;
    const all = lines.every((l) => re.test(l));
    const changed = lines.map((l, i) => (all ? l.replace(re, "") : `${kind === "ul" ? "- " : `${i + 1}. `}${l.replace(/^(- |\d+\. )/, "")}`)).join("\n");
    // With nothing selected, leave the caret at the end of the line so the person can keep typing.
    const collapsed = el.selectionStart === el.selectionEnd;
    apply(value.slice(0, start) + changed + value.slice(end), collapsed ? start + changed.length : start, start + changed.length);
  }

  function addLink() {
    let href = url.trim();
    if (href && !/^https?:\/\//i.test(href)) href = `https://${href}`;
    try {
      const parsed = new URL(href);
      if (!/^https?:$/.test(parsed.protocol) || /[\s)]/.test(href) || !parsed.hostname.includes(".")) throw new Error();
    } catch {
      setLinkError("Enter a full web address, like https://example.com");
      linkInput.current?.focus();
      return;
    }
    const el = area.current;
    const s = el?.selectionStart ?? value.length;
    const e = el?.selectionEnd ?? value.length;
    const text = value.slice(s, e) || "link text";
    const md = `[${text}](${href})`;
    apply(value.slice(0, s) + md + value.slice(e), s, s + md.length);
    setLinkOpen(false);
    setUrl("");
    setLinkError(null);
  }

  const tool = "grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#EDE3FB] focus-visible:ring-2 focus-visible:ring-[#6D28F2]";
  const tools: { label: string; Icon: typeof Bold; run: () => void }[] = [
    { label: "Bold (Ctrl+B)", Icon: Bold, run: () => wrap("**", "**", "bold text") },
    { label: "Italic (Ctrl+I)", Icon: Italic, run: () => wrap("*", "*", "italic text") },
    { label: "Underline (Ctrl+U)", Icon: Underline, run: () => wrap("++", "++", "underlined text") },
  ];

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-white focus-within:ring-2", invalid ? "border-[#B42318] focus-within:ring-[#B42318]/25" : "border-[#E4DAF6] focus-within:border-[#6D28F2] focus-within:ring-[#6D28F2]/25")}>
      <div role="toolbar" aria-label="Description formatting" aria-controls={id} className="flex flex-wrap items-center gap-1 border-b border-[#E4DAF6] bg-[#F6F1FD] px-2 py-1.5">
        {tools.map(({ label, Icon, run }) => (
          <button key={label} type="button" aria-label={label} title={label} onClick={run} className={tool}>
            <Icon className="size-4" aria-hidden />
          </button>
        ))}
        <span aria-hidden className="mx-1 h-5 w-px bg-[#D9C9F7]" />
        <button type="button" aria-label="Bulleted list" title="Bulleted list" onClick={() => prefixLines("ul")} className={tool}>
          <List className="size-4" aria-hidden />
        </button>
        <button type="button" aria-label="Numbered list" title="Numbered list" onClick={() => prefixLines("ol")} className={tool}>
          <ListOrdered className="size-4" aria-hidden />
        </button>
        <span aria-hidden className="mx-1 h-5 w-px bg-[#D9C9F7]" />
        <button
          type="button"
          aria-label="Add link"
          title="Add link"
          aria-expanded={linkOpen}
          aria-controls={linkId}
          onClick={() => {
            setLinkOpen((v) => !v);
            setLinkError(null);
            setTimeout(() => linkInput.current?.focus(), 0);
          }}
          className={tool}
        >
          <Link2 className="size-4" aria-hidden />
        </button>
      </div>

      <div id={linkId} hidden={!linkOpen} className="border-b border-[#E4DAF6] bg-[#FBF8FF] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={`${linkId}-url`} className="sr-only">
            Link address
          </label>
          <input
            ref={linkInput}
            id={`${linkId}-url`}
            type="url"
            inputMode="url"
            placeholder="https://example.com"
            value={url}
            aria-invalid={linkError ? true : undefined}
            aria-describedby={linkError ? `${linkId}-err` : undefined}
            onChange={(e) => {
              setUrl(e.target.value);
              setLinkError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.stopPropagation();
                addLink();
              }
              if (e.key === "Escape") setLinkOpen(false);
            }}
            className="h-9 min-w-0 flex-1 basis-48 rounded-lg border border-[#E4DAF6] bg-white px-3 text-sm outline-none focus:border-[#6D28F2] focus:ring-2 focus:ring-[#6D28F2]/25"
          />
          <button type="button" onClick={addLink} className="h-9 rounded-lg bg-[#6A12B8] px-3 text-sm font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2">
            Add link
          </button>
          <button type="button" onClick={() => setLinkOpen(false)} className="h-9 rounded-lg px-3 text-sm font-bold text-[#14122B] outline-none hover:bg-[#EDE3FB] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
            Cancel
          </button>
        </div>
        {linkError && (
          <p id={`${linkId}-err`} role="alert" className="mt-1.5 text-xs font-medium text-[#B42318]">
            {linkError}
          </p>
        )}
        <p className="mt-1.5 text-xs text-[#5B5B70]">Select some text first to turn it into the link.</p>
      </div>

      <textarea
        ref={area}
        id={id}
        value={value}
        maxLength={max}
        rows={5}
        placeholder="Tell people what your event is about"
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        aria-required
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (!(e.ctrlKey || e.metaKey)) return;
          const k = e.key.toLowerCase();
          if (k === "b") (e.preventDefault(), wrap("**", "**", "bold text"));
          if (k === "i") (e.preventDefault(), wrap("*", "*", "italic text"));
          if (k === "u") (e.preventDefault(), wrap("++", "++", "underlined text"));
        }}
        className="block min-h-32 w-full resize-y bg-transparent px-4 py-3 text-sm leading-relaxed text-[#14122B] outline-none placeholder:text-[#8A86A0]"
      />
      <p className="px-4 pb-2 text-right text-xs text-[#5B5B70]" aria-live="off">
        {value.length} / {max}
      </p>
    </div>
  );
}
