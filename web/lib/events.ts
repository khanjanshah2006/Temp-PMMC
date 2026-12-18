import { daysBetween, longDate, today } from "./dates";
import { useLoad } from "./use-load";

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
  mailed_at: string | null;
};

/** The fest an event is part of: enough to name its day. */
export type Fest = Pick<TeamEvent, "name" | "starts_on">;

/** Another event that someone is covering at the same time. */
export type Clash = { event_id: number | null; member_id: number; event: string; starts_on: string; start_time: string | null };

/** The events from start to end. */
export function useEvents(start: string, end?: string) {
  const { data: events, ...rest } = useLoad<TeamEvent[]>(`/events?start=${start}${end ? `&end=${end}` : ""}`);
  return { events, ...rest };
}

export const isPast = (event: TeamEvent) => event.ends_on < today();
export const needsCover = (event: TeamEvent) => !event.is_fest && !event.covering.length && !isPast(event);

export function colors(event: TeamEvent) {
  if (event.is_fest) return "bg-(--fest) text-(--festt)";
  if (needsCover(event)) return "bg-(--warn) text-(--warnt)";
  return isPast(event) ? "bg-(--past) text-(--pastt)" : "bg-(--ev) text-(--evt)";
}

/** "18:30:00" becomes "6:30 pm" */
export function clock(time: string) {
  const [hours, minutes] = time.split(":");
  return `${+hours % 12 || 12}:${minutes} ${+hours < 12 ? "am" : "pm"}`;
}

/** "6:00 pm to 8:30 pm" */
export const hours = (event: TeamEvent) =>
  [event.start_time, event.end_time].filter((time) => time !== null).map(clock).join(" to ");

/** "Sat 19 December to Sun 20 December" */
export const dates = (event: Pick<TeamEvent, "starts_on" | "ends_on">) => [...new Set([event.starts_on, event.ends_on])].map(longDate).join(" to ");

/** "Tarang'26, Day 1" */
export const festDay = (fest: Fest, day: string) => `${fest.name}, Day ${daysBetween(fest.starts_on, day)}`;
