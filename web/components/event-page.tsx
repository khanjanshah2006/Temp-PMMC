import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Covering } from "@/components/covering";
import { EventData } from "@/components/event-data";
import { EventHeader } from "@/components/event-header";
import { type Clash, festDay, type TeamEvent } from "@/lib/events";
import { useLoad } from "@/lib/use-load";

export function EventPage({ event, changed }: { event: TeamEvent; changed: (event: TeamEvent) => void }) {
  const assign = useSearchParams().has("assign");
  const clashes = useLoad<Clash[]>(`/events/${event.id}/clashes`);
  const { data: fest } = useLoad<TeamEvent>(event.parent_event_id ? `/events/${event.parent_event_id}` : "");

  return (
    <main className="flex flex-wrap items-start gap-4 p-2 md:p-4">
      <EventHeader event={event}>
        {fest && <Link href={`/events/${fest.id}`} className="rounded-full bg-(--fest) px-3 py-1.5 text-xs font-semibold text-(--festt)">{festDay(fest, event.starts_on)}</Link>}
      </EventHeader>
      <section className="panel min-w-0 flex-[30_1_304px] p-4 max-md:basis-full md:order-last">
        <h2 className="mb-2 text-base font-semibold">Covering</h2>
        <Covering event={event} clashes={clashes.data} changed={(event) => (changed(event), clashes.again())} startOpen={assign} />
      </section>
      <EventData event={event} />
    </main>
  );
}
