import { useEffect, useState } from "react";
import { load } from "./api";
import { daysBetween, longDate, today } from "./dates";

export type Member = { id: number; name: string };

export type TeamEvent = {
  id: number;
  name: string;
  venue: string;
  is_fest: boolean;
  parent_event_id: number | null;
  starts_on: string;
  ends_on: string;
  start_time: string | null;
  end_time: string | null;
  covering: Member[];
};

/** The events from start to end. Until new ones arrive, the last ones stay. */
export function useEvents(start: string, end?: string) {
  const [events, setEvents] = useState<TeamEvent[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let wanted = true; // false once another month is asked for
    load<TeamEvent[]>(`/events?start=${start}${end ? `&end=${end}` : ""}`).then(
      (events) => wanted && (setEvents(events), setFailed(false)),
      () => wanted && setFailed(true),
    );
    return () => {
      wanted = false;
    };
  }, [start, end]);

  return { events, failed };
}

export const isPast = (event: TeamEvent) => event.ends_on < today();
export const needsCover = (event: TeamEvent) => !event.is_fest && !event.covering.length && !isPast(event);

export function colors(event: TeamEvent) {
  if (event.is_fest) return "bg-(--fest) text-(--festt)";
  if (needsCover(event)) return "bg-(--warn) text-(--warnt)";
  return isPast(event) ? "bg-(--past) text-(--pastt)" : "bg-(--ev) text-(--evt)";
}

/** "18:30:00" becomes "6:30 pm" */
function clock(time: string) {
  const [hours, minutes] = time.split(":");
  return `${+hours % 12 || 12}:${minutes} ${+hours < 12 ? "am" : "pm"}`;
}

/** "6:00 pm to 8:30 pm" */
export const hours = (event: TeamEvent) =>
  [event.start_time, event.end_time].filter((time) => time !== null).map(clock).join(" to ");

/** "Sat 19 December to Sun 20 December" */
export const dates = (event: TeamEvent) => [...new Set([event.starts_on, event.ends_on])].map(longDate).join(" to ");

/** "Tarang'26, Day 1" */
export const festDay = (fest: TeamEvent, day: string) => `${fest.name}, Day ${daysBetween(fest.starts_on, day)}`;
