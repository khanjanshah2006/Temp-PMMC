import { type CardOrDrive, holds, namesOf } from "@/lib/cards";

/** The orange tag of an SD card that still holds photos or videos. */
export const CardTag = ({ name, big }: { name: string; big?: boolean }) => (
  <span className={`rounded-lg bg-(--warn) px-2 font-semibold text-(--warnt) ${big ? "min-w-20 py-1 text-center" : "py-0.5 text-xs"}`}>{name}</span>
);

/** Cards that are not copied yet, said in words as well as in orange. */
export const StillOn = ({ cards }: { cards: CardOrDrive[] }) => (
  <span className="flex flex-wrap items-center gap-1">
    <span className="text-xs font-semibold text-(--warnt)">Still on</span>
    {cards.map(({ id, name }) => <CardTag key={id} name={name} />)}
  </span>
);

/** Where an event's photos and videos are. Cards come first, because someone still has to copy them. */
export function Place({ event, items = [] }: { event: { id: number }; items?: CardOrDrive[] }) {
  const here = items.filter((item) => holds(item, event));
  const cards = here.filter(({ type }) => type === "SD card");
  if (!cards.length) return <span className="text-xs text-(--tx2)">{namesOf(here)}</span>;
  return <StillOn cards={cards} />;
}
