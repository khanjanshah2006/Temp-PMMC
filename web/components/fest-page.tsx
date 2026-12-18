import Link from "next/link";
import { Covering } from "@/components/covering";
import { EventHeader } from "@/components/event-header";
import { Face } from "@/components/face";
import { Icon } from "@/components/icon";
import { daysFrom, longDate } from "@/lib/dates";
import { type Clash, hours, isPast, type Member, needsCover, type TeamEvent, useEvents } from "@/lib/events";
import { useLoad } from "@/lib/use-load";

export function FestPage({ fest }: { fest: TeamEvent }) {
  const { events, setData: setEvents, failed } = useEvents(fest.starts_on, fest.ends_on);
  const clashes = useLoad<Clash[]>(`/events/${fest.id}/clashes`);
  const team = useLoad<Member[]>("/members");

  const inside = events?.filter((event) => event.parent_event_id === fest.id);
  const toCover = inside?.filter(needsCover).length ?? 0;
  const twice = new Set(clashes.data?.map(({ member_id }) => member_id)).size;

  function changed(event: TeamEvent) {
    setEvents((events) => events?.map((other) => (other.id === event.id ? event : other)));
    clashes.again();
  }

  const badge = "rounded-lg bg-(--warn) px-2 py-1 text-xs font-semibold text-(--warnt)";
  return (
    <main className="flex flex-col gap-4 p-2 md:p-4">
      <EventHeader
        event={fest}
        buttons={
          <Link href={`/events/new?fest=${fest.id}`} className="press-main flex h-11 items-center gap-2 rounded-full pr-4 pl-3 font-semibold md:h-9">
            <Icon name="plus" /> Add event
          </Link>
        }
      >
        {toCover > 0 && <span className={badge}>{toCover} to cover</span>}
        {twice > 0 && <span className={badge}>{twice === 1 ? "1 person" : `${twice} people`} on two events at once</span>}
      </EventHeader>
      {(failed || clashes.failed || team.failed) && <p role="alert" className="rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">Couldn't load all of this fest. Try again in a minute.</p>}
      <div className="grid items-start gap-4 md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))]">
        {inside && daysFrom(fest.starts_on, fest.ends_on).map((day, i) => {
          const today = inside.filter((event) => event.starts_on === day);
          return (
            <section key={day} className="panel p-4 pb-1">
              <h2 className="mb-3 text-base font-semibold">Day {i} <span className="text-xs font-normal text-(--tx2)">{longDate(day)}</span></h2>
              {today.length === 0 && <p className="border-t border-(--line) py-3 text-(--tx2)">No events yet</p>}
              {today.map((event) => (
                <article key={event.id} className="border-t border-(--line) py-3">
                  <Link href={`/events/${event.id}`} className="group block rounded-xl">
                    <h3 className="font-semibold group-hover:underline">{event.name}</h3>
                    <p className="text-xs text-(--tx2)">{[hours(event), event.venue].filter(Boolean).join(", ")}</p>
                  </Link>
                  <div className="mt-1 text-xs">
                    <Covering event={event} clashes={clashes.data} changed={changed} />
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </div>
      {inside && team.data && (
        <section className="panel p-4 pb-1">
          <h2 className="mb-3 text-base font-semibold">Who covers what</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-x-8">
            {team.data.map(({ id, name }) => (
              <div key={id} className="flex min-h-12 items-center gap-3 border-t border-(--line) py-2">
                <Face name={name} />
                <span className="w-20 truncate">{name}</span>
                <span className="flex-1 text-xs text-(--tx2)">
                  {inside.filter((event) => event.covering.some((member) => member.id === id)).map((event) => event.name).join(", ") || (isPast(fest) ? "Nothing" : "Nothing yet")}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
