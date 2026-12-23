"use client";

import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

import { subscribe, type SubscribeState } from "@/app/actions/subscribe";
import { cn } from "@/lib/utils";

const initialState: SubscribeState = { status: "idle", message: "" };

export function NewsletterForm() {
  const [state, formAction, pending] = useActionState(subscribe, initialState);

  return (
    <form action={formAction} noValidate className="max-w-md">
      <div className="flex items-center rounded-full bg-white p-1.5 ring-2 ring-[#8B5CF6]/60 focus-within:ring-[#C4A6FF]">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Enter your email"
          aria-describedby="newsletter-status"
          className="h-11 w-0 min-w-0 flex-1 rounded-full bg-transparent px-4 text-base text-[#14122B] placeholder:text-[#6B6B80] focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          aria-label="Subscribe"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#6D28F2,#9B3DF0)] text-white transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
        >
          {pending ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <ArrowRight className="size-5" aria-hidden />
          )}
        </button>
      </div>
      <p
        id="newsletter-status"
        role="status"
        className={cn(
          "mt-2 min-h-5 text-sm",
          state.status === "error" ? "text-[#FFB4C8]" : "text-[#CDEFD6]",
        )}
      >
        {state.message}
      </p>
    </form>
  );
}
