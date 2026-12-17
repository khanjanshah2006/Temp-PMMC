import Link from "next/link";
import type { TeamEvent } from "@/lib/events";
import { useIsPmmc } from "@/lib/person";

/** Opens the form of an event or fest. Only the PMMC account sees it. */
export function EditLink({ event }: { event: TeamEvent }) {
  return useIsPmmc() && (
    <Link href={`/events/${event.id}/edit`} aria-label={`Edit ${event.name}`} className="press flex h-11 w-fit items-center rounded-full border border-current/25 px-4 font-semibold md:h-9">
      Edit
    </Link>
  );
}
