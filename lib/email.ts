import "server-only";

export type EmailAttachment = { filename: string; content: Buffer; contentId?: string };

export function emailConfigured() {
  return !!process.env.RESEND_API_KEY;
}

/** Sends one email through Resend's REST API (no SDK needed). Never throws: returns { ok: false, error } instead. */
export async function sendEmail(input: { to: string; subject: string; html: string; text: string; attachments?: EmailAttachment[] }): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "RESEND_API_KEY is not set" };
  try {
    const res = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "Convena <onboarding@resend.dev>",
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
        attachments: input.attachments?.map((a) => ({ filename: a.filename, content: a.content.toString("base64"), ...(a.contentId ? { content_id: a.contentId } : {}) })),
      }),
      cache: "no-store",
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      return { ok: false, error: body?.message ?? `Resend answered ${res.status}` };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Email request failed" };
  }
}
