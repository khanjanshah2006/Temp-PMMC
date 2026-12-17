import { Face } from "@/components/face";
import { format } from "@/lib/dates";
import { dates, hours, needsCover, type TeamEvent } from "@/lib/events";

type Props = { events?: TeamEvent[]; jump: (event: TeamEvent) => void };

/** Upcoming events with nobody covering them. Pressing one shows it in the calendar. */
export function NeedsCover({ events, jump }: Props) {
  const open = events?.filter(needsCover);
  return (
    <section className="panel p-4 [animation-delay:.05s] max-md:hidden">
      <h2 className="mb-3 text-base font-semibold">Needs cover</h2>
      {open?.length === 0 && <p className="text-(--tx2)">{events!.length ? "Every upcoming event is covered" : "Upcoming events that nobody is covering show here"}</p>}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
        {open?.map((event) => (
          <button key={event.id} onClick={() => jump(event)} className="rounded-2xl bg-(--warn) px-4 py-3 text-xs text-(--warnt)">
            <span className="block text-sm font-semibold">{event.name}</span>
            <span className="block">{[dates(event), hours(event)].filter(Boolean).join(", ")}</span>
            <span className="block">{event.venue}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/** The next events that someone is covering. */
export function ComingUp({ events, jump }: Props) {
  const covered = events?.filter((event) => !event.is_fest && event.covering.length).slice(0, 9);
  return (
    <aside className="panel flex-[30_1_320px] p-4 [animation-delay:.1s] max-md:hidden">
      <h2 className="mb-3 text-base font-semibold">Coming up</h2>
      {covered?.length === 0 && <p className="text-(--tx2)">No covered events coming up</p>}
      {covered?.map((event) => (
        <button key={event.id} onClick={() => jump(event)} className="press flex w-full items-center gap-4 border-t border-(--line) px-1 py-3 text-xs text-(--tx2)">
          <span className="w-10 shrink-0 text-center">
            <span className="block text-xl leading-6 font-semibold text-(--tx)">{+event.starts_on.slice(8)}</span>
            {format(event.starts_on, { month: "short" })}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-(--tx)">{event.name}</span>
            {[event.ends_on > event.starts_on && dates(event), hours(event), event.venue].filter(Boolean).join(", ")}
          </span>
          <span className="flex flex-col items-end gap-1 text-right">
            <span className="flex gap-0.5">{event.covering.map(({ id, name }) => <Face key={id} name={name} />)}</span>
            {event.covering.map(({ name }) => name).join(", ")}
          </span>
        </button>
      ))}
    </aside>
  );
}
