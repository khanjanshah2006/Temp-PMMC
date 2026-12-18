import Link from "next/link";
import { OpenLink } from "@/components/calendar/open-link";
import { Face } from "@/components/face";
import { format, longDate, today } from "@/lib/dates";
import { colors, dates, festDay, hours, isPast, needsCover, type TeamEvent } from "@/lib/events";

type Props = { weeks: string[][]; day: string; setDay: (day: string) => void; events?: TeamEvent[] };

/** The month on a phone: dots on the days, and the events of the chosen day below. */
export function PhoneMonth({ weeks, day, setDay, events = [] }: Props) {
  const on = (day: string) => events.filter((event) => event.starts_on <= day && day <= event.ends_on);
  const fests = on(day).filter((event) => event.is_fest);
  const agenda = on(day).filter((event) => !event.is_fest);

  return (
    <div className="md:hidden">
      <div className="grid grid-cols-7 px-2 pb-2 text-center">
        {weeks[0].map((day) => <div key={day} className="text-xs text-(--tx2)">{format(day, { weekday: "short" })}</div>)}
        {weeks.flat().map((shown) => {
          const dots = on(shown).filter((event) => !event.is_fest);
          return (
            <button key={shown} onClick={() => setDay(shown)} aria-pressed={shown === day} aria-label={`${longDate(shown)}, ${dots.length === 1 ? "1 event" : `${dots.length} events`}${dots.some(needsCover) ? ", needs cover" : ""}`} className={`press flex h-13 flex-col items-center gap-1 rounded-2xl pt-1 ${shown === day ? "bg-(--hover)" : ""}`}>
              <span className={`grid size-8 place-items-center rounded-full font-semibold ${shown === today() ? "bg-(--ac) text-(--onac)" : shown.slice(0, 7) === day.slice(0, 7) ? "" : "text-(--tx2)"}`}>{+shown.slice(8)}</span>
              <span className="flex items-center gap-1">
                {dots.slice(0, 4).map((event) => <span key={event.id} className={`rounded-full ${needsCover(event) ? "size-2 border-[1.5px] border-(--dot)" : `size-1.5 ${isPast(event) ? "bg-(--tx2)" : "bg-(--ac)"}`}`} />)}
              </span>
            </button>
          );
        })}
      </div>
      {events.some(needsCover) && (
        <p className="flex items-center gap-2 px-4 pb-2 text-xs text-(--tx2)">
          <span aria-hidden className="size-2 rounded-full border-[1.5px] border-(--dot)" /> A ring marks an event that needs cover
        </p>
      )}
      <div className="flex flex-col gap-2 border-t border-(--line) p-4 pb-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{longDate(day)}</h2>
          {fests.map((fest) => (
            <Link key={fest.id} href={`/events/${fest.id}`} className="flex h-11 items-center rounded-full bg-(--fest) px-4 font-semibold text-(--festt)">{festDay(fest, day)}</Link>
          ))}
        </div>
        {!agenda.length && <p className="text-(--tx2)">No events on this day</p>}
        {agenda.map((event) => {
          const fest = events.find((other) => other.id === event.parent_event_id);
          return (
            <article key={event.id} className={`rounded-2xl px-4 py-3 ${colors(event)}`}>
              <h3 className="text-base font-semibold">{event.name}</h3>
              <p>{[event.ends_on > event.starts_on && dates(event), hours(event), event.venue].filter(Boolean).join(", ")}</p>
              {fest && <p>{festDay(fest, event.starts_on)}</p>}
              {needsCover(event) && <p className="my-2 font-semibold">Nobody is covering this</p>}
              <div className="my-2 flex flex-wrap gap-x-4 gap-y-2 empty:hidden">
                {event.covering.map(({ id, name }) => <span key={id} className="flex items-center gap-2"><Face name={name} /> {name}</span>)}
              </div>
              <OpenLink event={event} />
            </article>
          );
        })}
      </div>
    </div>
  );
}
