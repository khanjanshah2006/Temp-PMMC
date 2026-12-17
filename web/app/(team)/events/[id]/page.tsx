"use client";

import { useParams } from "next/navigation";
import { EventPage } from "@/components/event-page";
import { FestPage } from "@/components/fest-page";
import type { TeamEvent } from "@/lib/events";
import { useLoad } from "@/lib/use-load";

export default function OneEvent() {
  const { id } = useParams();
  const { data: event, setData: setEvent, failed, again } = useLoad<TeamEvent>(`/events/${id}`);

  if (!event) return failed && <p role="alert" className="m-auto p-4 text-base">This event could not be opened. It may have been deleted.</p>;
  return (
    <>
      {failed && <p role="alert" className="mx-2 mt-2 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt) md:mx-4 md:mt-4">This page may be old. Try again in a minute.</p>}
      {event.is_fest ? <FestPage fest={event} /> : <EventPage event={event} changed={setEvent} again={again} />}
    </>
  );
}
