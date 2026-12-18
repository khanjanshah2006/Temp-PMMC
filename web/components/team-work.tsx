import Link from "next/link";
import { useState } from "react";
import { Place } from "@/components/card-tag";
import { Face } from "@/components/face";
import { Icon } from "@/components/icon";
import { PartRow } from "@/components/part-row";
import type { CardOrDrive } from "@/lib/cards";
import { dates, festDay, type Member } from "@/lib/events";
import { useChange, useLoad } from "@/lib/use-load";
import { type EventWork, folderName, type Part, partName, partsOf, progress } from "@/lib/work";

const nobody: Member = { id: 0, name: "Nobody assigned" };
const isFor = (person: Member) => ({ assignee }: Part) => (assignee ?? nobody).id === person.id;

/** Everyone's work, for the PMMC account. */
export function TeamWork({ events, items, again }: { events: EventWork[]; items?: CardOrDrive[]; again: () => void }) {
  const { data: team } = useLoad<Member[]>("/members");
  const { saving, problem, change } = useChange(again);
  const [showFinished, setShowFinished] = useState(false);
  const [person, setPerson] = useState<Member>(); // shows only this one's work

  const finished = events.filter(({ folders }) => progress(folders).finished);
  const unfinished = events.filter((event) => !finished.includes(event));
  const ready = finished.filter(({ mailed_at }) => !mailed_at);
  const left = partsOf(events.flatMap(({ folders }) => folders)).filter(({ status }) => status !== "uploaded");
  const toAssign = left.filter(isFor(nobody)).length;

  const shown = (showFinished ? finished : unfinished)
    .map((event) => ({ event, rows: event.folders.flatMap((folder) => folder.parts.filter((part) => !person || isFor(person)(part)).map((part) => ({ folder, part }))) }))
    .filter(({ rows }) => rows.length);

  // What the buttons do that choose a person, and those that say whether the email was sent.
  const pick = (one: Member) => ({ onClick: () => setPerson(person?.id === one.id ? undefined : one), "aria-pressed": person?.id === one.id });
  const mail = ({ id, name }: EventWork) => ({ onClick: () => change("PUT", `/events/${id}/mailed`), disabled: saving, "aria-label": `Mark ${name} as mailed` });

  return (
    <div className="flex flex-wrap items-start gap-4 p-2 md:p-4">
      <main className="flex min-w-0 flex-[100_1_640px] flex-col gap-4 max-md:basis-full">
        <div className="panel flex flex-wrap items-center gap-2 p-2 md:pl-4">
          <h1 className="mr-4 text-xl font-semibold max-md:sr-only">Work</h1>
          {[false, true].map((done) => (
            <button key={String(done)} onClick={() => setShowFinished(done)} aria-pressed={showFinished === done} className="press h-11 rounded-full px-3 aria-pressed:bg-(--here) aria-pressed:font-semibold md:h-9">
              {done ? "Finished" : "To do"} <span className="font-normal text-(--tx2)">{(done ? finished : unfinished).length}</span>
            </button>
          ))}
          {person && <button onClick={() => setPerson(undefined)} aria-label="Show everyone's work" className="press flex h-9 items-center gap-2 rounded-full border border-(--line) pr-2 pl-3 max-md:hidden">{person.name} <Icon name="close" className="size-4" /></button>}
          <Link href="/work/new" className="press-main ml-auto flex h-11 items-center gap-2 rounded-full pr-4 pl-3 font-semibold md:h-9"><Icon name="plus" /> Add folder</Link>
        </div>
        {problem && <p role="alert" className="rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}
        {shown.length === 0 && <p className="panel px-4 py-6 text-(--tx2)">{!events.length ? "No work yet. Choose Add folder to give someone photos to edit or videos to sort." : showFinished ? "No finished work here yet" : "Nothing left to do here"}</p>}
        {shown.map(({ event, rows }) => (
            <section key={event.id} className="panel px-4 pt-2 pb-1">
              <div className="flex min-h-9 flex-wrap items-center gap-x-3 pb-1">
                <h2 className="text-base font-semibold"><Link href={`/events/${event.id}`} className="hover:underline">{event.name}</Link></h2>
                <span className="text-xs text-(--tx2)">{[dates(event), event.fest && festDay(event.fest, event.starts_on)].filter(Boolean).join(", ")}</span>
                <span className="text-xs text-(--tx2) md:ml-auto">{progress(event.folders).text}</span>
                {showFinished && !event.mailed_at && <button {...mail(event)} className="press-small max-md:ml-auto">Mark as mailed</button>}
                {showFinished && event.mailed_at && (
                  <>
                    <span className="text-xs font-semibold max-md:ml-auto">Mailed</span>
                    <button onClick={() => change("DELETE", `/events/${event.id}/mailed`)} disabled={saving} aria-label={`Undo mailed for ${event.name}`} className="press-small">Undo</button>
                  </>
                )}
              </div>
              {rows.map(({ folder, part }) => (
                <div key={part.id} className="border-t border-(--line)">
                  <PartRow event={event.name} folder={folder} part={part} team={team} saving={saving} change={change}>
                    <span className="min-w-0 flex-1 max-md:basis-full"><span className="font-semibold">{folderName(folder)}</span>{partName(part) && <span className="text-(--tx2)">, {partName(part)}</span>}</span>
                    <span className="w-40 max-md:basis-full"><Place event={event} items={items} /></span>
                  </PartRow>
                </div>
              ))}
            </section>
        ))}
      </main>
      <aside className="flex flex-[30_1_304px] flex-col gap-4 max-md:hidden">
        <section className="panel p-4">
          <h2 className="text-base font-semibold">Ready to mail</h2>
          {ready.length === 0 && <p className="mt-3 text-(--tx2)">No events are waiting for an email</p>}
          {ready.map((event) => (
            <div key={event.id} className="mt-3 rounded-2xl bg-(--ev) px-4 pt-3 pb-4 text-(--evt)">
              <p className="font-semibold">{event.name}</p>
              <p className="text-xs">{dates(event)}, everything is uploaded</p>
              <button {...mail(event)} className="press mt-3 h-8 rounded-full bg-(--canvas) px-3 text-xs font-semibold text-(--tx)">Mark as mailed</button>
            </div>
          ))}
        </section>
        <section className="panel p-4">
          <h2 className="mb-3 text-base font-semibold">Who has what</h2>
          {toAssign > 0 && (
            <button {...pick(nobody)} className="-mx-3 mb-2 flex h-11 w-[calc(100%+24px)] max-w-none items-center justify-between rounded-full border border-transparent bg-(--warn) px-3 text-(--warnt) aria-pressed:border-current">
              <span className="font-semibold">{nobody.name}</span> <span className="text-xs">{toAssign} to assign</span>
            </button>
          )}
          {team?.map((member) => {
            const count = left.filter(isFor(member)).length;
            return (
              <button key={member.id} {...pick(member)} className="press -mx-3 flex h-11 w-[calc(100%+24px)] max-w-none items-center gap-3 rounded-full px-3 aria-pressed:bg-(--here)">
                <Face name={member.name} /> <span className="truncate">{member.name}</span> <span className="ml-auto text-xs text-(--tx2)">{count ? `${count} to finish` : "Nothing to finish"}</span>
              </button>
            );
          })}
        </section>
      </aside>
    </div>
  );
}
