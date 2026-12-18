"use client";

import Link from "next/link";
import { useState } from "react";
import { FindData } from "@/components/find-data";
import { Icon } from "@/components/icon";
import { Holder, MoveItem, type Moving } from "@/components/move-item";
import { type Transfer, Undo, WaitingCard } from "@/components/transfer";
import { namesOf, useCardsAndDrives } from "@/lib/cards";
import { useEquipment, whereIs } from "@/lib/equipment";
import { dates } from "@/lib/events";
import { useIsPmmc } from "@/lib/person";

export default function CardsAndDrives() {
  const { data: items, failed, again } = useCardsAndDrives();
  const [last, setLast] = useState<Transfer>();
  const { data: gear, again: againGear } = useEquipment(); // where each card and drive is
  const [moving, setMoving] = useState<Moving>();
  const isPmmc = useIsPmmc();

  const cards = items?.filter(({ type }) => type === "SD card") ?? [];
  const drives = items?.filter(({ type }) => type === "Drive") ?? [];
  const holding = cards.filter(({ events }) => events.length).length;
  const waiting = cards.flatMap((card) => card.events.map((event) => ({ card, event }))).sort((a, b) => a.event.starts_on.localeCompare(b.event.starts_on));

  const placed = (id: number) => {
    const item = gear?.find((one) => one.id === id);
    return item?.places[0] && { item, place: item.places[0], items: gear! };
  };
  const holder = (id: number) => {
    const found = placed(id);
    return found && <span className="-ml-2 block"><Holder {...found} move={setMoving} /></span>;
  };
  const inCase = (drive: number) => gear?.filter(({ type, places }) => type === "SD card" && places[0]?.inside_id === drive) ?? [];

  if (!items) return failed && <p role="alert" className="m-auto p-4 text-base">The SD cards and drives could not be loaded. Try again in a minute.</p>;
  return (
    <main className="flex flex-wrap items-start gap-4 p-2 md:p-4">
      <div className="flex min-w-0 flex-[100_1_560px] flex-col gap-4 max-md:basis-full">
        <div className="panel flex flex-wrap items-center gap-x-4 gap-y-2 p-2 pl-4">
          <h1 className="text-xl font-semibold max-md:sr-only">Cards and drives</h1>
          <span className="text-(--tx2)">{holding ? `${holding} of ${cards.length} cards still hold data` : `All ${cards.length} cards are free to use`}</span>
          {isPmmc && <Link href="/cards/old-event" className="press-main ml-auto flex h-11 items-center gap-2 rounded-full pr-4 pl-3 font-semibold md:h-9"><Icon name="plus" /> Add old event</Link>}
        </div>
        <section className="panel p-4 pb-1">
          <h2 className="mb-3 text-base font-semibold">Still to transfer</h2>
          {failed && <p role="alert" className="mb-3 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">This list may be old. Try again in a minute.</p>}
          {last && <Undo key={`${last.event.id} ${last.card.id}`} transfer={last} items={items} undone={() => (setLast(undefined), again())} />}
          {!waiting.length && <p className="border-t border-(--line) py-3 text-(--tx2)">No SD cards are waiting. After an event, open it and add the cards that hold it.</p>}
          {waiting.map(({ card, event }) => (
            <WaitingCard key={`${event.id} ${card.id}`} event={event} card={card} drives={drives} done={(transfer) => (setLast(transfer), again())}>
              <Link href={`/events/${event.id}`} className="font-semibold underline">{event.name}</Link>
              <span className="block text-xs text-(--tx2)">{dates(event)}</span>
            </WaitingCard>
          ))}
        </section>
        <FindData items={items} again={again} where={(id) => { const found = placed(id); return found ? whereIs(found.items, found.place).text : ""; }} />
      </div>
      <div className="flex flex-[30_1_304px] flex-col gap-4 max-md:basis-full">
        <section className="panel p-4 pb-1">
          <h2 className="mb-3 text-base font-semibold">SD cards</h2>
          {cards.map(({ id, name, events }) => (
            <div key={id} className="border-t border-(--line) py-2">
              <p className="flex min-h-8 items-center justify-between gap-2">
                <span className="font-semibold">{name}</span>
                <span className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${events.length ? "bg-(--warn) text-(--warnt)" : "bg-(--past) text-(--pastt)"}`}>{events.length ? "Holds data" : "Free to use"}</span>
              </p>
              {holder(id)}
            </div>
          ))}
        </section>
        <section className="panel p-4 pb-1">
          <h2 className="mb-3 text-base font-semibold">Drives</h2>
          {drives.map(({ id, name, events }) => (
            <div key={id} className="border-t border-(--line) py-2">
              <p className="flex min-h-8 items-center justify-between gap-2">
                <span className="font-semibold">{name}</span>
                <span className="text-right text-xs text-(--tx2)">
                  {events.length === 1 ? "1 event" : `${events.length} events`}
                  {inCase(id).length > 0 && `, ${namesOf(inCase(id))} in its case`}
                </span>
              </p>
              {holder(id)}
            </div>
          ))}
        </section>
      </div>
      {moving && gear && <MoveItem moving={moving} items={gear} close={() => setMoving(undefined)} again={againGear} />}
    </main>
  );
}
