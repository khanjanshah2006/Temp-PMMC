import Link from "next/link";
import { needsCover, type TeamEvent } from "@/lib/events";
import { useIsPmmc } from "@/lib/person";

/** Goes to the page of an event or fest. For the PMMC account it starts choosing people if nobody is covering it. */
export function OpenLink({ event }: { event: TeamEvent }) {
  const assign = useIsPmmc() && needsCover(event);
  return (
    <Link href={`/events/${event.id}${assign ? "?assign" : ""}`} className={`flex h-11 items-center justify-center rounded-xl px-4 font-semibold md:h-9 ${assign ? "press-main" : "press border border-current/25"}`}>
      {assign ? "Assign someone" : event.is_fest ? "Open fest" : "Open event"}
    </Link>
  );
}
