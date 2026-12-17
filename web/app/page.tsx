"use client";

import { useEffect, useState } from "react";

type State = "checking" | "working" | "no database" | "no server";

const text: Record<State, string> = {
  checking: "Checking the server and database...",
  working: "The page, the server and the database are connected",
  "no database": "The server works, but the database cannot be reached",
  "no server": "The page works, but the server cannot be reached",
};

async function check(): Promise<State> {
  try {
    if (!(await fetch("/api/health")).ok) return "no server";
    return (await fetch("/api/health/database")).ok ? "working" : "no database";
  } catch {
    return "no server";
  }
}

export default function Home() {
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    check().then(setState);
  }, []);

  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <h1 className="text-2xl font-semibold">PMMC</h1>
        <p role="status" className="mt-2">{text[state]}</p>
      </div>
    </main>
  );
}
