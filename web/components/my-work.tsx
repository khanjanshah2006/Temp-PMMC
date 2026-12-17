import Link from "next/link";
import type { CardOrDrive } from "@/lib/cards";
import { dates } from "@/lib/events";
import { useChange } from "@/lib/use-load";
import { type EventWork, fullName, placeOf, statusNames } from "@/lib/work";

/** What one member has to edit or sort. */
export function MyWork({ events, items, again }: { events: EventWork[]; items?: CardOrDrive[]; again: () => void }) {
  const { saving, problem, change } = useChange(again);
  const mine = events.flatMap((event) => event.folders.flatMap((folder) => folder.parts.map((part) => ({ event, part, name: fullName(folder, part), names: statusNames(folder) }))));
  const left = mine.filter(({ part }) => part.status !== "uploaded");
  const done = mine.filter(({ part }) => part.status === "uploaded");

  return (
    <main className="flex flex-col gap-4 p-2 md:p-4">
      <h1 className="panel px-4 py-3 text-xl font-semibold">My work</h1>
      {problem && <p role="alert" className="rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
      <div className="grid items-start gap-4 md:grid-cols-[repeat(auto-fit,minmax(340px,1fr))]">
        {left.length === 0 && <p className="panel px-4 py-6 text-(--tx2)">Nothing for you to finish</p>}
        {left.map(({ event, part, name, names }) => {
          const place = placeOf(event, items);
          return (
            <section key={part.id} className="panel p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold"><Link href={`/events/${event.id}`} className="underline">{event.name}</Link></h2>
                <span className="text-xs text-(--tx2)">{dates(event)}</span>
              </div>
              <p className="mt-1 font-semibold">{name}</p>
              <p className={`text-xs ${place.waiting ? "text-(--warnt)" : "text-(--tx2)"}`}>{place.text}</p>
              <div role="group" aria-label={`Status of ${event.name}, ${name}`} className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-(--side) p-1">
                {Object.entries(names).map(([status, text]) => (
                  <button key={status} onClick={() => change("PUT", `/parts/${part.id}/status`, status)} disabled={saving} aria-pressed={part.status === status} className="press h-11 rounded-full border border-transparent text-center text-(--tx2) aria-pressed:border-(--line) aria-pressed:bg-(--canvas) aria-pressed:font-semibold aria-pressed:text-(--tx)">{text}</button>
                ))}
              </div>
            </section>
          );
        })}
        {done.length > 0 && (
          <section className="panel px-4 pt-3 pb-1">
            <h2 className="mb-2 text-base font-semibold">Uploaded</h2>
            {done.map(({ event, part, name, names }) => (
              <div key={part.id} className="flex min-h-14 items-center gap-2 border-t border-(--line)">
                <p className="min-w-0 flex-1 font-semibold">{event.name} <span className="block text-xs font-normal text-(--tx2)">{name}</span></p>
                <button onClick={() => change("PUT", `/parts/${part.id}/status`, "in_progress")} disabled={saving} aria-label={`Move ${event.name}, ${name} back to ${names.in_progress}`} className="press h-11 rounded-full px-3 text-(--tx2)">Move back</button>
              </div>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
