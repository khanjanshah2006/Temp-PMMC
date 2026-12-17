import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Covering } from "@/components/covering";
import { EventData } from "@/components/event-data";
import { EventHeader } from "@/components/event-header";
import { Folders, Progress } from "@/components/folders";
import { type Clash, festDay, type TeamEvent } from "@/lib/events";
import { useLive, useLoad } from "@/lib/use-load";
import type { Folder } from "@/lib/work";

export function EventPage({ event, changed, again }: { event: TeamEvent; changed: (event: TeamEvent) => void; again: () => void }) {
  const assign = useSearchParams().has("assign");
  const clashes = useLoad<Clash[]>(`/events/${event.id}/clashes`);
  const folders = useLive<Folder[]>(`/events/${event.id}/folders`);
  const { data: fest } = useLoad<TeamEvent>(event.parent_event_id ? `/events/${event.parent_event_id}` : "");

  return (
    <main className="flex flex-wrap items-start gap-4 p-2 md:p-4">
      <EventHeader event={event}>
        {fest && <Link href={`/events/${fest.id}`} className="rounded-full bg-(--fest) px-3 py-1.5 text-xs font-semibold text-(--festt)">{festDay(fest, event.starts_on)}</Link>}
      </EventHeader>
      <aside className="flex min-w-0 flex-[30_1_304px] flex-col gap-4 max-md:basis-full md:order-last">
        <section className="panel p-4">
          <h2 className="mb-2 text-base font-semibold">Covering</h2>
          <Covering event={event} clashes={clashes.data} changed={(event) => (changed(event), clashes.again())} startOpen={assign} />
        </section>
        {folders.data && <Progress event={event} folders={folders.data} again={() => (again(), folders.again())} />}
      </aside>
      <div className="flex min-w-0 flex-[100_1_560px] flex-col gap-4 max-md:basis-full">
        <EventData event={event} />
        {folders.failed && <p role="alert" className="rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">The folders could not be loaded. Try again in a minute.</p>}
        {folders.data && <Folders event={event} folders={folders.data} again={folders.again} />}
      </div>
    </main>
  );
}
