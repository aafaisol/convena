import { redirect } from "next/navigation";

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(`/dashboard/events/${encodeURIComponent(slug)}/edit`);
}
