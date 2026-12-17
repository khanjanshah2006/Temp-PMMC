import { type CardOrDrive, holds, namesOf } from "./cards";
import type { Member, TeamEvent } from "./events";

export type Status = "pending" | "in_progress" | "uploaded";
export type Part = { id: number; number: number | null; description: string; assignee: Member | null; status: Status };
export type Folder = { id: number; camera: string | null; label: string; parts: Part[] }; // without a camera: the videos

/** An event with its folders. For a member: only their own parts. */
export type EventWork = Pick<TeamEvent, "id" | "name" | "starts_on" | "ends_on" | "mailed_at"> & {
  fest: Pick<TeamEvent, "name" | "starts_on"> | null;
  folders: Folder[];
};

/** The club says "R10", not "Canon R10". */
export const shortName = (camera: string) => camera.replace("Canon ", "");

/** "R10, stage" */
export const folderName = ({ camera, label }: Folder) => [camera ? shortName(camera) : "Videos", label].filter(Boolean).join(", ");

/** "photos 1 to 400", or "part 2" without a text. Empty when the folder is not split. */
export const partName = ({ description, number }: Part) => description || (number ? `part ${number}` : "");

export const fullName = (folder: Folder, part: Part) => [folderName(folder), partName(part)].filter(Boolean).join(", ");

export const statusNames = ({ camera }: Folder): Record<Status, string> =>
  camera ? { pending: "Not started", in_progress: "Editing", uploaded: "Uploaded" } : { pending: "Not sorted", in_progress: "Sorted", uploaded: "Uploaded" };

export const partsOf = (folders: Folder[]) => folders.flatMap(({ parts }) => parts);

/** "1 of 4 uploaded" */
export function progress(folders: Folder[]) {
  const parts = partsOf(folders);
  const uploaded = parts.filter(({ status }) => status === "uploaded").length;
  const finished = parts.length > 0 && uploaded === parts.length;
  return { finished, share: uploaded / (parts.length || 1), text: finished ? "All uploaded" : `${uploaded} of ${parts.length} uploaded` };
}

/** Where an event's photos and videos are. Cards come first, because someone still has to copy them. */
export function placeOf(event: { id: number }, items: CardOrDrive[] = []) {
  const here = items.filter((item) => holds(item, event));
  const cards = here.filter(({ type }) => type === "SD card");
  return { waiting: cards.length > 0, text: cards.length ? `Still on ${namesOf(cards)}` : namesOf(here) };
}
