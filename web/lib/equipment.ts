import type { Member } from "./events";
import { useLive } from "./use-load";

/** Every type, and what a list of them is called, in the order the pages show them. */
export const TYPES = {
  Camera: "Cameras", Lens: "Lenses", Battery: "Batteries", Charger: "Chargers", "SD card": "SD cards", Drive: "Drives", Bag: "Bags",
  Flash: "Flashes", Light: "Lights", Mic: "Mics", Filter: "Filters", Adapter: "Adapters", Tripod: "Tripods", Gimbal: "Gimbals", Other: "Other",
} as const;
export type Type = keyof typeof TYPES;

/** With a person, inside a bag or a drive's case, or neither: In storage. */
export type Place = { id: number; quantity: number; member: Member | null; inside_id: number | null };
export type Item = { id: number; name: string; type: Type; places: Place[] };

/** These each have their own name, so there is one of each, in one place. Other types are counted. */
export const oneOfAKind = (type: Type) => ["Camera", "SD card", "Drive", "Bag"].includes(type);

/** Live, so a moved bag shows where it is now. */
export const useEquipment = () => useLive<Item[]>("/equipment");

/** Follows the bag or drive case up to whoever has it, as in "in Pibox 1 TB case, in R6 bag, with Asha". */
export function whereIs(items: Item[], place: Place) {
  const via: string[] = [];
  let at: Place | undefined = place;
  for (let holder: Item | undefined; (holder = items.find(({ id }) => id === at?.inside_id)); at = holder.places[0]) {
    via.push(holder.type === "Drive" ? `${holder.name} case` : holder.name);
  }
  const member = at?.member ?? null;
  return { member, via: via.map((name) => `in ${name}`).join(", "), text: [...via.map((name) => `in ${name}`), member ? `with ${member.name}` : "in storage"].join(", ") };
}
