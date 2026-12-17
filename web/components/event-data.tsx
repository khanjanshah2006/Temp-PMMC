import { useState } from "react";
import { type Transfer, Undo, WaitingCard } from "@/components/transfer";
import { save } from "@/lib/api";
import { type CardOrDrive, holds, namesOf, useCardsAndDrives } from "@/lib/cards";
import type { TeamEvent } from "@/lib/events";

/** Which SD cards still hold an event, and which drives it is on. Anyone on the team can change it. */
export function EventData({ event }: { event: TeamEvent }) {
  const { data: items, failed, again } = useCardsAndDrives();
  const [changing, setChanging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const [last, setLast] = useState<Transfer>();

  async function pick(item: CardOrDrive) {
    setSaving(true);
    setProblem("");
    try {
      await save(holds(item, event) ? "DELETE" : "PUT", `/events/${event.id}/${item.type === "Drive" ? "drives" : "cards"}/${item.id}`);
    } catch (error) {
      setProblem((error as Error).message);
    }
    again();
    setSaving(false);
  }

  const cards = items?.filter(({ type }) => type === "SD card") ?? [];
  const drives = items?.filter(({ type }) => type === "Drive") ?? [];
  const here = items?.filter((item) => holds(item, event)) ?? [];

  const choose = (question: string, choices: CardOrDrive[]) => (
    <fieldset disabled={saving} className="border-t border-(--line) py-3">
      <legend className="sr-only">{question}</legend>
      <p aria-hidden className="mb-2 font-semibold">{question}</p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2">
        {choices.map((item) => {
          const others = item.type === "SD card" ? item.events.filter(({ id }) => id !== event.id) : [];
          return (
            <button key={item.id} onClick={() => pick(item)} aria-pressed={holds(item, event)} className="press min-h-14 rounded-2xl border border-(--line) px-3 py-2 aria-pressed:border-(--ac) aria-pressed:bg-(--here)">
              <span className="block font-semibold">{item.name}</span>
              <span className={`block text-xs ${others.length ? "text-(--warnt)" : "text-(--tx2)"}`}>
                {others.length ? `${holds(item, event) ? "Also holds" : "Holds"} ${namesOf(others)}` : holds(item, event) ? "Added" : item.type === "Drive" ? "Not added" : "Free to use"}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );

  return (
    <section className="panel min-w-0 flex-[100_1_560px] p-4 pb-1 max-md:basis-full">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Where the data is</h2>
        {items && <button onClick={() => (setChanging(!changing), setLast(undefined), setProblem(""))} aria-expanded={changing} className="press-small">{changing ? "Done" : here.length ? "Change" : "Add SD card"}</button>}
      </div>
      {failed && <p role="alert" className="mb-3 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">The SD cards and drives could not be loaded. Try again in a minute.</p>}
      {problem && <p role="alert" className="mb-3 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
      {items && last && <Undo key={last.card.id} transfer={last} items={items} undone={() => (setLast(undefined), again())} />}
      {changing && choose("Which SD cards hold this event?", cards)}
      {changing && <p className="mb-3 text-xs text-(--tx2)">Remove a card only if you added it by mistake. If its data is copied, press Done and use Mark as transferred.</p>}
      {changing && choose("Which drives have a copy?", drives)}
      {items && !here.length && !changing && <p className="border-t border-(--line) py-3 text-(--tx2)">Nothing yet. After the event, add the SD cards that hold its photos and videos.</p>}
      {!changing && here.filter(({ type }) => type === "SD card").map((card) => (
        <WaitingCard key={card.id} event={event} card={card} drives={drives} done={(transfer) => (setLast(transfer), again())}>
          <span className="text-(--warnt)">Still to transfer</span>
        </WaitingCard>
      ))}
      {!changing && here.filter(({ type }) => type === "Drive").map(({ id, name }) => (
        <p key={id} className="flex min-h-12 items-center border-t border-(--line) font-semibold">{name}</p>
      ))}
    </section>
  );
}
