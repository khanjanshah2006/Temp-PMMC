"use client";

import { useState } from "react";
import { ComingUp, NeedsCover } from "@/components/calendar/lists";
import { MonthGrid } from "@/components/calendar/month-grid";
import { PhoneMonth } from "@/components/calendar/phone-month";
import { Icon } from "@/components/icon";
import { addMonths, format, monthWeeks, today } from "@/lib/dates";
import { type TeamEvent, useEvents } from "@/lib/events";

export default function Calendar() {
  const [day, setDay] = useState(today); // the chosen day, which also decides the month
  const [open, setOpen] = useState(""); // the event whose details are open, and the day its bar starts
  const weeks = monthWeeks(day);
  const month = useEvents(weeks[0][0], weeks.at(-1)![6]);
  const upcoming = useEvents(today());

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
          <div className="flex items-center gap-2 px-4 py-3">
            <button onClick={() => setDay(today())} className="press h-11 rounded-full border border-(--line) px-4 font-semibold md:h-9">Today</button>
            <button onClick={() => move(-1)} aria-label="Previous month" className="press grid size-11 place-items-center rounded-full md:size-9"><Icon name="left" /></button>
            <button onClick={() => move(1)} aria-label="Next month" className="press grid size-11 place-items-center rounded-full md:size-9"><Icon name="right" /></button>
            <h1 className="text-base font-semibold md:ml-2 md:text-xl">{format(day, { month: "long", year: "numeric" })}</h1>
          </div>
          {(month.failed || upcoming.failed) && <p role="alert" className="mx-4 mb-3 rounded-xl bg-(--warn) px-4 py-2 text-(--warnt)">The events could not be loaded. Try again in a minute.</p>}
          <MonthGrid weeks={weeks} month={day.slice(0, 7)} events={month.events ?? []} open={open} setOpen={setOpen} />
          <PhoneMonth weeks={weeks} day={day} setDay={setDay} events={month.events} />
        </section>
        <NeedsCover events={upcoming.events} jump={jump} />
      </main>
      <ComingUp events={upcoming.events} jump={jump} />
    </div>
  );
}
