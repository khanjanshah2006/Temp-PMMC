import { type ReactNode, useState } from "react";
import { save } from "@/lib/api";
import { type CardOrDrive, holds, namesOf, type StoredEvent } from "@/lib/cards";

type Shown = Pick<StoredEvent, "id" | "name">;

/** A transfer that was just made, and the drives it added to the event. */
export type Transfer = { event: Shown; card: CardOrDrive; drives: CardOrDrive[]; added: number[] };

type Props = { event: Shown; card: CardOrDrive; drives: CardOrDrive[]; done: (transfer: Transfer) => void; children: ReactNode };

/** A card that still holds an event. Marking it as transferred asks which drives its data is on now. */
export function WaitingCard({ event, card, drives, done, children }: Props) {
  const [chosen, setChosen] = useState<number[]>(); // ids of drives, only while choosing
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  async function finish() {
    setSaving(true);
    setProblem("");
    try {
      const added = await save<number[]>("POST", `/events/${event.id}/cards/${card.id}/transfer`, chosen!);
      setChosen(undefined);
      done({ event, card, drives: drives.filter(({ id }) => chosen!.includes(id)), added });
    } catch (error) {
      setProblem((error as Error).message);
    }
    setSaving(false);
  }

  return (
    <div className="border-t border-(--line) py-2">
      <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-2">
        <span className="min-w-20 rounded-lg bg-(--warn) px-2 py-1 text-center font-semibold text-(--warnt)">{card.name}</span>
        <span className="min-w-0 flex-1">{children}</span>
        <button onClick={() => (setChosen(chosen ? undefined : drives.filter((drive) => holds(drive, event)).map(({ id }) => id)), setProblem(""))} aria-expanded={!!chosen} aria-label={`Mark ${card.name} as transferred, ${event.name}`} className="press-small text-center max-md:basis-full">
          {chosen ? "Cancel" : "Mark as transferred"}
        </button>
      </div>
      {chosen && (
        <div className="mt-2 mb-1 max-w-100">
          <fieldset>
            <legend className="mb-1 font-semibold">Which drive is it on now?</legend>
            {drives.map(({ id, name }) => (
              <label key={id} className="press flex h-11 cursor-pointer items-center gap-2 rounded-xl px-3 font-semibold md:h-10">
                <input type="checkbox" className="size-5 accent-(--ac)" checked={chosen.includes(id)} onChange={({ target }) => setChosen(target.checked ? [...chosen, id] : chosen.filter((other) => other !== id))} />
                {name}
              </label>
            ))}
          </fieldset>
          {problem && <p role="alert" className="mt-2 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
          <button onClick={finish} disabled={saving || !chosen.length} className="press-main mt-2 h-11 w-full rounded-full text-center font-semibold md:h-10">Mark as transferred</button>
        </div>
      )}
    </div>
  );
}

/** Says what was just transferred, and can take it back. */
export function Undo({ transfer: { event, card, drives, added }, items, undone }: { transfer: Transfer; items: CardOrDrive[]; undone: () => void }) {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const now = items.find(({ id }) => id === card.id);
  const loaded = now && !holds(now, event); // until then the list is from before the transfer, so it cannot say what is free

  async function undo() {
    setSaving(true);
    try {
      await save("PUT", `/events/${event.id}/cards/${card.id}`); // first, so the data is always noted somewhere
      for (const drive of added) await save("DELETE", `/events/${event.id}/drives/${drive}`);
      undone();
    } catch (error) {
      setProblem((error as Error).message);
      setSaving(false);
    }
  }

  return (
    <div role="status" className="mb-3 flex items-center gap-3 rounded-2xl bg-(--ev) py-2 pr-2 pl-3 text-(--evt)">
      <span className="flex-1">{problem || `The ${event.name} data from ${card.name} is now on ${namesOf(drives)}. ${loaded ? `${card.name} ${now.events.length ? `still holds ${namesOf(now.events)}` : "is free to use again"}.` : ""}`}</span>
      <button onClick={undo} disabled={saving} aria-label="Undo the last transfer" className="press-small">Undo</button>
    </div>
  );
}
