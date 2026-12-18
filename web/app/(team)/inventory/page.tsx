"use client";

import Link from "next/link";
import { type DragEvent, useState } from "react";
import { Face } from "@/components/face";
import { plain } from "@/components/find-data";
import { Icon } from "@/components/icon";
import { Holder, MoveItem, type Moving } from "@/components/move-item";
import { type Item, type Place, TYPES, useEquipment, whereIs } from "@/lib/equipment";
import type { Member } from "@/lib/events";
import { useIsPmmc } from "@/lib/person";
import { useChange, useLoad } from "@/lib/use-load";

type Row = Moving & { under: Place; note: string }; // an SD card in a drive's case is listed under the drive's place, with the note ", in Pibox 1 TB case"

const count = (rows: Row[]) => {
  const total = rows.reduce((sum, { place }) => sum + place.quantity, 0);
  return total === 1 ? "1 item" : `${total} items`;
};

export default function Inventory() {
  const { data: items, failed, again } = useEquipment();
  const [byType, setByType] = useState(false);
  const [query, setQuery] = useState("");
  const [opened, setOpened] = useState<number>(); // the bag shown on a phone
  const [moving, setMoving] = useState<Moving>();
  const [dragged, setDragged] = useState<Moving>();
  const [over, setOver] = useState(""); // the place it would be dropped on
  const team = useLoad<Member[]>("/members"); // anyone can be given something, not only those who have things
  const { problem, change } = useChange(again);
  const isPmmc = useIsPmmc();

  if (!items) return failed && <p role="alert" className="m-auto p-4 text-base">Couldn't load the inventory. Try again in a minute.</p>;

  const wanted = plain(query.trim());
  const hit = ({ item, place }: Moving) => plain(`${item.name} ${item.type} ${TYPES[item.type]} ${whereIs(items, place).text}`).includes(wanted);

  /** What is right at a place, except bags, which have their own panels. A drive brings the SD cards in its case. */
  const at = (here: (place: Place) => boolean) =>
    items.flatMap((item) => item.type === "Bag" ? [] : item.places.filter(here).flatMap((place): Row[] => [
      { item, place, under: place, note: "" },
      ...(item.type === "Drive" ? items.flatMap((card) => card.places.filter(({ inside_id }) => inside_id === item.id).map((inCase) => ({ item: card, place: inCase, under: place, note: `, in ${item.name} case` }))) : []),
    ])).filter(hit);

  // On a computer, items and bags can be dragged to a bag, a person, storage, or (for SD cards) a drive.
  // A tap still opens the full choice, also for moving only some of a counted item.
  const drag = (moving: Moving) => ({
    draggable: true,
    onDragStart: (event: DragEvent) => ((event.dataTransfer.effectAllowed = "move"), setDragged(moving)),
    onDragEnd: () => (setDragged(undefined), setOver("")),
  });
  const target = (key: string, member_id: number | null, inside_id: number | null, fits = true) => {
    const fine = !!dragged && fits && dragged.item.id !== inside_id;
    return {
      "data-over": over === key || undefined,
      // A drive in someone's list takes only SD cards. Anything else falls through to the person around it.
      onDragOver: (event: DragEvent) => fine && (event.preventDefault(), event.stopPropagation(), setOver(key)),
      onDragLeave: (event: DragEvent) => !event.currentTarget.contains(event.relatedTarget as Node) && setOver(""),
      onDrop: (event: DragEvent) => {
        if (!fine) return;
        event.preventDefault();
        event.stopPropagation();
        setOver("");
        const { place } = dragged!;
        if (member_id !== (place.member?.id ?? null) || inside_id !== place.inside_id) {
          change("POST", `/equipment/places/${place.id}/move`, { member_id, inside_id, quantity: place.quantity });
        }
      },
    };
  };
  const dropping = "outline-offset-2 outline-(--ac) data-over:outline-2";

  const bags = items.filter(({ type }) => type === "Bag").map((bag) => ({ bag, rows: at(({ inside_id }) => inside_id === bag.id) }))
    .filter(({ bag, rows }) => !wanted || rows.length || plain(bag.name).includes(wanted));
  const withPeople = at(({ member, inside_id }) => !!member && !inside_id);
  const holders = withPeople.map(({ under }) => under.member!);
  const people = [...new Map([...(wanted ? [] : (team.data ?? [])), ...holders].map((member) => [member.id, member])).values()];
  const stored = at(({ member, inside_id }) => !member && !inside_id);
  const kinds = Object.entries(TYPES).map(([type, title]) => ({
    title,
    list: items.filter((item) => item.type === type).map((item) => ({ item, spots: item.places.map((place) => ({ item, place })).filter(hit) })).filter(({ spots }) => spots.length),
  })).filter(({ list }) => list.length);

  const row = ({ item, place, note }: Row) => (
    <button key={place.id} {...drag({ item, place })} {...(item.type === "Drive" && target(`drive ${item.id}`, null, item.id, dragged?.item.type === "SD card"))} onClick={() => setMoving({ item, place })} aria-label={`${item.name}, ${whereIs(items, place).text}. Change where it is`} className={`press -mx-2 flex min-h-11 w-[calc(100%+16px)] max-w-none items-center gap-2 rounded-full px-2 py-1.5 whitespace-normal md:min-h-8 ${dropping}`}>
      <span className="min-w-0 flex-1">{item.name}<span className="text-(--tx2)">{note}</span></span>
      {place.quantity > 1 && <b>{place.quantity}</b>}
    </button>
  );

  return (
    <main className="flex flex-wrap items-start gap-4 p-2 md:p-4">
      <div className="panel flex flex-[1_1_100%] flex-wrap items-center gap-2 p-2 md:pl-4">
        <h1 className="mr-4 text-xl font-semibold max-md:sr-only">Inventory</h1>
        <div className="flex gap-1 max-md:order-1 max-md:grid max-md:flex-[1_1_100%] max-md:grid-cols-2">
          {[false, true].map((type) => (
            <button key={`${type}`} onClick={() => setByType(type)} aria-pressed={byType === type} className="press h-11 rounded-full px-3 text-center aria-pressed:bg-(--here) aria-pressed:font-semibold md:h-9">{type ? "By type" : "By place"}</button>
          ))}
        </div>
        <label className="flex h-11 min-w-0 flex-[1_1_240px] items-center gap-2 rounded-2xl border border-(--line) px-3 outline-offset-2 outline-(--ac) focus-within:outline-2 md:ml-2 md:h-9 md:max-w-100">
          <Icon name="search" className="size-5 text-(--tx2)" />
          <input type="search" value={query} onChange={({ target }) => setQuery(target.value)} aria-label="Search an item, bag or person" placeholder="Search an item, bag or person" className="size-full min-w-0 bg-transparent outline-none placeholder:text-(--tx2)" />
        </label>
        {isPmmc && <Link href="/inventory/new" aria-label="Add item" className="press-main ml-auto flex h-11 items-center gap-2 rounded-full px-3 font-semibold md:h-9 md:pr-4"><Icon name="plus" /> <span className="max-md:hidden">Add item</span></Link>}
        {failed && <p role="alert" className="flex-[1_1_100%] rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt) max-md:order-2">This list may be old. Try again in a minute.</p>}
        {problem && <p role="alert" className="flex-[1_1_100%] rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt) max-md:order-2">{problem}</p>}
      </div>

      {!kinds.length && <p className="panel flex-[1_1_100%] px-4 py-6 text-(--tx2)">{wanted ? "No item matches this search" : "No items yet"}</p>}

      {!byType && kinds.length > 0 && (
        <>
          <div aria-label="Bags" className="-mb-4 min-w-0 flex-[100_1_640px] [columns:2_320px] gap-4">
            {bags.map(({ bag, rows }) => {
              const shown = !!wanted || opened === bag.id;
              return (
                <section key={bag.id} {...target(`bag ${bag.id}`, null, bag.id, dragged?.item.type !== "Bag")} className={`panel mb-4 break-inside-avoid px-4 py-1 md:py-2 ${dropping}`}>
                  <div className="flex min-h-13 items-center gap-1 md:min-h-11">
                    <h2 className="flex-1 text-base font-semibold">{bag.name} <span className="text-xs font-normal text-(--tx2) max-md:block">{count(rows)}</span></h2>
                    <Holder items={items} item={bag} place={bag.places[0]} move={setMoving} drag={drag({ item: bag, place: bag.places[0] })} />
                    <button onClick={() => setOpened(shown ? undefined : bag.id)} aria-expanded={shown} aria-label={`Show what is in ${bag.name}`} className="press -mr-2 grid size-11 place-items-center rounded-full text-(--tx2) md:hidden">
                      <Icon name="down" className={`size-5 transition-transform ${shown ? "rotate-180" : ""}`} />
                    </button>
                  </div>
                  <div className={`border-t border-(--line) py-1 ${shown ? "" : "max-md:hidden"}`}>
                    {rows.length ? rows.map(row) : <p className="my-2 text-(--tx2)">Nothing in it</p>}
                  </div>
                </section>
              );
            })}
          </div>
          <aside className="flex flex-[30_1_304px] flex-col gap-4 max-md:basis-full">
            {people.length > 0 && (
              <section className="panel p-4">
                <h2 className="mb-3 text-base font-semibold">With people</h2>
                {people.map((member) => (
                  <div key={member.id} {...target(`member ${member.id}`, member.id, null)} className={`-mx-2 rounded-xl border-t border-(--line) px-2 py-2 ${dropping}`}>
                    <h3 className="flex min-h-8 items-center gap-2 font-semibold"><Face name={member.name} /> {member.name}</h3>
                    <div className="pl-8">{withPeople.filter(({ under }) => under.member!.id === member.id).map(row)}</div>
                  </div>
                ))}
              </section>
            )}
            {(stored.length > 0 || !wanted) && (
              <section {...target("storage", null, null)} className={`panel p-4 ${dropping}`}>
                <h2 className="mb-2 text-base font-semibold">In storage</h2>
                {stored.length ? stored.map(row) : <p className="text-(--tx2)">Nothing in storage</p>}
              </section>
            )}
          </aside>
        </>
      )}

      {byType && (
        <div aria-label="All items by type" className="min-w-0 flex-[1_1_100%] [columns:2_400px] gap-4">
          {kinds.map(({ title, list }) => (
            <section key={title} className="panel mb-4 break-inside-avoid px-4 pt-3 pb-2">
              <h2 className="mb-2 text-base font-semibold">{title}</h2>
              {list.map(({ item, spots }) => (
                <div key={item.id} className="flex items-start gap-3 border-t border-(--line) py-1">
                  <span className="min-w-0 flex-1 py-2 font-semibold md:py-1">{item.name}</span>
                  <span className="min-w-0 flex-1">
                    {spots.map(({ place }) => (
                      <button key={place.id} onClick={() => setMoving({ item, place })} aria-label={`${item.name}, ${whereIs(items, place).text}. Change where it is`} className="press -mx-2 block min-h-11 w-[calc(100%+16px)] max-w-none rounded-xl px-2 py-1 whitespace-normal md:min-h-8">
                        {place.quantity > 1 && <b>{place.quantity} </b>}
                        <span className={`text-(--tx2) ${place.quantity > 1 ? "" : "inline-block first-letter:uppercase"}`}>{whereIs(items, place).text}</span>
                      </button>
                    ))}
                  </span>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}

      {moving && <MoveItem moving={moving} items={items} close={() => setMoving(undefined)} again={again} />}
    </main>
  );
}
