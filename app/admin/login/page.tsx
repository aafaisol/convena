import type { Metadata } from "next";
import Image from "next/image";
import { BarChart3, Layers, Settings, ShieldCheck, Users } from "lucide-react";

import { AdminLoginForm } from "@/components/auth/admin-login-form";
import { AuthPanel } from "@/components/auth/auth-panel";
import { AuthShowcase } from "@/components/auth/auth-showcase";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin sign in | Convena",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className={cn(jakarta.className, "grid min-h-screen grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)]")}>
      <AuthShowcase
        image="/images/auth/admin-login.jpg"
        imageAlt="Attendees watching a speaker on stage under purple lights"
        imagePosition="60% 40%"
        mobileLabel="Admin Portal"
        badge={{ label: "Admin Portal", Icon: ShieldCheck }}
        heading="Manage Events at Scale"
        body="The central hub for overseeing events, organizers, transactions and platform activity on Convena."
        stackedHighlights
        highlights={[
          { lines: ["Platform", "Analytics"], Icon: BarChart3 },
          { lines: ["Event", "Oversight"], Icon: Layers },
          { lines: ["User", "Management"], Icon: Users },
          { lines: ["Platform", "Settings"], Icon: Settings },
        ]}
      />
      <AuthPanel labelledBy="admin-login-title">
        <header className="text-center">
          <Image src="/brand/convena-logo.png" alt="Convena" width={640} height={173} priority className="mx-auto h-12 w-auto sm:h-14" />
          <p className="mx-auto mt-5 inline-flex items-center gap-2 rounded-xl bg-[#F1EAFE] px-4 py-2 text-base font-semibold text-[#6A12B8]">
            <ShieldCheck className="size-5" aria-hidden /> Admin Portal
          </p>
          <h1 id="admin-login-title" className="mt-7 text-4xl leading-tight font-extrabold tracking-[-0.02em] text-[#14122B] sm:text-5xl">
            Welcome Back
          </h1>
          <p className="mt-3 text-lg text-[#4A4862]">Sign in to your Convena admin account</p>
        </header>
        <AdminLoginForm />
      </AuthPanel>
    </main>
  );
}
