import type { SupabaseClient } from "@supabase/supabase-js";

// Children's photos are private: turn stored paths into short-lived links
// (storage only signs them for people allowed to see the child).
export async function signChildPhotos(supabase: SupabaseClient, paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const list = paths.filter((p): p is string => !!p && !p.startsWith("http"));
  if (!list.length) return {};
  const { data } = await supabase.storage.from("child-media").createSignedUrls(list, 3600);
  const out: Record<string, string> = {};
  for (const s of data ?? []) if (s.path && s.signedUrl) out[s.path] = s.signedUrl;
  return out;
}
