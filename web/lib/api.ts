import { createClient } from "@supabase/supabase-js";

// Only used to log in. All data comes from our own server, through api().
export const { auth } = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_KEY!, {
  auth: { flowType: "pkce" },
});

/** Asks our server something, as the person who is logged in. */
export async function api(path: string, options?: RequestInit) {
  const { data } = await auth.getSession();
  const headers = { Authorization: `Bearer ${data.session?.access_token}`, "Content-Type": "application/json" };
  return fetch(`/api${path}`, { ...options, headers });
}

/** Reads something for a page. Anyone who is not logged in, or not on the team list, goes to the login page. */
export async function load<T>(path: string): Promise<T> {
  const answer = await api(path);
  if (answer.status === 401 || answer.status === 403) {
    location.replace(`/login${location.search}`); // keeps Google's error, if there is one
    return new Promise(() => {}); // the page is leaving
  }
  if (!answer.ok) throw new Error(`${path} answered ${answer.status}`);
  return answer.json();
}

/** Adds, changes or deletes something. When it cannot, the error has a message for the person. */
export async function save<T>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  const answer = await api(path, { method, body: JSON.stringify(body) }).catch(() => null);
  if (answer?.ok) return answer.status === 204 ? (undefined as T) : answer.json();
  if (answer?.status === 401) {
    location.assign("/login");
    return new Promise(() => {}); // the page is leaving
  }
  const detail = (await answer?.json().catch(() => null))?.detail;
  throw new Error(typeof detail === "string" ? detail : "This could not be saved. Try again in a minute.");
}
