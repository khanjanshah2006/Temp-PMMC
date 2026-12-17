import { useEffect } from "react";
import type { TeamEvent } from "./events";
import { useLoad } from "./use-load";

export type StoredEvent = Pick<TeamEvent, "id" | "name" | "starts_on" | "ends_on">;

/** Events on a card are not transferred yet. Events on a drive are copied to it. */
export type CardOrDrive = { id: number; name: string; type: "SD card" | "Drive"; events: StoredEvent[] };

/** The list loads again when someone comes back to the page: a card that looks free by mistake could be formatted. */
export function useCardsAndDrives() {
  const list = useLoad<CardOrDrive[]>("/cards-and-drives");
  const { again } = list;

  useEffect(() => {
    const refresh = () => document.visibilityState === "visible" && again();
    addEventListener("focus", refresh); // from another window
    addEventListener("visibilitychange", refresh); // from another tab, or a locked phone
    return () => {
      removeEventListener("focus", refresh);
      removeEventListener("visibilitychange", refresh);
    };
  }, [again]);

  return list;
}

export const holds = (item: CardOrDrive, event: { id: number }) => item.events.some(({ id }) => id === event.id);
export const namesOf = (things: { name: string }[]) => new Intl.ListFormat("en-GB").format(things.map(({ name }) => name)); // "L1, L2 and Sandisk"
