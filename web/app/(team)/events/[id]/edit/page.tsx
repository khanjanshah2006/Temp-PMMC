"use client";

import { useParams } from "next/navigation";
import { EventForm } from "@/components/event-form";
import type { TeamEvent } from "@/lib/events";
import { useLoad } from "@/lib/use-load";

export default function EditEvent() {
  const { id } = useParams();
  const { data: event, failed } = useLoad<TeamEvent>(`/events/${id}`);

  if (failed) return <p role="alert" className="m-auto p-4 text-base">This event could not be opened. It may have been deleted.</p>;
  return event && <EventForm event={event} />;
}
