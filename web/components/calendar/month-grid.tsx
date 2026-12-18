import { Fragment } from "react";
import { OpenLink } from "@/components/calendar/open-link";
import { Face } from "@/components/face";
import { Icon } from "@/components/icon";
import { format, today } from "@/lib/dates";
import { colors, dates, festDay, hours, needsCover, type TeamEvent } from "@/lib/events";

type Props = { weeks: string[][]; month: string; events: TeamEvent[]; open: string; setOpen: (open: string) => void };

const rank = (event: TeamEvent) => (event.is_fest ? 0 : event.ends_on > event.starts_on ? 1 : 2);

/** The month on a laptop: one bar for each event, across its days. */
export function MonthGrid({ weeks, month, events, open, setOpen }: Props) {
  const sorted = events.toSorted((a, b) => rank(a) - rank(b)); // fests on top, then long events

  return (
    <div className="max-md:hidden">
      <div className="grid grid-cols-7 text-xs text-(--tx2)">
        {weeks[0].map((day) => <div key={day} className="px-3 py-2">{format(day, { weekday: "short" })}</div>)}
      </div>
      {weeks.map((week, row) => (
        // The browser puts every bar in the first free row of its days.
        <div key={week[0]} className="relative grid min-h-21 auto-rows-[24px] grid-cols-7 grid-flow-dense gap-y-1 border-t border-(--line) pb-2 last:border-b">
          {week.map((day, i) => (
            <Fragment key={day}>
              <div className={`absolute inset-0 border-(--line) ${i < 6 ? "border-r" : ""} ${day.startsWith(month) ? "" : "bg-(--side)"}`} style={{ gridColumn: `${i + 1} / ${i + 2}` }} />
              <time dateTime={day} aria-current={day === today() ? "date" : undefined} style={{ gridColumn: i + 1, gridRow: 1 }} className={`relative m-1 mb-0 grid size-6 place-items-center rounded-full text-xs font-semibold ${day === today() ? "bg-(--ac) text-(--onac)" : day.startsWith(month) ? "" : "text-(--tx2)"}`}>
                {+day.slice(8)}
              </time>
            </Fragment>
          ))}
          {sorted.filter((event) => event.starts_on <= week[6] && event.ends_on >= week[0]).map((event) => {
            const first = Math.max(0, week.indexOf(event.starts_on));
            const last = event.ends_on > week[6] ? 6 : week.indexOf(event.ends_on);
            const key = event.id + week[first];
            const shape = `${event.starts_on >= week[0] ? "ml-1 rounded-l" : ""} ${event.ends_on <= week[6] ? "mr-1 rounded-r" : ""}`;
            const beside = first < 4 && last < 4 ? "left-full" : first > 2 ? "right-full" : "left-1/4";
            const height = beside !== "left-1/4" ? (row < 2 ? "top-0" : "bottom-0") : row < 2 ? "top-full" : "bottom-full";
            return (
              <div
                key={event.id}
                style={{ gridColumn: `${first + 1} / ${last + 2}`, gridRow: needsCover(event) ? "span 2" : undefined }} // two lines: the name, and the words
                className={`relative top-1 min-w-0 ${shape} ${open === key ? "z-20" : ""}`}
                onMouseEnter={() => setOpen(key)}
                onMouseLeave={() => setOpen("")}
                onFocus={() => setOpen(key)}
                onBlur={({ currentTarget, relatedTarget }) => !currentTarget.contains(relatedTarget) && setOpen("")}
              >
                <button onClick={() => setOpen(key)} aria-expanded={open === key} className={`block ${needsCover(event) ? "h-13" : "h-6"} w-full px-1 text-xs ${event.is_fest ? "font-semibold" : "font-medium"} ${shape.replace("ml-1", "").replace("mr-1", "")} ${colors(event)}`}>
                  <span className="block truncate">{event.name}</span>
                  {needsCover(event) && <span className="block truncate font-normal">Needs cover</span>}
                </button>
                {open === key && (
                  <div className={`absolute w-72 p-2 ${beside} ${height}`}>
                    <Details event={event} fest={events.find((other) => other.id === event.parent_event_id)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Details({ event, fest }: { event: TeamEvent; fest?: TeamEvent }) {
  return (
    <div role="status" className="panel popup flex flex-col gap-3 p-4">
      <div>
        <p className="text-base font-semibold">{event.name}</p>
        {fest && <p className="text-(--tx2)">{festDay(fest, event.starts_on)}</p>}
      </div>
      <p className="flex items-center gap-3"><Icon name="clock" className="size-4.5 text-(--tx2)" /> {[dates(event), hours(event)].filter(Boolean).join(", ")}</p>
      <p className="flex items-center gap-3"><Icon name="place" className="size-4.5 text-(--tx2)" /> {event.venue}</p>
      {event.covering.length > 0 && <p className="pt-1 font-semibold text-(--tx2)">Covering</p>}
      {event.covering.map(({ id, name }) => <p key={id} className="flex items-center gap-1.5"><Face name={name} /> {name}</p>)}
      {needsCover(event) && <p className="-mx-2 self-start rounded-lg bg-(--warn) px-2 py-1 font-semibold text-(--warnt)">Nobody is covering this</p>}
      <OpenLink event={event} />
    </div>
  );
}
