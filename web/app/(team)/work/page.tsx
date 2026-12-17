"use client";

import { MyWork } from "@/components/my-work";
import { TeamWork } from "@/components/team-work";
import { useCardsAndDrives } from "@/lib/cards";
import { useIsPmmc } from "@/lib/person";
import { useLive } from "@/lib/use-load";
import type { EventWork } from "@/lib/work";

export default function Work() {
  const Page = useIsPmmc() ? TeamWork : MyWork;
  const { data: events, failed, again } = useLive<EventWork[]>("/work"); // a member gets only their own
  const { data: items, failed: noItems } = useCardsAndDrives();

  if (!events) return failed && <p role="alert" className="m-auto p-4 text-base">The work could not be loaded. Try again in a minute.</p>;
  return (
    <>
      {(failed || noItems) && <p role="alert" className="mx-2 mt-2 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt) md:mx-4 md:mt-4">This list may be old. Try again in a minute.</p>}
      <Page events={events} items={items} again={again} />
    </>
  );
}
