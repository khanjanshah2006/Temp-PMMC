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
