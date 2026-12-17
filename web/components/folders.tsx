import Link from "next/link";
import { useState } from "react";
import { Confirm } from "@/components/form";
import { Icon } from "@/components/icon";
import { PartRow } from "@/components/part-row";
import type { Member, TeamEvent } from "@/lib/events";
import { useIsPmmc } from "@/lib/person";
import { useChange, useLoad } from "@/lib/use-load";
import { type Folder, folderName, fullName, type Part, partName, progress } from "@/lib/work";

type Props = { event: TeamEvent; folders: Folder[]; again: () => void };

/** The folders of an event: how the work is divided, and who does each part. */
export function Folders({ event, folders, again }: Props) {
  const isPmmc = useIsPmmc();
  const { data: team } = useLoad<Member[]>(isPmmc ? "/members" : "");
  const { saving, problem, change } = useChange(again);
  const [removing, setRemoving] = useState<{ name: string; path: string }>();

  return (
    <section className="panel p-4 pb-1">
      <div className="mb-3 flex min-h-9 items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Folders</h2>
        {isPmmc && <Link href={`/work/new?event=${event.id}`} className="press-main flex h-11 items-center gap-2 rounded-full pr-4 pl-3 font-semibold md:h-9"><Icon name="plus" /> Add folder</Link>}
      </div>
      {problem && <p role="alert" className="mb-3 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
      {folders.length === 0 && <p className="border-t border-(--line) py-3 text-(--tx2)">No folders yet. {isPmmc && "Add one for each camera used, and one for the videos."}</p>}
      {folders.map((folder) => {
        const name = folderName(folder);
        const last = folder.parts.at(-1)!;
        const split = folder.parts.length > 1;
        return (
          <div key={folder.id} className="border-t border-(--line) py-2">
            <div className="flex min-h-11 items-center gap-2">
              <h3 className="min-w-0 flex-1 font-semibold">{name}</h3>
              {isPmmc && folder.camera && (
                <button onClick={() => change("POST", `/folders/${folder.id}/parts`)} disabled={saving} aria-label={`${split ? "Add a part to" : "Split"} ${name}`} className="press-small">{split ? "Add a part" : "Split"}</button>
              )}
              {isPmmc && (
                <button onClick={() => setRemoving(split ? { name: fullName(folder, last), path: `/parts/${last.id}` } : { name, path: `/folders/${folder.id}` })} disabled={saving} aria-label={`Remove ${split ? "the last part of " : ""}${name}`} className="press-small">{split ? "Remove last part" : "Remove"}</button>
              )}
            </div>
            <div className="md:ml-6">
              {folder.parts.map((part) => (
                <PartRow key={part.id} event={event.name} folder={folder} part={part} team={team} saving={saving} change={change}>
                  <div className="min-w-0 flex-1 first-letter:uppercase max-md:basis-full">
                    {isPmmc && split ? (
                      <PartText key={part.description} part={part} again={again} />
                    ) : (
                      partName(part) || (folder.camera ? "All photos" : "All videos")
                    )}
                  </div>
                </PartRow>
              ))}
            </div>
          </div>
        );
      })}
      {removing && (
        <Confirm title={`Remove ${removing.name}?`} yes="Remove" action={() => change("DELETE", removing.path)} close={() => setRemoving(undefined)}>
          Its person and status go with it. You can restore it for 30 days.
        </Confirm>
      )}
    </section>
  );
}

/** Which photos a part has. Saved when leaving the box, apart from other changes: the click that leaves it must still count. */
function PartText({ part, again }: { part: Part; again: () => void }) {
  const { problem, change } = useChange(again);

  return (
    <>
      <input
        aria-label={`Photos in part ${part.number}`}
        placeholder={`Part ${part.number}, such as photos 1 to 400`}
        defaultValue={part.description}
        onBlur={({ target }) => target.value.trim() !== part.description && change("PATCH", `/parts/${part.id}`, { description: target.value })}
        onKeyDown={({ key, currentTarget }) => key === "Enter" && currentTarget.blur()}
        className="field md:h-8 md:max-w-72"
      />
      {problem && <p role="alert" className="mt-2 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
    </>
  );
}

/** How much of an event is uploaded, and whether its email was sent. */
export function Progress({ event, folders, again }: Props) {
  const isPmmc = useIsPmmc();
  const { saving, problem, change } = useChange(again);
  const { finished, share, text } = progress(folders);
  const url = `/events/${event.id}/mailed`;

  return (
    <section className="panel p-4">
      <h2 className="mb-2 text-base font-semibold">Progress</h2>
      {folders.length === 0 ? (
        <p className="text-(--tx2)">Starts when folders are added</p>
      ) : (
        <div className="flex items-center gap-3">
          <div aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-(--hover)"><div className="h-full bg-(--ac)" style={{ width: `${share * 100}%` }} /></div>
          <span>{text}</span>
        </div>
      )}
      {folders.length > 0 && !finished && <p className="mt-2 text-(--tx2)">Ready to mail once everything is uploaded</p>}
      {problem && <p role="alert" className="mt-3 rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
      {finished && event.mailed_at && (
        <div className="mt-3 flex min-h-8 items-center justify-between font-semibold">
          Mailed {isPmmc && <button onClick={() => change("DELETE", url)} disabled={saving} aria-label="Undo mailed" className="press-small">Undo</button>}
        </div>
      )}
      {finished && !event.mailed_at && (isPmmc ? <button onClick={() => change("PUT", url)} disabled={saving} className="press-main mt-3 h-11 w-full rounded-full text-center font-semibold">Mark as mailed</button> : <p className="mt-2 text-(--tx2)">Ready to mail</p>)}
    </section>
  );
}
