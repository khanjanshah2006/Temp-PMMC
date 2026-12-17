"use client";

import { useParams } from "next/navigation";
import { EventPage } from "@/components/event-page";
import { FestPage } from "@/components/fest-page";
import type { TeamEvent } from "@/lib/events";
import { useLoad } from "@/lib/use-load";

export default function OneEvent() {
  const { id } = useParams();
  const { data: event, setData: setEvent, failed } = useLoad<TeamEvent>(`/events/${id}`);

  if (failed) return <p role="alert" className="m-auto p-4 text-base">This event could not be opened. It may have been deleted.</p>;
  if (!event) return null;
  return event.is_fest ? <FestPage fest={event} /> : <EventPage event={event} changed={setEvent} />;
}
