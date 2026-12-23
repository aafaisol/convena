import type { Metadata } from "next";
import { BarChart3, CalendarDays, Users } from "lucide-react";

import { AuthPanel } from "@/components/auth/auth-panel";
import { AuthShowcase } from "@/components/auth/auth-showcase";
import { LoginForm } from "@/components/auth/login-form";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Log in | Convena",
  description: "Log in to your Convena account to manage events and tickets.",
};

export default function LoginPage() {
  return (
    <main
      className={cn(
        jakarta.className,
        "grid min-h-screen grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]",
      )}
    >
      <AuthShowcase
        image="/images/auth/login.jpg"
        imageAlt="A smiling attendee checking her phone at a Convena event"
        imagePosition="30% 20%"
        mobileLabel="Welcome back"
        heading="Access your Convena account"
        body="Manage your events, track performance and stay connected with your audience."
        highlights={[
          { lines: ["Manage", "Events"], Icon: CalendarDays },
          { lines: ["Track", "Sales"], Icon: BarChart3 },
          { lines: ["Engage", "Attendees"], Icon: Users },
        ]}
      />
      <AuthPanel labelledBy="login-title">
        <header className="relative text-center">
          <svg
            aria-hidden
            viewBox="0 0 48 40"
            className="absolute -top-4 right-4 hidden h-10 w-12 text-[#6A12B8] sm:block"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
          >
            <path d="M8 6 L8 16" />
            <path d="M24 4 L16 18" />
            <path d="M44 22 L32 25" />
          </svg>
          <h1
            id="login-title"
            className="text-4xl leading-tight font-extrabold tracking-[-0.02em] text-[#14122B] sm:text-5xl"
          >
            Welcome Back
          </h1>
          <p className="mt-3 text-lg text-[#4A4862]">Log in to your Convena account.</p>
        </header>
        <LoginForm />
      </AuthPanel>
    </main>
  );
}
