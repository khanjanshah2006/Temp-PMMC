import Link from "next/link";
import { type ButtonHTMLAttributes, type ReactNode, useState } from "react";
import { Face } from "@/components/face";
import { Stepper } from "@/components/form";
import { Icon } from "@/components/icon";
import { type Item, type Place, whereIs } from "@/lib/equipment";
import type { Member } from "@/lib/events";
import { useIsPmmc } from "@/lib/person";
import { useChange, useLoad } from "@/lib/use-load";

export type Moving = { item: Item; place: Place };

/** Who has something in the end, and the bags or case it is in. Pressing it moves the thing. */
export function Holder({ items, item, place, move, drag }: { items: Item[]; item: Item; place: Place; move: (moving: Moving) => void; drag?: ButtonHTMLAttributes<HTMLButtonElement> }) {
  const { member, via, text } = whereIs(items, place);
  return (
    <button {...drag} onClick={() => move({ item, place })} aria-label={`${item.name}, ${text}. Change where it is`} className="press flex min-h-11 max-w-full min-w-0 items-center gap-2 rounded-full px-2 py-1 md:min-h-9">
      {member ? <Face name={member.name} /> : <Icon name="storage" className="size-6 p-0.5 text-(--tx2)" />}
      <span className="min-w-0">
        <span className="block truncate">{member?.name ?? "In storage"}</span>
        {via && <span className="block text-xs whitespace-normal text-(--tx2) first-letter:uppercase">{via}</span>}
      </span>
    </button>
  );
}

const open = (dialog: HTMLDialogElement | null) => dialog?.showModal();
const spot = "press flex items-center justify-center gap-1 rounded-2xl border border-(--line) px-2 text-center text-xs aria-pressed:border-(--ac) aria-pressed:font-semibold";

/** Asks where something is now. One tap on a place moves it there. The PMMC account can also delete it here. */
export function MoveItem({ moving: { item, place }, items, close, again }: { moving: Moving; items: Item[]; close: () => void; again: () => void }) {
  const { data: team, failed: teamFailed } = useLoad<Member[]>("/members");
  const [quantity, setQuantity] = useState(place.quantity);
  const { saving, problem, change } = useChange(again);
  const [deleting, setDeleting] = useState(false); // asking first
  const isPmmc = useIsPmmc();
  const bag = item.type === "Bag";
  const total = item.places.reduce((sum, { quantity }) => sum + quantity, 0);
  const all = quantity === total; // taking the last ones deletes the item
  const named = (type: Item["type"]) => items.filter((other) => other.type === type);

  async function moveTo(member_id: number | null, inside_id: number | null) {
    const here = member_id === (place.member?.id ?? null) && inside_id === place.inside_id;
    if (here || (await change("POST", `/equipment/places/${place.id}/move`, { member_id, inside_id, quantity }))) close();
  }

  async function remove() {
    if (await change("DELETE", `/equipment/places/${place.id}?quantity=${quantity}`)) close();
    setDeleting(false);
  }

  const button = (key: string, on: boolean, member_id: number | null, inside_id: number | null, children: ReactNode, tall = false) => (
    <button key={key} onClick={() => moveTo(member_id, inside_id)} disabled={saving} aria-pressed={on} className={`${spot} ${tall ? "h-15 flex-col" : "h-11"}`}>{children}</button>
  );
  const holders = (title: string, type: Item["type"]) => (
    <>
      <h3 className="mt-4 mb-2 font-semibold text-(--tx2)">{title}</h3>
      <div className="grid grid-cols-3 gap-2">{named(type).map((holder) => button(`${holder.id}`, place.inside_id === holder.id, null, holder.id, <span className="max-w-full truncate">{holder.name}</span>))}</div>
    </>
  );

  return (
    <dialog ref={open} onClose={close} onClick={({ target, currentTarget }) => target === currentTarget && currentTarget.close()} aria-labelledby="move" className="m-auto w-104 max-w-full bg-transparent p-4 text-(--tx) backdrop:bg-black/30 backdrop:backdrop-blur-sm">
      <div className="panel popup p-5">
        <h2 id="move" className="text-base font-semibold">{place.quantity > 1 ? `Move ${item.name}` : `Where is ${bag ? "the " : ""}${item.name}?`}</h2>
        <p className="text-(--tx2) first-letter:uppercase">{whereIs(items, place).text}{bag && ". Everything in it moves too"}</p>
        {place.quantity > 1 && (
          <div className="mt-3">
            <Stepper value={quantity} set={setQuantity} max={place.quantity}><span className="font-semibold">How many</span></Stepper>
          </div>
        )}
        <h3 className="mt-4 mb-2 font-semibold text-(--tx2)">With a person or in storage</h3>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {button("storage", !place.member && !place.inside_id, null, null, <><Icon name="storage" className="size-6 p-0.5 text-(--tx2)" /> <span className="max-w-full truncate">In storage</span></>, true)}
          {team?.map(({ id, name }) => button(`member ${id}`, place.member?.id === id && !place.inside_id, id, null, <><Face name={name} /> <span className="max-w-full truncate">{name}</span></>, true))}
        </div>
        {teamFailed && <p role="alert" className="mt-2 text-(--warnt)">Couldn't load the team. Try again in a minute.</p>}
        {!bag && holders("In a bag", "Bag")}
        {item.type === "SD card" && holders("In a drive's case", "Drive")}
        {problem && <p role="alert" className="mt-4 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
        {isPmmc && (deleting ? (
          <div className="mt-4 rounded-2xl bg-(--warn) p-3 text-(--warnt)">
            <p className="font-semibold">{all ? `Delete ${item.name}?` : `Remove ${quantity} ${item.name}?`}</p>
            <p>{all ? `You can restore it for 30 days.${item.type === "Drive" ? " Events stored on it will no longer show it." : ""}` : `Use this for lost or broken ones. ${total - quantity} will be left.`}</p>
            <div className="mt-2 flex justify-end gap-2">
              <button onClick={() => setDeleting(false)} className="press-small">Keep it</button>
              <button onClick={remove} disabled={saving} className="press-small">{all ? "Delete" : "Remove"}</button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex justify-end gap-2 border-t border-(--line) pt-3">
            <Link href={`/inventory/${item.id}/edit`} className="press-small grid place-items-center">Edit</Link>
            <button onClick={() => setDeleting(true)} className="press-small">{all ? "Delete" : `Remove ${quantity}`}</button>
          </div>
        ))}
      </div>
    </dialog>
  );
}
