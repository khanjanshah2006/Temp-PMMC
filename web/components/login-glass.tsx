"use client";

import type { PointerEvent, ReactNode } from "react";
import { Lens } from "./lens";
import "./login-glass.css";

// The light on the glass follows the pointer.
function follow({ currentTarget: screen, clientX, clientY }: PointerEvent<HTMLElement>) {
  screen.style.setProperty("--mx", String((clientX / innerWidth) * 2 - 1));
  screen.style.setProperty("--my", String((clientY / innerHeight) * 2 - 1));
}

function switchTheme() {
  const { dataset } = document.documentElement;
  dataset.theme = localStorage.theme = dataset.theme === "dark" ? "light" : "dark";
}

/** The glass card with the club's logo, in the middle of the page. */
export function LoginGlass({ children }: { children: ReactNode }) {
  return (
    <div className="login flex min-h-dvh flex-col" onPointerMove={follow}>
      <div aria-hidden className="scene">
        <div className="wall" />
      </div>
      <Lens />
      <button className="glass round m-4 self-end" onClick={switchTheme} aria-label="Switch between light and dark">
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path data-for="light" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
          <path data-for="dark" d="M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
        </svg>
      </button>
      <main className="grid flex-1 place-items-center px-4 pb-20">
        <div className="glass card flex min-h-[440px] w-full max-w-[420px] flex-col justify-between gap-6 px-8 pt-12 pb-8 text-center sm:min-h-[360px]">
          <h1 className="logo">
            <img data-for="light" src="/logo-black.webp" alt="Photography and Movie Making Club" width={272} height={104} className="mx-auto" />
            <img data-for="dark" src="/logo-white.webp" alt="Photography and Movie Making Club" width={272} height={104} className="mx-auto" />
          </h1>
          {children}
        </div>
      </main>
    </div>
  );
}
