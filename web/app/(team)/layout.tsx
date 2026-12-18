"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { Face } from "@/components/face";
import { Icon } from "@/components/icon";
import { ThemeButton } from "@/components/theme-button";
import { load } from "@/lib/api";
import { type Person, PersonContext } from "@/lib/person";

const menu = [
  { href: "/", name: "Calendar", icon: "calendar" },
  { href: "/work", name: "Work", icon: "photo" },
  { href: "/cards", name: "Cards and drives", icon: "card" },
  { href: "/inventory", name: "Inventory", icon: "camera" },
] as const;

/** Around every page of the team area: checks the login, then shows the menu and the page. */
export default function TeamLayout({ children }: { children: ReactNode }) {
  const [person, setPerson] = useState<Person>();
  const [failed, setFailed] = useState(false);
  const path = usePathname();
  const settings = path.startsWith("/team");
  const here = settings ? undefined : (menu.find(({ href }) => href !== "/" && path.startsWith(href)) ?? menu[0]); // event pages belong to the calendar

  useEffect(() => {
    // Who logged in last time, so the page can load its data now instead of after /me.
    const known = sessionStorage.person;
    if (known) setPerson(JSON.parse(known));
    load<Person>("/me").then(
      (me) => (setPerson(me), (sessionStorage.person = JSON.stringify(me))),
      () => setFailed(true),
    );
  }, []);

  return (
    <div className="flex min-h-svh flex-col text-sm text-(--tx) max-md:pb-20">
      <div aria-hidden className="fixed inset-0 -z-10 bg-[url(/wall-light.webp)] bg-cover bg-center dark:bg-[url(/wall-dark.webp)]" />
      {failed && <p role="alert" className="m-auto p-4 text-base">Can't reach the site right now. Try again in a minute.</p>}
      {person && !failed && (
        <PersonContext value={person}>
          <header className="panel sticky top-2 z-40 mx-2 mt-2 flex items-center gap-2 rounded-full! p-2 md:top-4 md:mx-4 md:mt-4">
            <span className="px-3 text-base font-semibold md:hidden">{here?.name ?? "Team and settings"}</span>
            <nav aria-label="Main" className="flex gap-1 max-md:hidden">
              {menu.map((page) => (
                <Link key={page.href} href={page.href} aria-current={page === here ? "page" : undefined} className="press flex h-10 items-center gap-3 rounded-full px-3 aria-[current=page]:bg-(--here) aria-[current=page]:font-semibold">
                  <Icon name={page.icon} /> {page.name}
                </Link>
              ))}
            </nav>
            <ThemeButton className="press ml-auto grid size-10 place-items-center rounded-full text-(--tx2)" />
            <Link href="/team" aria-label={`${person.name}: team and settings`} title="Team and settings" aria-current={settings ? "page" : undefined} className="press grid size-10 place-items-center rounded-full aria-[current=page]:bg-(--here)">
              <Face name={person.name} />
            </Link>
          </header>
          {children}
          <nav aria-label="Main" className="panel fixed inset-x-2 bottom-2 z-40 flex gap-1 rounded-full! p-1 md:hidden">
            {menu.map((page) => (
              <Link key={page.href} href={page.href} aria-current={page === here ? "page" : undefined} className="press flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-full text-xs aria-[current=page]:bg-(--here) aria-[current=page]:font-semibold">
                <Icon name={page.icon} /> {page.name.split(" ")[0]}
              </Link>
            ))}
          </nav>
        </PersonContext>
      )}
    </div>
  );
}
