"use client";

import Link from "next/link";
import { useState } from "react";
import { type Transfer, Undo, WaitingCard } from "@/components/transfer";
import { useCardsAndDrives } from "@/lib/cards";
import { dates } from "@/lib/events";

export default function CardsAndDrives() {
  const { data: items, failed, again } = useCardsAndDrives();
  const [last, setLast] = useState<Transfer>();

  const cards = items?.filter(({ type }) => type === "SD card") ?? [];
  const drives = items?.filter(({ type }) => type === "Drive") ?? [];
  const waiting = cards.flatMap((card) => card.events.map((event) => ({ card, event }))).sort((a, b) => a.event.starts_on.localeCompare(b.event.starts_on));

  if (!items) return failed && <p role="alert" className="m-auto p-4 text-base">The SD cards and drives could not be loaded. Try again in a minute.</p>;
  return (
    <main className="flex flex-wrap items-start gap-4 p-2 md:p-4">
      <h1 className="sr-only">Cards and drives</h1>
      <section className="panel min-w-0 flex-[100_1_560px] p-4 pb-1 max-md:basis-full">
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
      <div className="flex flex-[30_1_304px] flex-col gap-4 max-md:basis-full">
        <section className="panel p-4 pb-1">
          <h2 className="mb-3 text-base font-semibold">SD cards</h2>
          {cards.map(({ id, name, events }) => (
            <p key={id} className="flex min-h-12 items-center justify-between gap-2 border-t border-(--line)">
              <span className="font-semibold">{name}</span>
              <span className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${events.length ? "bg-(--warn) text-(--warnt)" : "bg-(--past) text-(--pastt)"}`}>{events.length ? "Holds data" : "Free to use"}</span>
            </p>
          ))}
        </section>
        <section className="panel p-4 pb-1">
          <h2 className="mb-3 text-base font-semibold">Drives</h2>
          {drives.map(({ id, name, events }) => (
            <p key={id} className="flex min-h-12 items-center justify-between gap-2 border-t border-(--line)">
              <span className="font-semibold">{name}</span>
              <span className="text-xs text-(--tx2)">{events.length === 1 ? "1 event" : `${events.length} events`}</span>
            </p>
          ))}
        </section>
      </div>
    </main>
  );
}
