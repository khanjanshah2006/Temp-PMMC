"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LoginGlass } from "@/components/login-glass";
import { api, auth } from "@/lib/api";

// Only shows who is logged in. The calendar takes this page over next.
export default function Home() {
  const router = useRouter();
  const [text, setText] = useState("Checking your login...");

  useEffect(() => {
    async function check() {
      const answer = await api("/me");
      if (answer.ok) setText(`Logged in as ${(await answer.json()).name}`);
      else if (answer.status === 401 || answer.status === 403) router.replace("/login");
      else setText("The site cannot be reached right now. Try again in a minute.");
    }
    check();
  }, [router]);

  async function logOut() {
    await auth.signOut({ scope: "local" });
    router.replace("/login");
  }

  return (
    <LoginGlass>
      <p role="status">{text}</p>
      <button className="pill" onClick={logOut}>Log out</button>
    </LoginGlass>
  );
}
