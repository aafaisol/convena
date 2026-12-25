import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { ShieldAlert } from "lucide-react";

import { DoorScanner } from "@/components/scan/door-scanner";
import { PinForm } from "@/components/scan/pin-form";
import { scannerProgress } from "@/app/actions/door-staff";
import { hasSession, lookupPass } from "@/lib/scanner-pass";
import { jakarta } from "@/lib/fonts";

export const metadata: Metadata = { title: "Door scanner · Convena", robots: { index: false, follow: false } };

const WHY = {
  missing: "This scanner link isn't valid. Check you opened the whole link the organizer sent.",
  revoked: "The organizer turned this scanner off. Ask them for a new link and PIN.",
  expired: "This scanner pass has expired. Ask the organizer for a new link and PIN.",
  cancelled: "This event was cancelled, so check-in is closed.",
} as const;

async function Content({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await lookupPass(token);

  if (r.state !== "ok") {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-2xl border border-[#E4DAF6] bg-white p-6 text-center shadow-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#FFE3E1] text-[#B42318]">
          <ShieldAlert className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-xl font-extrabold text-[#14122B]">Scanner not available</h1>
        <p className="mt-2 text-sm text-[#5B5B70]">{WHY[r.state]}</p>
      </div>
    );
  }

  const unlocked = await hasSession(r.pass.id);
  if (!unlocked) return <PinForm token={token} eventTitle={r.pass.event.title} label={r.pass.label} locked={r.locked} />;

  const progress = await scannerProgress(token);
  return <DoorScanner token={token} eventTitle={r.pass.event.title} label={r.pass.label} expiresAt={r.pass.expiresAt} initial={progress ?? { done: 0, total: 0 }} />;
}

export default function ScanPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <main className={`${jakarta.className} min-h-dvh bg-[#FBF8FF] px-4 pb-10`}>
      <header className="mx-auto flex max-w-xl items-center py-5">
        <Image src="/brand/convena-logo.png" alt="Convena" width={640} height={173} className="h-8 w-auto" priority />
      </header>
      <div className="mx-auto max-w-xl">
        <Suspense fallback={<p className="mt-10 text-center text-sm text-[#5B5B70]">Loading…</p>}>
          <Content params={params} />
        </Suspense>
      </div>
    </main>
  );
}
