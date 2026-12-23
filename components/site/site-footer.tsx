import { cacheLife } from "next/cache";
import Image from "next/image";
import Link from "next/link";

import { NewsletterForm } from "@/components/site/newsletter-form";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

/* Placeholder routes. Point these at the real pages as they get built. */
const columns = [
  {
    title: "Product",
    links: [
      { label: "Discover Events", href: "/events" },
      { label: "Create Event", href: "/events/new" },
      { label: "Ticketing", href: "/ticketing" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Help Centre", href: "/help" },
      { label: "Blog", href: "/blog" },
      { label: "Organizers Guide", href: "/organizers-guide" },
    ],
  },
];

/* Placeholder profile URLs. Replace with Convena's real accounts. */
const socials = [
  { label: "Instagram", href: "https://instagram.com/" },
  { label: "X", href: "https://x.com/" },
  { label: "LinkedIn", href: "https://linkedin.com/" },
  { label: "YouTube", href: "https://youtube.com/" },
];

/* Lucide dropped its brand icons, so these are drawn inline. */
function SocialIcon({ name }: { name: string }) {
  const common = {
    viewBox: "0 0 24 24",
    className: "size-6",
    "aria-hidden": true,
  } as const;

  switch (name) {
    case "Instagram":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case "X":
      return (
        <svg {...common} fill="currentColor">
          <path d="M17.75 3h3.1l-6.77 7.74L22 21h-6.24l-4.89-6.39L5.27 21H2.17l7.24-8.28L2 3h6.4l4.42 5.84L17.75 3Zm-1.09 16.14h1.72L7.4 4.76H5.56l11.1 14.38Z" />
        </svg>
      );
    case "LinkedIn":
      return (
        <svg {...common} fill="currentColor">
          <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.84v1.54h.05c.54-.96 1.85-1.97 3.8-1.97 4.06 0 4.81 2.55 4.81 5.86V21h-4v-5.1c0-1.22-.02-2.78-1.74-2.78-1.74 0-2 1.33-2 2.69V21h-4V9.75Z" />
        </svg>
      );
    default:
      return (
        <svg {...common} fill="currentColor">
          <path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.27 5 12 5 12 5s-6.27 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2C2 8.78 2 12 2 12s0 3.22.4 4.8a2.5 2.5 0 0 0 1.76 1.77C5.73 19 12 19 12 19s6.27 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77C22 15.22 22 12 22 12s0-3.22-.4-4.8ZM10 15V9l5.2 3L10 15Z" />
        </svg>
      );
  }
}

/* Cached so the current date is read at build/revalidate time, not during prerender. */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function SiteFooter() {
  return (
    <footer
      className={cn(
        jakarta.className,
        "relative isolate overflow-hidden bg-[#3A0470] text-white",
      )}
    >
      <Image
        src="/images/cta/footer-fill.jpg"
        alt=""
        fill
        sizes="100vw"
        className="-z-10 object-cover"
        aria-hidden
      />

      <div className="mx-auto max-w-7xl px-5 pt-6 pb-8 sm:px-8 lg:pt-10">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_repeat(3,minmax(0,0.8fr))_1.5fr] lg:gap-0">
          {/* Brand */}
          <div className="lg:pr-10">
            <Link
              href="/"
              aria-label="Convena home"
              className="inline-block rounded-lg focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
              <Image
                src="/brand/convena-logo-white.png"
                alt="Convena"
                width={640}
                height={173}
                className="h-12 w-auto"
              />
            </Link>
            <p className="mt-5 max-w-[14rem] text-lg leading-snug text-white/90">
              Events that bring people together.
            </p>
          </div>

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:contents">
          {columns.map((col, i) => (
            <nav
              key={col.title}
              aria-label={col.title}
              className={cn(i === 0 && "lg:border-l lg:border-white/15 lg:pl-10")}
            >
              <h3 className="text-lg font-bold">{col.title}</h3>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="rounded text-white/85 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          </div>

          {/* Newsletter */}
          <div className="lg:border-l lg:border-white/15 lg:pl-10">
            <h3 className="text-lg font-bold">Stay in the loop</h3>
            <p className="mt-2 max-w-sm text-white/85">
              Get event updates, tips and exclusive opportunities from Convena.
            </p>
            <div className="mt-5">
              <NewsletterForm />
            </div>
            <ul className="mt-2 flex items-center gap-5">
              {socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Convena on ${s.label}`}
                    className="block rounded text-white transition-opacity hover:opacity-75 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                  >
                    <SocialIcon name={s.label} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/15 pt-6 text-sm text-white/85 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; <CopyrightYear /> Convena. All rights reserved.
          </p>
          <ul className="flex gap-8">
            <li>
              <Link href="/privacy" className="hover:text-white">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-white">
                Terms of Service
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
