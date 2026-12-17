"use client";

import type { PointerEvent, ReactNode } from "react";
import { Lens } from "./lens";
import { ThemeButton } from "./theme-button";
import "./login-glass.css";

// The light on the glass follows the pointer.
function follow({ currentTarget: screen, clientX, clientY }: PointerEvent<HTMLElement>) {
  screen.style.setProperty("--mx", String((clientX / innerWidth) * 2 - 1));
  screen.style.setProperty("--my", String((clientY / innerHeight) * 2 - 1));
}

/** The glass card with the club's logo, in the middle of the page. */
export function LoginGlass({ children }: { children: ReactNode }) {
  return (
    <div className="login flex min-h-dvh flex-col" onPointerMove={follow}>
      <div aria-hidden className="scene">
        <div className="wall" />
      </div>
      <Lens />
      <ThemeButton className="glass round m-4 self-end" />
      <main className="grid flex-1 place-items-center px-4 pb-20">
        <div className="glass card flex min-h-[440px] w-full max-w-[420px] flex-col justify-between gap-6 px-8 pt-12 pb-8 text-center sm:min-h-[360px]">
          <h1 className="logo">
            <img src="/logo-black.webp" alt="Photography and Movie Making Club" width={272} height={104} className="mx-auto dark:hidden" />
            <img src="/logo-white.webp" alt="Photography and Movie Making Club" width={272} height={104} className="mx-auto hidden dark:block" />
          </h1>
          {children}
        </div>
      </main>
    </div>
  );
}
