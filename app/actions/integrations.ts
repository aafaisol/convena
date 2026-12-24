"use server";

import { INTEGRATIONS } from "@/lib/integrations-config";

export type IntegrationResult = { ok: true } | { ok: false; message: string };

const find = (id: unknown) => INTEGRATIONS.find((i) => i.id === id && i.kind === "app");

export async function connectIntegration(id: unknown): Promise<IntegrationResult> {
  if (!find(id)) return { ok: false, message: "We don't know that integration." };

  // TODO(convena): replace this stub.
  // 1. Get the signed-in organizer from Supabase Auth.
  // 2. Start the provider's OAuth flow (or, for Webhook, ask for the endpoint URL and create a signing secret).
  // 3. Store the tokens encrypted, server-side only, and save an organization_integrations row after the provider redirects back.
  // 4. Payments: Convena takes payments through Flutterwave, so decide what a card-payments integration like Stripe should do.
  // Right now nothing is connected, the page only pretends.
  return { ok: true };
}

export async function disconnectIntegration(id: unknown): Promise<IntegrationResult> {
  if (!find(id)) return { ok: false, message: "We don't know that integration." };

  // TODO(convena): revoke the provider's token, then delete the organization_integrations row. Right now nothing is disconnected.
  return { ok: true };
}

export async function requestApiKey(): Promise<IntegrationResult> {
  // TODO(convena): create a hashed API key, show it once, and let the organizer revoke it. The Convena API doesn't exist yet.
  return { ok: false, message: "API keys aren't available yet. We'll let you know when they are." };
}
