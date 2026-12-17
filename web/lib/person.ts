import { createContext, useContext } from "react";

export type Person = { kind: "pmmc" | "member"; name: string; member_id: number | null };

/** Whoever is logged in. The layout fills it in. */
export const PersonContext = createContext<Person | undefined>(undefined);

// Only decide which buttons to show. The server checks again.
export const usePerson = () => useContext(PersonContext)!;
export const useIsPmmc = () => usePerson().kind === "pmmc";
