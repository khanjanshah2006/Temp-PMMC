import { createClient } from "@supabase/supabase-js";

// Only used to log in. All data comes from our own server, through api().
export const { auth } = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_KEY!, {
  auth: { flowType: "pkce" },
});

/** Asks our server something, as the person who is logged in. */
export async function api(path: string) {
  const { data } = await auth.getSession();
  return fetch(`/api${path}`, { headers: { Authorization: `Bearer ${data.session?.access_token}` } });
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
