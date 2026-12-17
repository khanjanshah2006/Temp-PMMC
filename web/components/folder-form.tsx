import Link from "next/link";
import { type ChangeEvent, type SubmitEvent, useState } from "react";
import { Face } from "@/components/face";
import { Choice, Labelled, main, type Option, second } from "@/components/form";
import { save } from "@/lib/api";
import { addMonths, daysBetween, format, today } from "@/lib/dates";
import { type Member, type TeamEvent, useEvents } from "@/lib/events";
import { useLoad } from "@/lib/use-load";
import { shortName } from "@/lib/work";

type Props = {
  event: string; // the id it begins with, or empty
  back: string;
  again: (event: string) => void;
};

/** Adds a folder to an event, and says who does it. */
export function FolderForm({ event, back, again }: Props) {
  const [values, setValues] = useState({ event, camera: "", label: "", who: "" });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState("");
  const own = useLoad<TeamEvent>(event ? `/events/${event}` : ""); // may be from long ago
  const recent = useEvents(addMonths(today(), -6));
  const cameras = useLoad<{ id: number; name: string }[]>("/cameras");
  const team = useLoad<Member[]>("/members");

  const distance = ({ starts_on }: TeamEvent) => Math.abs(daysBetween(today(), starts_on));
  const events = recent.events?.filter(({ id, is_fest }) => !is_fest && id !== own.data?.id).sort((a, b) => distance(a) - distance(b)).slice(0, 12) ?? [];
  if (own.data) events.unshift(own.data);
  const isVideos = values.camera === "videos";
  const camera = cameras.data?.find(({ id }) => String(id) === values.camera);

  /** Connects an input to one of the values. */
  const field = (name: keyof typeof values) => ({
    name,
    value: values[name],
    onChange: ({ target }: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [name]: target.value }),
  });

  async function submit(submitted: SubmitEvent) {
    submitted.preventDefault();
    setSaving(true);
    setProblem("");
    try {
      await save("POST", `/events/${values.event}/folders`, { camera_id: isVideos ? null : camera!.id, label: isVideos ? "" : values.label, assignee_id: +values.who || null });
      setSaved(true);
    } catch (error) {
      setProblem((error as Error).message);
    }
    setSaving(false);
  }

  if (own.failed || recent.failed || cameras.failed || team.failed) return <p role="alert" className="m-auto p-4 text-base">The form could not be opened. Try again in a minute.</p>;
  if (!recent.events || !cameras.data || !team.data || (event && !own.data)) return null;

  return (
    <main className="w-full p-2 md:p-4">
      <div className="panel mx-auto max-w-[608px] p-4 md:p-6">
        {saved ? (
          <div role="status">
            <h1 className="text-base font-semibold">{camera ? [shortName(camera.name), values.label.trim()].filter(Boolean).join(", ") : "Videos"} is saved</h1>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => again(values.event)} className={second}>Add another</button>
              <Link href={back} className={main}>Done</Link>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5">
            <h1 className="text-xl font-semibold">Add folder</h1>
            {events.length > 0 ? (
              <div>
                <Choice label="Event" required options={events.map((one): Option => [String(one.id), `${one.name}, ${format(one.starts_on, { day: "numeric", month: "short" })}`])} {...field("event")} />
                <p className="mt-2 text-xs text-(--tx2)">Not here? Open the event and add the folder there.</p>
              </div>
            ) : (
              <p className="text-(--tx2)">There are no events yet. Add an event first, then give out its work here.</p>
            )}
            <Choice label="Camera or videos" required options={[...cameras.data.map(({ id, name }): Option => [String(id), shortName(name)]), ["videos", "Videos"]]} {...field("camera")} />
            {!isVideos && (
              <div>
                <Labelled text="Label" optional><input className="field" placeholder="stage" {...field("label")} /></Labelled>
                <p className="mt-2 text-xs text-(--tx2)">Only needed when the same camera has two folders at this event</p>
              </div>
            )}
            <Choice label="Who will edit or sort it?" options={[["", "Nobody yet"], ...team.data.map(({ id, name }): Option => [String(id), <><Face name={name} /> {name}</>])]} {...field("who")} />
            {problem && <p role="alert" className="rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
            <div className="flex flex-wrap justify-end gap-2 border-t border-(--line) pt-4">
              <Link href={back} className={second}>Cancel</Link>
              <button disabled={saving || !events.length} className={main}>Save folder</button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
