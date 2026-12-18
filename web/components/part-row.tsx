import type { ChangeEvent, ReactNode } from "react";
import { Face } from "@/components/face";
import { Icon } from "@/components/icon";
import type { Member } from "@/lib/events";
import { usePerson } from "@/lib/person";
import type { Change } from "@/lib/use-load";
import { type Folder, fullName, type Part, type Status, statusNames } from "@/lib/work";

const looks: Record<Status, string> = { pending: "bg-(--past) text-(--pastt)", in_progress: "bg-(--ev) text-(--evt)", uploaded: "" };

type Props = { event: string; folder: Folder; part: Part; team?: Member[]; saving: boolean; change: Change; children: ReactNode };

/** One part of a folder: its name, who does it, and how far it is. Whoever may change the last two gets a list. */
export function PartRow({ event, folder, part, team = [], saving, change, children }: Props) {
  const { kind, member_id } = usePerson();
  const isPmmc = kind === "pmmc";
  const { assignee, status } = part;
  const names = statusNames(folder);
  const about = `${event}, ${fullName(folder, part)}`;
  const people = assignee && team.every(({ id }) => id !== assignee.id) ? [assignee, ...team] : team; // someone who left can still be on it

  const who = assignee ? <><Face name={assignee.name} /> <span className="truncate">{assignee.name}</span></> : isPmmc ? "Assign someone" : "Nobody yet";
  const progress = <><StatusIcon status={status} /> {names[status]}</>;

  return (
    <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 max-md:py-2">
      {children}
      <div className="flex w-38 max-md:flex-1">
        {isPmmc ? (
          <Picker label={`Who does ${about}`} value={assignee?.id ?? ""} disabled={saving} onChange={({ target }) => change("PATCH", `/parts/${part.id}`, { assignee_id: +target.value || null })} look={assignee ? "pr-3 pl-1 max-md:-ml-1" : "bg-(--warn) px-3 max-md:-ml-3 text-xs font-semibold text-(--warnt)"} pill={who}>
            {status === "pending" && <option value="">Nobody yet</option>}
            {people.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </Picker>
        ) : (
          <span className={`flex min-w-0 items-center gap-2 ${assignee ? "" : "text-(--tx2)"}`}>{who}</span>
        )}
      </div>
      <div className="w-32">
        {assignee && (isPmmc || assignee.id === member_id) ? (
          <Picker label={`Status of ${about}`} value={status} disabled={saving} onChange={({ target }) => change("PUT", `/parts/${part.id}/status`, target.value)} look={`px-2 text-xs font-semibold ${looks[status]}`} pill={<>{progress} <Icon name="down" className="ml-auto size-3.5" /></>}>
            {Object.entries(names).map(([value, name]) => <option key={value} value={value}>{value === "uploaded" ? "Uploaded to Google Drive" : name}</option>)}
          </Picker>
        ) : (
          <span className="flex h-8 items-center gap-2 px-2 text-xs text-(--tx2)">{progress}</span>
        )}
      </div>
    </div>
  );
}

type PickerProps = { label: string; value: string | number; disabled: boolean; onChange: (change: ChangeEvent<HTMLSelectElement>) => void; look: string; pill: ReactNode; children: ReactNode };

/** A pill that opens a list. An invisible select lies over it, so keyboards and phones work as they always do. */
function Picker({ label, value, disabled, onChange, look, pill, children }: PickerProps) {
  return (
    <span className={`press relative flex h-11 min-w-0 items-center gap-2 rounded-full outline-offset-2 outline-(--ac) has-focus-visible:outline-2 md:h-8 ${look}`}>
      {pill}
      <select aria-label={label} value={value} disabled={disabled} onChange={onChange} className="absolute inset-0 size-full cursor-pointer text-base opacity-0">{children}</select>
    </span>
  );
}

function StatusIcon({ status }: { status: Status }) {
  if (status === "uploaded") return <Icon name="check" className="size-3.5" />;
  return <span aria-hidden className={`size-3 shrink-0 rounded-full border-[1.5px] border-current ${status === "in_progress" ? "bg-linear-to-r from-transparent from-50% to-current to-50%" : ""}`} />;
}
