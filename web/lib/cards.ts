import type { TeamEvent } from "./events";
import { useLoad } from "./use-load";

export type StoredEvent = Pick<TeamEvent, "id" | "name" | "starts_on" | "ends_on">;

/** Events on a card are not transferred yet. Events on a drive are copied to it. */
export type CardOrDrive = { id: number; name: string; type: "SD card" | "Drive"; events: StoredEvent[] };

export const useCardsAndDrives = () => useLoad<CardOrDrive[]>("/cards-and-drives");

export const holds = (item: CardOrDrive, event: { id: number }) => item.events.some(({ id }) => id === event.id);
export const namesOf = (things: { name: string }[]) => new Intl.ListFormat("en-GB").format(things.map(({ name }) => name)); // "L1, L2 and Sandisk"
