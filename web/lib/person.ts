import { createContext, useContext } from "react";

export type Person = { kind: "pmmc" | "member"; name: string };

/** Whoever is logged in. The layout fills it in. */
export const PersonContext = createContext<Person | undefined>(undefined);

/** Only decides which buttons to show. The server checks again. */
export const useIsPmmc = () => useContext(PersonContext)?.kind === "pmmc";
