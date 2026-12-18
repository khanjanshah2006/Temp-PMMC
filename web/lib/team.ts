import { useLive } from "./use-load";

export const ROLES = ["Convenor", "Dy. Convenor", "Core member"] as const;

/** Every member logs in with their university account: student ID, then this. */
export const DOMAIN = "@dau.ac.in";
export const studentId = (email: string) => email.replace(DOMAIN, "");

export type TeamMember = {
  id: number;
  name: string;
  role: (typeof ROLES)[number]; // shown only, gives no extra rights
  email: string;
  left_at: string | null; // empty means on the team
  has: string[]; // equipment with them directly
  work: number; // parts not uploaded yet
  covering: number; // events from today on
};

export type Deleted = { kind: "event" | "folder" | "part" | "equipment"; id: number; name: string; what: string; event: string | null; deleted_at: string };

export const useTeam = () => useLive<TeamMember[]>("/members/team");

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The equipment someone has, in words: "R6 bag and Seagate 5 TB", or "3 items". Empty when nothing. */
export const hasText = ({ has }: TeamMember) => (has.length > 2 ? count(has.length, "item") : has.join(" and "));

/** What someone has to hand over before they can leave. Empty when nothing. */
export const toHandOver = (member: TeamMember) => [
  ...(member.has.length ? [{ what: "Inventory", text: hasText(member), href: "/inventory" }] : []),
  ...(member.work ? [{ what: "Unfinished work", text: `${count(member.work, "part")} to finish`, href: "/work" }] : []),
  ...(member.covering ? [{ what: "Upcoming events", text: `${count(member.covering, "event")} to cover`, href: "/" }] : []),
];
