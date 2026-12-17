"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { Face } from "@/components/face";
import { Icon } from "@/components/icon";
import { ThemeButton } from "@/components/theme-button";
import { auth, load } from "@/lib/api";
import { type Person, PersonContext } from "@/lib/person";

async function logOut() {
  await auth.signOut({ scope: "local" });
  location.replace("/login");
}

/** Around every page of the team area: checks the login, then shows the menu and the page. */
export default function TeamLayout({ children }: { children: ReactNode }) {
  const [person, setPerson] = useState<Person>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    load<Person>("/me").then(setPerson, () => setFailed(true));
  }, []);

  return (
    <div className="flex min-h-dvh flex-col text-sm text-(--tx)">
      <div aria-hidden className="fixed inset-0 -z-10 bg-[url(/wall-light.webp)] bg-cover bg-center dark:bg-[url(/wall-dark.webp)]" />
      {failed && <p role="alert" className="m-auto p-4 text-base">The site cannot be reached right now. Try again in a minute.</p>}
      {person && (
        <PersonContext value={person}>
          <header className="panel sticky top-2 z-40 mx-2 mt-2 flex items-center gap-2 rounded-full! p-2 md:top-4 md:mx-4 md:mt-4">
            <nav aria-label="Main">
              <Link href="/" aria-current="page" className="press flex h-10 items-center gap-3 rounded-full bg-(--here) px-3 font-semibold">
                <Icon name="calendar" /> Calendar
              </Link>
            </nav>
            <ThemeButton className="press ml-auto grid size-10 place-items-center rounded-full text-(--tx2)" />
            <span className="flex items-center gap-2 max-md:sr-only">
              <Face name={person.name} /> {person.name}
            </span>
            <button onClick={logOut} className="press h-10 rounded-full px-4 font-semibold">Log out</button>
          </header>
          {children}
        </PersonContext>
      )}
    </div>
  );
}
