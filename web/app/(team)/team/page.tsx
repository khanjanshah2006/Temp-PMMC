"use client";

import Link from "next/link";
import { useState } from "react";
import { Face } from "@/components/face";
import { Confirm, second } from "@/components/form";
import { Icon } from "@/components/icon";
import { api, auth } from "@/lib/api";
import { useIsPmmc } from "@/lib/person";
import { type Deleted, hasText, type TeamMember, toHandOver, useTeam } from "@/lib/team";
import { useChange, useLive } from "@/lib/use-load";

const small = "text-xs text-(--tx2)";
const row = "flex min-h-14 items-center gap-3 border-t border-(--line) py-2";
const day = (time: string) => new Date(time).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
const daysLeft = ({ deleted_at }: Deleted) => Math.ceil((Date.parse(deleted_at) + 30 * 864e5 - Date.now()) / 864e5);
const named = ({ name, event }: Deleted) => (event ? `${name} at ${event}` : name);
const same = (one: Deleted, other?: Deleted) => one.kind === other?.kind && one.id === other.id;

async function logOut() {
  await auth.signOut({ scope: "local" });
  location.replace("/login");
}

export default function Team() {
  const team = useTeam();
  const deleted = useLive<Deleted[]>("/deleted");
  const { saving, problem, change } = useChange(() => (team.again(), deleted.again()));
  const [done, setDone] = useState("");
  const [asking, setAsking] = useState<TeamMember>(); // who is being removed
  const [renaming, setRenaming] = useState<Deleted>(); // equipment whose name was given to another item meanwhile
  const [newName, setNewName] = useState("");
  const [backup, setBackup] = useState(""); // what the backup button is doing
  const isPmmc = useIsPmmc();

  if (!team.data || !deleted.data) return (team.failed || deleted.failed) && <p role="alert" className="m-auto p-4 text-base">This page could not be loaded. Try again in a minute.</p>;

  const active = team.data.filter(({ left_at }) => !left_at);
  const past = team.data.filter(({ left_at }) => left_at);

  async function act(path: string, success: string, body?: unknown) {
    setDone("");
    const saved = await change("POST", path, body);
    if (saved) setDone(success);
    return saved;
  }

  async function restore(item: Deleted, name?: string) {
    if (await act(`/deleted/${item.kind}/${item.id}/restore`, `${name || item.name} was restored`, name ? { name } : undefined)) setRenaming(undefined);
    else if (item.kind === "equipment") {
      setRenaming(item); // its name is most likely taken
      setNewName(item.name);
    }
  }

  async function download() {
    setBackup("Making the backup…");
    const answer = await api("/backup").catch(() => null);
    if (!answer?.ok) return setBackup("The backup could not be made. Try again in a minute.");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await answer.blob());
    link.download = answer.headers.get("Content-Disposition")?.match(/filename="(.+)"/)?.[1] ?? "PMMC backup.xlsx";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    setBackup("");
  }

  const handOver = asking && toHandOver(asking);

  return (
    <main className="flex flex-wrap items-start gap-4 p-2 md:p-4">
      <div className="panel flex flex-[1_1_100%] items-center gap-2 p-2 pl-4 max-md:sr-only">{/* on phones the menu bar shows the title */}
        <h1 className="mr-auto text-xl font-semibold">Team and settings</h1>
        {isPmmc && <Link href="/team/new" className="press-main flex h-9 items-center max-md:hidden gap-2 rounded-full pr-4 pl-3 font-semibold"><Icon name="plus" /> Add member</Link>}
      </div>
      {done && <p role="status" className="flex-[1_1_100%] rounded-2xl bg-(--ev) px-4 py-3 font-semibold text-(--evt)">{done}</p>}
      {problem && <p role="alert" className="flex-[1_1_100%] rounded-2xl bg-(--warn) px-4 py-3 text-(--warnt)">{problem}</p>}

      <section className="panel min-w-0 flex-[100_1_640px] px-4 pt-4 pb-1">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold">Core team</h2>
          {isPmmc && <Link href="/team/new" aria-label="Add member" className="press-main grid size-11 place-items-center rounded-full md:hidden"><Icon name="plus" /></Link>}
        </div>
        {active.map((member) => {
          const has = hasText(member) || "Nothing";
          const work = member.work ? `${member.work} to finish` : "Nothing to do";
          const covering = `${member.covering} upcoming`;
          return (
            <div key={member.id} className="flex items-center gap-3 border-t border-(--line) py-3 md:grid md:min-h-16 md:grid-cols-[24px_minmax(0,3fr)_minmax(0,3fr)_88px_88px_auto] md:py-2">
              <Face name={member.name} />
              <span className="min-w-0 flex-1">
                <b>{member.name}</b> <span className={small}>{member.role}</span>
                <span className={`block truncate ${small} max-md:hidden`}>{member.email}</span>
                <span className={`block ${small} md:hidden`}>Has: {has}</span>
                <span className={`block ${small} md:hidden`}>{work}, {covering}</span>
              </span>
              {[["Has", has], ["Work", work], ["Covering", covering]].map(([label, text]) => (
                <span key={label} className="min-w-0 max-md:hidden"><span className={`block ${small}`}>{label}</span>{text}</span>
              ))}
              {isPmmc && (
                <span className="flex gap-2">
                  <Link href={`/team/${member.id}/edit`} aria-label={`Edit ${member.name}`} className="press-small grid place-items-center">Edit</Link>
                  <button onClick={() => (setDone(""), setAsking(member))} aria-label={`Remove ${member.name}`} className="press-small">Remove</button>
                </span>
              )}
            </div>
          );
        })}
      </section>

      <aside className="flex flex-[30_1_304px] flex-col gap-4">
        <section className="panel px-4 pt-4 pb-1">
          <h2 className="text-base font-semibold">Deleted items</h2>
          <p className={`mb-3 ${small}`}>Kept for 30 days, then erased for good</p>
          {!deleted.data.length && <p className="mb-3 text-(--tx2)">Nothing to restore</p>}
          {deleted.data.map((item) => (
            <div key={`${item.kind} ${item.id}`} className="border-t border-(--line)">
              <div className={`${row} border-t-0`}>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{named(item)}</span>
                  <span className={`block ${small}`}>{item.what}, {daysLeft(item)} {daysLeft(item) === 1 ? "day" : "days"} left to restore</span>
                </span>
                {isPmmc && !same(item, renaming) && <button onClick={() => restore(item)} disabled={saving} aria-label={`Restore ${named(item)}`} className="press-small">Restore</button>}
              </div>
              {same(item, renaming) && (
                <form onSubmit={(submitted) => (submitted.preventDefault(), restore(item, newName.trim()))} className="mb-3 flex gap-2">
                  <input required value={newName} onChange={({ target }) => setNewName(target.value)} aria-label={`New name for ${item.name}`} className="field min-w-0 flex-1" />
                  <button disabled={saving} className="press-small h-11!">Restore</button>
                </form>
              )}
            </div>
          ))}
        </section>

        {past.length > 0 && (
          <section className="panel px-4 pt-4 pb-1">
            <h2 className="mb-3 text-base font-semibold">Past members</h2>
            {past.map((member) => {
              const left = toHandOver(member); // things that came back to them, such as a restored folder
              return (
                <div key={member.id} className={row}>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{member.name}</span>
                    <span className={`block ${small}`}>Left on {day(member.left_at!)}</span>
                    {left.length > 0 && <span className="mt-1 block rounded-xl bg-(--warn) px-2 py-1 text-xs text-(--warnt)">Still has {left.map(({ text }) => text).join(", ")}. Hand over to someone on the team</span>}
                  </span>
                  {isPmmc && <button onClick={() => act(`/members/${member.id}/back`, `${member.name} is back on the team`)} disabled={saving} aria-label={`Bring back ${member.name}`} className="press-small">Bring back</button>}
                </div>
              );
            })}
          </section>
        )}

        {isPmmc && (
          <section className="panel p-4">
            <h2 className="text-base font-semibold">Backup</h2>
            <p className="mb-3 text-(--tx2)">Save all records as a spreadsheet. Photos and videos are not included.</p>
            <button onClick={download} disabled={!!backup && backup.endsWith("…")} className={`${second} w-full justify-center`}>Download backup</button>
            {backup && <p role="status" className={`mt-2 ${small}`}>{backup}</p>}
          </section>
        )}

        <button onClick={logOut} className="panel press p-3 text-center font-semibold">Sign out</button>
      </aside>

      {asking && handOver!.length > 0 && (
        <dialog ref={(dialog) => dialog?.showModal()} onClose={() => setAsking(undefined)} aria-labelledby="blocked" className="m-auto bg-transparent p-4 text-(--tx) backdrop:bg-black/30 backdrop:backdrop-blur-sm">
          <form method="dialog" className="panel popup w-104 max-w-full p-5">
            <h2 id="blocked" className="text-base font-semibold">{asking.name} can&apos;t be removed yet</h2>
            <p className="mt-1 text-(--tx2)">Hand these over to someone else first. Finished work stays under their name.</p>
            <div className="mt-3">
              {handOver!.map(({ what, text, href }) => (
                <div key={what} className={row}>
                  <span className="flex-1"><span className="block font-semibold">{what}</span><span className={`block ${small}`}>{text}</span></span>
                  <Link href={href} className="press-small grid place-items-center">Hand over</Link>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end"><button className={second}>Close</button></div>
          </form>
        </dialog>
      )}
      {asking && !handOver!.length && (
        <Confirm title={`Remove ${asking.name}?`} yes="Remove" close={() => setAsking(undefined)} action={() => act(`/members/${asking.id}/remove`, `${asking.name} was removed`)}>
          They can no longer log in. Finished work stays under their name, and you can bring them back.
        </Confirm>
      )}
    </main>
  );
}
