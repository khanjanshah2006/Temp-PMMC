import Link from "next/link";
import type { ReactNode } from "react";
import { dates, hours, type TeamEvent } from "@/lib/events";
import { useIsPmmc } from "@/lib/person";

/** The top of an event or fest page: its name, when and where it is, and the buttons. */
export function EventHeader({ event, children, buttons }: { event: TeamEvent; children?: ReactNode; buttons?: ReactNode }) {
  return (
    <header className="panel flex basis-full flex-wrap items-center gap-2 p-4 md:py-2 md:pr-2">
      <h1 className="mr-2 text-xl font-semibold">{event.name}</h1>
      <span className="text-(--tx2)">{[dates(event), hours(event), event.venue].filter(Boolean).join(", ")}</span>
      {children}
      {useIsPmmc() && (
        <span className="flex gap-2 max-md:basis-full md:ml-auto">
          <Link href={`/events/${event.id}/edit`} className="press flex h-11 items-center rounded-full border border-(--line) px-4 font-semibold md:h-9">Edit {event.is_fest ? "fest" : "event"}</Link>
          {buttons}
        </span>
      )}
    </header>
  );
}
