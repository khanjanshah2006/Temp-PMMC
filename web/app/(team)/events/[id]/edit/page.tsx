"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { EventForm } from "@/components/event-form";
import { load } from "@/lib/api";
import type { TeamEvent } from "@/lib/events";

export default function EditEvent() {
  const { id } = useParams();
  const [event, setEvent] = useState<TeamEvent>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    load<TeamEvent>(`/events/${id}`).then(setEvent, () => setFailed(true));
  }, [id]);

  if (failed) return <p role="alert" className="m-auto p-4 text-base">This event could not be opened. It may have been deleted.</p>;
  return event && <EventForm event={event} />;
}
