import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * A guest buyer has no account, so the link to their tickets carries a signature made from the order reference.
 * Only the server can make it. It is derived from a server-only secret (ORDER_LINK_SECRET, or the service key if unset).
 */
function secret() {
  const s = process.env.ORDER_LINK_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("ORDER_LINK_SECRET or SUPABASE_SERVICE_ROLE_KEY must be set");
  return s;
}

export function orderToken(reference: string) {
  return createHmac("sha256", secret()).update(`order:${reference}`).digest("hex").slice(0, 32);
}

export function validOrderToken(reference: string, token: string | undefined | null) {
  if (!token) return false;
  const a = Buffer.from(orderToken(reference));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function orderUrl(reference: string) {
  return `/orders/${encodeURIComponent(reference)}?k=${orderToken(reference)}`;
}
