"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ComingUp, NeedsCover } from "@/components/calendar/lists";
import { MonthGrid } from "@/components/calendar/month-grid";
import { PhoneMonth } from "@/components/calendar/phone-month";
import { Icon } from "@/components/icon";
import { addMonths, format, monthWeeks, today } from "@/lib/dates";
import { type TeamEvent, useEvents } from "@/lib/events";
import { useIsPmmc } from "@/lib/person";

export default function Calendar() {
  const asked = useSearchParams().get("day"); // the form sends the day of what it saved
  const [day, setDay] = useState(asked ?? today()); // the chosen day, which also decides the month
  const [open, setOpen] = useState(""); // the event whose details are open, and the day its bar starts
  const weeks = monthWeeks(day);
  const month = useEvents(weeks[0][0], weeks.at(-1)![6]);
  const upcoming = useEvents(today());
  const isPmmc = useIsPmmc();

  function move(months: number) {
    const first = addMonths(day, months);
    setDay(first === addMonths(today(), 0) ? today() : first);
  }

  function jump(event: TeamEvent) {
    setDay(event.starts_on);
    setOpen(event.id + event.starts_on);
  }

  return (
    // Escape, or a press anywhere else, closes the open details.
    <div
      onKeyDown={({ key }) => key === "Escape" && setOpen("")}
      onPointerDown={({ target }) => !(target as Element).closest("[aria-expanded], .popup") && setOpen("")}
      className="flex flex-1 flex-wrap content-start gap-4 p-2 md:p-4"
    >
      <main className="flex max-w-[808px] min-w-0 flex-[100_1_560px] flex-col gap-4 max-md:max-w-none max-md:basis-full">
        <section aria-label="Calendar" className="panel pb-3">
          <div className="flex items-center gap-2 px-4 py-3 max-md:gap-1">
            <button onClick={() => setDay(today())} className="press h-11 rounded-full border border-(--line) px-4 font-semibold md:h-9">Today</button>
            <button onClick={() => move(-1)} aria-label="Previous month" className="press grid size-11 place-items-center rounded-full md:size-9"><Icon name="left" /></button>
            <button onClick={() => move(1)} aria-label="Next month" className="press grid size-11 place-items-center rounded-full md:size-9"><Icon name="right" /></button>
            <h1 className="text-base font-semibold whitespace-nowrap md:ml-2 md:text-xl">
              <span className="md:hidden">{format(day, { month: "short", year: "numeric" })}</span>
              <span className="max-md:hidden">{format(day, { month: "long", year: "numeric" })}</span>
            </h1>
            {isPmmc && (
              <Link href="/events/new" aria-label="Add event" className="press-main ml-auto flex h-11 items-center gap-2 rounded-full px-3 font-semibold md:h-9 md:pr-4">
                <Icon name="plus" /> <span className="max-md:hidden">Add event</span>
              </Link>
            )}
          </div>
          {(month.failed || upcoming.failed) && <p role="alert" className="mx-4 mb-3 rounded-xl bg-(--warn) px-4 py-2 text-(--warnt)">Couldn't load the events. Try again in a minute.</p>}
          <MonthGrid weeks={weeks} month={day.slice(0, 7)} events={month.events ?? []} open={open} setOpen={setOpen} />
          <PhoneMonth weeks={weeks} day={day} setDay={setDay} events={month.events} />
        </section>
        <NeedsCover events={upcoming.events} jump={jump} />
      </main>
      <ComingUp events={upcoming.events} jump={jump} />
    </div>
  );
}
