import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

/** Page frame for forgot / reset password: soft lilac backdrop, illustration + message on the left, the card on the right. */
export function RecoveryShell({ heading, body, children }: { heading: string; body: string; children: ReactNode }) {
  return (
    <main className={cn(jakarta.className, "relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-[#FCF9FF] via-[#F6EEFF] to-[#EFE2FD]")}>
      <svg aria-hidden viewBox="0 0 1440 220" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full text-[#E6D5FA] sm:h-56">
        <path fill="currentColor" fillOpacity=".55" d="M0 90C220 20 420 60 640 120s480 70 800-30V220H0Z" />
        <path fill="currentColor" fillOpacity=".7" d="M0 150c240-50 460-10 700 40s520 20 740-40V220H0Z" />
      </svg>

      <header className="relative z-10 mx-auto flex w-full max-w-[90rem] items-center justify-between px-5 py-6 sm:px-10 lg:px-16">
        <Link href="/" aria-label="Convena home" className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          <Image src="/brand/convena-logo.png" alt="Convena" width={640} height={173} priority className="h-9 w-auto sm:h-11" />
        </Link>
        <Link href="/login" className="inline-flex items-center gap-2 rounded-md text-base font-bold text-[#4B0F93] outline-none hover:text-[#2A0F5C] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          <ArrowLeft className="size-5" aria-hidden /> Back to Sign In
        </Link>
      </header>

      <div className="relative z-10 mx-auto grid w-full max-w-[90rem] flex-1 grid-cols-[minmax(0,1fr)] items-center gap-6 px-5 pb-16 sm:px-10 lg:grid-cols-2 lg:gap-10 lg:px-16">
        <div className="flex flex-col items-center text-center">
          <Image src="/images/auth/forgot-password.webp" alt="" width={900} height={790} priority className="h-auto w-36 sm:w-48 lg:w-[22rem] xl:w-[26rem]" />
          <h2 className="mt-2 hidden text-4xl font-extrabold tracking-tight text-[#14122B] lg:block xl:text-5xl">{heading}</h2>
          <p className="mt-3 hidden max-w-md text-lg text-[#4A4862] lg:block">{body}</p>
          <div aria-hidden className="mt-8 hidden items-center gap-2 lg:flex">
            <span className="h-2 w-7 rounded-full bg-[#DCC8F6]" />
            <span className="h-2 w-9 rounded-full bg-[#6A12B8]" />
            <span className="h-2 w-7 rounded-full bg-[#DCC8F6]" />
          </div>
        </div>

        <div className="mx-auto w-full max-w-[36rem] rounded-[2rem] border border-[#E4DAF6] bg-white/85 p-6 shadow-[0_30px_60px_-30px_rgba(75,15,147,0.35)] backdrop-blur sm:p-10">{children}</div>
      </div>
    </main>
  );
}
