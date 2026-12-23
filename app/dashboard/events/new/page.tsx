import type { Metadata } from "next";

import { CreateEventForm } from "@/components/dashboard/create-event-form";

export const metadata: Metadata = {
  title: "Create Event | Convena",
  robots: { index: false },
};

export default function CreateEventPage() {
  return <CreateEventForm />;
}
