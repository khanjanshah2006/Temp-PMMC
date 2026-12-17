import { useState } from "react";
import { Face } from "@/components/face";
import { save } from "@/lib/api";
import { longDate } from "@/lib/dates";
import { type Clash, clock, isPast, type Member, needsCover, type TeamEvent } from "@/lib/events";
import { useIsPmmc } from "@/lib/person";
import { useLoad } from "@/lib/use-load";

type Props = {
  event: TeamEvent;
  clashes?: Clash[]; // of this event, or of all events of its fest
  changed: (event: TeamEvent) => void;
  startOpen?: boolean;
};

/** Who is covering an event. The PMMC account can change it. */
export function Covering({ event, clashes = [], changed, startOpen }: Props) {
  const isPmmc = useIsPmmc();
  const [chosen, setChosen] = useState(isPmmc && startOpen ? event.covering : undefined); // only while choosing
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  async function finish() {
    setSaving(true);
    setProblem("");
    try {
      changed(await save<TeamEvent>("PUT", `/events/${event.id}/covering`, chosen!.map(({ id }) => id)));
      setChosen(undefined);
    } catch (error) {
      setProblem((error as Error).message);
    }
    setSaving(false);
  }

  const small = "press h-11 rounded-full border border-(--line) px-4 text-xs font-semibold md:h-8";
  if (chosen) {
    return (
      <div className="flex flex-col gap-3">
        <PickMembers when={event} chosen={chosen} setChosen={setChosen} />
        {problem && <p role="alert" className="rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
        <div className="flex justify-end gap-2">
          <button onClick={() => (setChosen(undefined), setProblem(""))} className={small}>Cancel</button>
          <button onClick={finish} disabled={saving} className="press-main h-11 rounded-full px-5 text-xs font-semibold md:h-8">Save</button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="flex min-h-9 items-center gap-2">
        {event.covering.length > 0 ? (
          <>
            <span className="flex gap-0.5">{event.covering.map(({ id, name }) => <Face key={id} name={name} />)}</span>
            <span className="min-w-0 flex-1">{event.covering.map(({ name }) => name).join(", ")}</span>
          </>
        ) : (
          <span className="flex-1"><span className={needsCover(event) ? "rounded-lg bg-(--warn) px-2 py-1 font-semibold text-(--warnt)" : "text-(--tx2)"}>{isPast(event) ? "Nobody covered this" : "Nobody is covering this"}</span></span>
        )}
        {isPmmc && <button onClick={() => setChosen(event.covering)} aria-label={`Change who is covering ${event.name}`} className={small}>Change</button>}
      </div>
      <ClashNote clashes={clashes.filter((clash) => clash.event_id === event.id)} members={event.covering} />
    </div>
  );
}

type Times = Pick<TeamEvent, "starts_on" | "ends_on" | "start_time" | "end_time"> & { id?: number };
type PickProps = { when: Times; chosen: Member[]; setChosen: (members: Member[]) => void };

/** Buttons with everyone on the team, saying who is busy at that time. */
export function PickMembers({ when, chosen, setChosen }: PickProps) {
  const team = useLoad<Member[]>("/members");
  const known = when.starts_on && when.ends_on >= when.starts_on && (when.start_time || when.ends_on > when.starts_on);
  const asked = Object.entries({ starts_on: when.starts_on, ends_on: when.ends_on, start_time: when.start_time, end_time: when.end_time, event_id: when.id });
  const busy = useLoad<Clash[]>(known ? `/events/busy?${new URLSearchParams(asked.flatMap(([name, value]) => (value ? [[name, String(value)]] : [])))}` : "");
  const clashes = (known && busy.data) || [];

  const isChosen = (member: Member) => chosen.some(({ id }) => id === member.id);
  const everyone = [...(team.data ?? []), ...chosen.filter(({ id }) => team.data?.every((member) => member.id !== id))]; // someone who left can still be on it

  return (
    <div>
      {(team.failed || busy.failed) && <p role="alert" className="mb-2 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">The team, or who is busy, could not be loaded. Try again in a minute.</p>}
      {team.data?.length === 0 && <p className="text-(--tx2)">Nobody is on the team list yet</p>}
      <div className="grid grid-cols-4 gap-2">
        {everyone.map((member) => {
          const clash = clashes.find(({ member_id }) => member_id === member.id);
          return (
            <button
              key={member.id}
              type="button"
              aria-pressed={isChosen(member)}
              onClick={() => setChosen(isChosen(member) ? chosen.filter(({ id }) => id !== member.id) : [...chosen, member])}
              className="press flex min-h-15 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border border-(--line) px-1 py-1.5 text-center text-xs aria-pressed:border-(--ac) aria-pressed:bg-(--here) aria-pressed:font-semibold"
            >
              <Face name={member.name} />
              <span className="max-w-full truncate">{member.name}</span>
              {clash && <span className="max-w-full font-normal wrap-anywhere text-(--warnt)">Busy: {clash.event}</span>}
            </button>
          );
        })}
      </div>
      <ClashNote clashes={clashes} members={chosen} />
    </div>
  );
}

/** Says which of these members are on two events at once. Only a warning. */
function ClashNote({ clashes, members }: { clashes: Clash[]; members: Member[] }) {
  const notes = members.flatMap(({ id, name }) =>
    clashes.filter(({ member_id }) => member_id === id).map(({ event, starts_on, start_time }) => `${name} is also on ${event} (${longDate(starts_on)}${start_time ? `, ${clock(start_time)}` : ""}).`),
  );
  return notes.length > 0 && <p role="status" className="mt-2 rounded-2xl bg-(--warn) px-4 py-2 text-xs text-(--warnt)">{notes.join(" ")}</p>;
}
