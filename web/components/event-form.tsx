import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ChangeEvent, type ReactNode, type SubmitEvent, useRef, useState } from "react";
import { PickMembers } from "@/components/covering";
import { save } from "@/lib/api";
import { type CardOrDrive, namesOf } from "@/lib/cards";
import { daysFrom, format, today } from "@/lib/dates";
import { festDay, type TeamEvent, useEvents } from "@/lib/events";
import { useLoad } from "@/lib/use-load";

type Props = {
  event?: TeamEvent; // the one to edit
  start?: { fest: string; day: string }; // what a new one begins with
  again?: (fest: string, day: string) => void;
};

/** Adds or edits an event or a fest. */
export function EventForm({ event, start, again }: Props) {
  const router = useRouter();
  const [values, setValues] = useState({
    kind: event?.is_fest ? "fest" : "event",
    fest: String(event?.parent_event_id ?? start?.fest ?? ""),
    name: event?.name ?? "",
    venue: event?.venue ?? "",
    from: event?.starts_on ?? start?.day ?? "",
    to: event && (event.is_fest || event.ends_on > event.starts_on) ? event.ends_on : "",
    starts: event?.start_time?.slice(0, 5) ?? "",
    ends: event?.end_time?.slice(0, 5) ?? "",
  });
  const [covering, setCovering] = useState(event?.covering ?? []);
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState<TeamEvent>();
  const [problem, setProblem] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const { events, failed } = useEvents(event && event.starts_on < today() ? event.starts_on : today());

  const festId = event?.parent_event_id ?? start?.fest;
  const own = useLoad<TeamEvent>(festId ? `/events/${festId}` : ""); // the fest it began with, which may be over

  const isFest = values.kind === "fest";
  const fests = events?.filter((one) => one.is_fest && one.ends_on >= today()) ?? [];
  if (own.data && own.data.ends_on < today()) fests.unshift(own.data);
  const fest = isFest ? undefined : fests.find((one) => String(one.id) === values.fest);
  const lastDay = fest ? values.from : values.to || values.from;
  const inside = events?.filter((one) => one.parent_event_id === event?.id) ?? [];
  const { data: items } = useLoad<CardOrDrive[]>(event ? "/cards-and-drives" : "");
  const full = items?.filter((item) => item.type === "SD card" && item.events.some(({ id }) => id === event?.id || inside.some((one) => one.id === id))) ?? [];

  // Where Cancel and Done go. An event in a fest goes back to the fest.
  const back = event ? `/events/${event.id}` : added?.is_fest ? `/events/${added.id}` : fest ? `/events/${fest.id}` : `/${added ? `?day=${added.starts_on}` : ""}`;
  const times = { starts_on: values.from, ends_on: lastDay, start_time: (!isFest && values.starts) || null, end_time: (!isFest && values.ends) || null };

  /** Connects an input to one of the values. */
  const field = (name: keyof typeof values) => ({
    name,
    value: values[name],
    onChange: ({ target }: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [name]: target.value }),
  });

  async function attempt(work: () => Promise<void>) {
    setSaving(true);
    setProblem("");
    try {
      await work();
    } catch (error) {
      setProblem((error as Error).message);
      setSaving(false);
    }
  }

  function submit(submitted: SubmitEvent) {
    submitted.preventDefault();
    const details = {
      name: values.name,
      venue: values.venue,
      is_fest: isFest,
      parent_event_id: fest?.id ?? null,
      ...times,
      covering: isFest || covering === event?.covering ? undefined : covering.map(({ id }) => id), // not changed here, so left out: someone else may have changed it
    };
    attempt(async () => {
      if (event) {
        await save("PUT", `/events/${event.id}`, details);
        router.push(back);
      } else {
        setAdded(await save<TeamEvent>("POST", "/events", details));
      }
    });
  }

  const remove = () =>
    attempt(async () => {
      await save("DELETE", `/events/${event!.id}`);
      router.push(`/?day=${event!.starts_on}`);
    });

  if (failed || own.failed) return <p role="alert" className="m-auto p-4 text-base">The form could not be opened. Try again in a minute.</p>;
  if (!events || (festId && !own.data)) return null;

  return (
    <main className="w-full p-2 md:p-4">
      <div className="panel mx-auto max-w-[608px] p-4 md:p-6">
        {added ? (
          <div role="status">
            <h1 className="text-base font-semibold">{added.name} is saved{fest && ` in ${festDay(fest, added.starts_on)}`}</h1>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => again!(isFest ? String(added.id) : values.fest, isFest || fest ? added.starts_on : "")} className={second}>
                {isFest ? "Add its events" : fest ? `Add another to ${fest.name}` : "Add another"}
              </button>
              <Link href={back} className={main}>Done</Link>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5">
            <h1 className="text-xl font-semibold">{event ? `Edit ${event.is_fest ? "fest" : "event"}` : "Add event"}</h1>
            {!event && <Choice label="What is it?" options={[["event", "Event"], ["fest", "Fest"]]} {...field("kind")} />}
            {!isFest && fests.length > 0 && (
              <div>
                <Choice label="Is it part of a fest?" options={[["", "No fest"], ...fests.map((one): Option => [String(one.id), one.name])]} {...field("fest")} />
                <p className="mt-2 text-xs text-(--tx2)">Choose a fest only if this is one of its events. Other events can be on the same days.</p>
              </div>
            )}
            <Labelled text="Name"><input className="field" required {...field("name")} /></Labelled>
            <Labelled text="Venue"><input className="field" required {...field("venue")} /></Labelled>
            {fest ? (
              <Choice label="Which day?" required options={daysFrom(fest.starts_on, fest.ends_on).map((day, i) => [day, `Day ${i}, ${format(day, { weekday: "short", day: "numeric", month: "short" })}`])} {...field("from")} />
            ) : (
              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                <Labelled text={isFest ? "First day" : "Date"}><input type="date" className="field" required min={earliest} {...field("from")} /></Labelled>
                <Labelled text="Last day" optional={!isFest}><input type="date" className="field" required={isFest} min={values.from || earliest} {...field("to")} /></Labelled>
              </div>
            )}
            {isFest ? (
              <p className="text-(--tx2)">The first day is Day 0. {event ? "If both dates move by the same number of days, its events move too." : "Add its events after saving."}</p>
            ) : (
              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                <Labelled text="Starts" optional={lastDay > values.from}><input type="time" className="field" required={lastDay === values.from || !!values.ends} {...field("starts")} /></Labelled>
                <Labelled text="Ends" optional>
                  <input type="time" className="field" {...field("ends")} />
                  {lastDay === values.from && values.ends && values.ends < values.starts && <span className="mt-1 block text-xs text-(--tx2)">After midnight, on the next day</span>}
                </Labelled>
              </div>
            )}
            {!isFest && (
              <fieldset>
                <legend className="mb-1 font-semibold">Who is covering it? <span className="font-normal text-(--tx2)">(optional)</span></legend>
                <PickMembers when={{ ...times, id: event?.id }} chosen={covering} setChosen={setCovering} />
              </fieldset>
            )}
            {problem && <p role="alert" className="rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
            <div className="flex flex-wrap gap-2 border-t border-(--line) pt-4">
              {event && <button type="button" onClick={() => dialog.current!.showModal()} className={second}>Delete</button>}
              <Link href={back} className={`${second} ml-auto`}>Cancel</Link>
              <button disabled={saving} className={main}>Save</button>
            </div>
          </form>
        )}
      </div>
      {event && (
        <dialog ref={dialog} aria-labelledby="delete" className="m-auto bg-transparent p-4 text-(--tx) backdrop:bg-black/30 backdrop:backdrop-blur-sm">
          <form method="dialog" className="panel popup max-w-96 p-5">
            <h2 id="delete" className="text-base font-semibold">Delete {event.name}?</h2>
            <p className="mt-2 text-(--tx2)">{inside.length > 0 && `Its ${inside.length === 1 ? "event goes" : `${inside.length} events go`} with it. `}{!items ? "Its SD cards could not be checked. " : full.length > 0 && `${namesOf(full)} still ${full.length === 1 ? "holds" : "hold"} its photos or videos. `}You can restore {inside.length ? "everything" : "it"} for 30 days.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button className={second}>Keep it</button>
              <button onClick={remove} className={main}>Delete</button>
            </div>
          </form>
        </dialog>
      )}
    </main>
  );
}

const earliest = "2000-01-01"; // without it, typing 26 as the year means the year 26

const second = "press flex h-11 items-center rounded-full border border-(--line) px-4 font-semibold";
const main = "press-main flex h-11 items-center rounded-full px-5 font-semibold";

function Labelled({ text, optional, children }: { text: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="min-w-0">
      <span className="mb-1 block font-semibold">{text} {optional && <span className="font-normal text-(--tx2)">(optional)</span>}</span>
      {children}
    </label>
  );
}

type Option = [value: string, text: string];
type ChoiceProps = { label: string; options: Option[]; name: string; value: string; onChange: (change: ChangeEvent<HTMLInputElement>) => void; required?: boolean };

/** A row of buttons of which one is chosen. */
function Choice({ label, options, name, value, onChange, required }: ChoiceProps) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([option, text]) => (
          <label key={option} className="press relative flex h-11 cursor-pointer items-center rounded-full border border-(--line) px-4 outline-offset-2 outline-(--ac) has-checked:border-(--ac) has-checked:bg-(--here) has-checked:font-semibold has-focus-visible:outline-2">
            <input type="radio" className="absolute inset-0 cursor-pointer opacity-0" name={name} value={option} checked={value === option} onChange={onChange} required={required} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
