import Link from "next/link";
import { type ReactNode, type SubmitEvent, useState } from "react";
import { Face } from "@/components/face";
import { Choice, hidden, Labelled, main, pill, Saved, second, Stepper } from "@/components/form";
import { save } from "@/lib/api";
import { type Item, oneOfAKind, type Type, TYPES, useEquipment } from "@/lib/equipment";
import type { Member } from "@/lib/events";
import { useLoad } from "@/lib/use-load";

const back = "/inventory";

/** Adds an item, or with item, changes its name and type. More of a counted item, under the same name, joins its line. */
export function EquipmentForm({ item, again }: { item?: Item; again?: () => void }) {
  const [values, setValues] = useState({ type: item?.type ?? "", name: item?.name ?? "", quantity: 1, place: "" }); // place: "", "member 3" or "bag 12"
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState("");
  const { data: items, failed } = useEquipment();
  const { data: team, failed: teamFailed } = useLoad<Member[]>("/members");
  const counted = values.type && !oneOfAKind(values.type as Type);

  async function submit(submitted: SubmitEvent) {
    submitted.preventDefault();
    setSaving(true);
    setProblem("");
    const [kind, id] = values.place.split(" ");
    try {
      await (item ? save("PUT", `/equipment/${item.id}`, { name: values.name, type: values.type }) : save("POST", "/equipment", {
        name: values.name,
        type: values.type,
        quantity: counted ? values.quantity : 1,
        member_id: kind === "member" ? Number(id) : null,
        inside_id: kind === "bag" ? Number(id) : null,
      }));
      setSaved(true);
    } catch (error) {
      setProblem((error as Error).message);
    }
    setSaving(false);
  }

  if (!items || !team) return (failed || teamFailed) && <p role="alert" className="m-auto p-4 text-base">Couldn't open the form. Try again in a minute.</p>;

  const place = (value: string, text: ReactNode) => (
    <label key={value} className={pill}>
      <input type="radio" className={hidden} name="place" checked={values.place === value} onChange={() => setValues({ ...values, place: value })} />
      {text}
    </label>
  );

  return (
    <main className="w-full p-2 md:p-4">
      <div className="panel mx-auto max-w-[720px] p-4 md:p-5">
        {saved ? (
          <Saved title={`${values.name.trim()} is saved`}>
              {again && <button onClick={again} className={second}>Add another</button>}
              <Link href={back} className={main}>Done</Link>
          </Saved>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5 md:gap-4">
            <h1 className="text-xl font-semibold">{item ? `Edit ${item.name}` : "Add item"}</h1>
            <Choice label="Type" name="type" required value={values.type} options={Object.keys(TYPES).map((type) => [type, type])}
              onChange={({ target }) => setValues({ ...values, type: target.value, place: target.value === "Bag" && values.place.startsWith("bag") ? "" : values.place })} />
            <Labelled text="Name"><input required className="field" placeholder="LP-E17 battery, Digitek" value={values.name} onChange={({ target }) => setValues({ ...values, name: target.value })} /></Labelled>
            {counted && !item && (
              <Stepper value={values.quantity} set={(quantity) => setValues({ ...values, quantity })}>
                <span className="block font-semibold">How many</span>
              </Stepper>
            )}
            {!item && <fieldset>
              <legend className="mb-1 font-semibold">Where is it now?</legend>
              <div className="flex flex-wrap gap-2">
                {place("", "In storage")}
                {team.map(({ id, name }) => place(`member ${id}`, <><Face name={name} /> {name}</>))}
              </div>
            </fieldset>}
            {!item && values.type !== "Bag" && (
              <fieldset>
                <legend className="mb-1 font-semibold">Or in a bag</legend>
                <div className="flex flex-wrap gap-2">{items.filter(({ type }) => type === "Bag").map(({ id, name }) => place(`bag ${id}`, name))}</div>
              </fieldset>
            )}
            {problem && <p role="alert" className="rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
            <div className="flex flex-wrap justify-end gap-2 border-t border-(--line) pt-4">
              <Link href={back} className={second}>Cancel</Link>
              <button disabled={saving} className={main}>Save item</button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
