import type { Fest, TeamEvent } from "./events";
import { useLive } from "./use-load";

/** An old event is from before this site. It has no page, only the drives it is on. */
export type StoredEvent = Pick<TeamEvent, "id" | "name" | "starts_on" | "ends_on"> & { is_old: boolean; fest: Fest | null };

/** Events on a card are not transferred yet. Events on a drive are copied to it. */
export type CardOrDrive = { id: number; name: string; type: "SD card" | "Drive"; events: StoredEvent[] };

/** Live, because a card that looks free by mistake could be formatted. */
export const useCardsAndDrives = () => useLive<CardOrDrive[]>("/cards-and-drives");

export const holds = (item: CardOrDrive, event: { id: number }) => item.events.some(({ id }) => id === event.id);
export const namesOf = (things: { name: string }[]) => new Intl.ListFormat("en-GB").format(things.map(({ name }) => name)); // "L1, L2 and Sandisk"
