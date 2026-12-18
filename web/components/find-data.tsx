import Link from "next/link";
import { useState } from "react";
import { Confirm } from "@/components/form";
import { Icon } from "@/components/icon";
import { type CardOrDrive, type StoredEvent, namesOf } from "@/lib/cards";
import { format } from "@/lib/dates";
import { festDay } from "@/lib/events";
import { useIsPmmc } from "@/lib/person";
import { useChange } from "@/lib/use-load";

type Found = StoredEvent & { when: string; cards: CardOrDrive[]; drives: CardOrDrive[] };

/** Every event on a card or drive, newest first. */
function storedEvents(items: CardOrDrive[]) {
  const found = new Map<number, Found>();
  for (const item of items) {
    for (const event of item.events) {
      const when = [format(event.starts_on, { day: "numeric", month: "long", year: "numeric" }), event.fest && festDay(event.fest, event.starts_on)].filter(Boolean).join(", ");
      if (!found.has(event.id)) found.set(event.id, { ...event, when, cards: [], drives: [] });
      found.get(event.id)![item.type === "SD card" ? "cards" : "drives"].push(item);
    }
  }
  return [...found.values()].sort((a, b) => b.starts_on.localeCompare(a.starts_on));
}

export const plain = (text: string) => text.toLowerCase().replaceAll("’", "'"); // phones type a curly apostrophe

/** Finds which drive holds an event, by its name, year or fest, and where that drive is. */
export function FindData({ items, again, where }: { items: CardOrDrive[]; again: () => void; where: (id: number) => string }) {
  const isPmmc = useIsPmmc();
  const { saving, problem, change } = useChange(again);
  const [query, setQuery] = useState("");
  const [drive, setDrive] = useState<number>(); // shows only the events on it
  const [all, setAll] = useState(false);
  const [deleting, setDeleting] = useState<Found>();

  const events = storedEvents(items);
  const hits = events.filter(({ name, when, drives }) => plain(`${name} ${when}`).includes(plain(query.trim())) && (!drive || drives.some(({ id }) => id === drive)));
  const shown = all || query || drive ? hits : hits.slice(0, 6);

  return (
    <section className="panel p-4 pb-1">
      <h2 className="mb-3 text-base font-semibold">Find event data</h2>
      <div className="mb-3 flex flex-wrap gap-2">
        <label className="flex h-11 min-w-0 flex-[1_1_200px] items-center gap-2 rounded-2xl border border-(--line) px-3 outline-offset-2 outline-(--ac) focus-within:outline-2 md:h-9">
          <Icon name="search" className="size-5 text-(--tx2)" />
          <input type="search" value={query} onChange={({ target }) => setQuery(target.value)} aria-label="Search an event or year" placeholder="Search an event or year" className="size-full min-w-0 bg-transparent outline-none placeholder:text-(--tx2)" />
        </label>
        <div className="flex flex-wrap gap-1">
          {[undefined, ...items.filter(({ type }) => type === "Drive")].map((one) => (
            <button key={one?.id ?? 0} onClick={() => setDrive(one?.id)} aria-pressed={drive === one?.id} className="press h-11 rounded-full px-3 aria-pressed:bg-(--here) aria-pressed:font-semibold md:h-9">{one?.name ?? "All drives"}</button>
          ))}
        </div>
      </div>
      {problem && <p role="alert" className="mb-3 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
      {!hits.length && <p className="mb-3 text-(--tx2)">{events.length ? "No event found" : "Events appear here once their SD cards or drives are added"}</p>}
      {shown.map((event) => (
        <div key={event.id} className="grid min-h-14 items-center gap-x-4 gap-y-1 border-t border-(--line) py-2 md:grid-cols-[5fr_8fr]">
          <span className="min-w-0">
            {event.is_old ? <span className="block font-semibold">{event.name}</span> : <Link href={`/events/${event.id}`} className="block font-semibold underline">{event.name}</Link>}
            <span className="block text-xs text-(--tx2)">{event.when}</span>
          </span>
          <span className="flex flex-wrap items-center gap-x-8 gap-y-1">
            {event.drives.map(({ id, name }) => <span key={id}><span className="font-semibold">{name}</span>{where(id) && `, ${where(id)}`}</span>)}
            {event.cards.length > 0 && <span className="text-xs text-(--warnt)">Still on {namesOf(event.cards)}</span>}
            {isPmmc && event.is_old && <button onClick={() => setDeleting(event)} disabled={saving} aria-label={`Delete ${event.name}`} className="press-small ml-auto">Delete</button>}
          </span>
        </div>
      ))}
      {shown.length < hits.length && <button onClick={() => setAll(true)} className="press h-11 w-full border-t border-(--line) text-center font-semibold">Show all {hits.length} events</button>}
      {deleting && (
        <Confirm title={`Delete ${deleting.name}?`} yes="Delete" action={() => change("DELETE", `/events/${deleting.id}`)} close={() => setDeleting(undefined)}>
          It will no longer be found here. You can restore it for 30 days.
        </Confirm>
      )}
    </section>
  );
}
