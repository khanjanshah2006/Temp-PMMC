import Link from "next/link";
import { type SubmitEvent, useState } from "react";
import { hidden, Labelled, main, pill, Saved, second } from "@/components/form";
import { save } from "@/lib/api";
import { useCardsAndDrives } from "@/lib/cards";
import { today } from "@/lib/dates";

const back = "/cards";

/** Adds an event from before this site, with the drives that hold its data. */
export function OldEventForm({ again }: { again: () => void }) {
  const [values, setValues] = useState({ name: "", date: "", drives: [] as number[] });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState("");
  const { data: items, failed } = useCardsAndDrives();
  const drives = items?.filter(({ type }) => type === "Drive");

  async function submit(submitted: SubmitEvent) {
    submitted.preventDefault();
    if (!values.drives.length) return setProblem("Choose the drive it is on");
    setSaving(true);
    setProblem("");
    try {
      await save("POST", "/old-events", { name: values.name, date: values.date, drive_ids: values.drives });
      setSaved(true);
    } catch (error) {
      setProblem((error as Error).message);
    }
    setSaving(false);
  }

  if (!drives) return failed && <p role="alert" className="m-auto p-4 text-base">Couldn't open the form. Try again in a minute.</p>;

  return (
    <main className="w-full p-2 md:p-4">
      <div className="panel mx-auto max-w-[720px] p-4 md:p-5">
        {saved ? (
          <Saved title={`${values.name.trim()} is saved`}>
              <button onClick={again} className={second}>Add another</button>
              <Link href={back} className={main}>Done</Link>
          </Saved>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5 md:gap-4">
            <h1 className="text-xl font-semibold">Add old event</h1>
            <Labelled text="Name"><input required className="field" placeholder="Garba Night" value={values.name} onChange={({ target }) => setValues({ ...values, name: target.value })} /></Labelled>
            <Labelled text="Date"><input required type="date" max={today()} className="field" value={values.date} onChange={({ target }) => setValues({ ...values, date: target.value })} /></Labelled>
            <fieldset>
              <legend className="mb-1 font-semibold">Which drive is it on?</legend>
              <div className="flex flex-wrap gap-2">
                {drives.map(({ id, name }) => (
                  <label key={id} className={pill}>
                    <input type="checkbox" className={hidden} checked={values.drives.includes(id)} onChange={({ target }) => (setValues({ ...values, drives: target.checked ? [...values.drives, id] : values.drives.filter((other) => other !== id) }), setProblem(""))} />
                    {name}
                  </label>
                ))}
              </div>
            </fieldset>
            {problem && <p role="alert" className="rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
            <div className="flex flex-wrap justify-end gap-2 border-t border-(--line) pt-4">
              <Link href={back} className={second}>Cancel</Link>
              <button disabled={saving} className={main}>Save old event</button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
