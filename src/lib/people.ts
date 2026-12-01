import type { SupabaseClient } from "@supabase/supabase-js";
import type { CardPerson } from "@/components/person";

/* eslint-disable @typescript-eslint/no-explicit-any */

export type PeopleFilters = {
  role: string;
  governorate?: string;
  niche?: string;
  gender?: string;
  dialect?: string;
  verifiedOnly?: boolean;
  limit?: number;
};

// Loads profiles for cards, with their average rating and number of work samples.
export async function loadPeopleCards(supabase: SupabaseClient, f: PeopleFilters): Promise<CardPerson[]> {
  // Creators who haven't filled in their details yet still show, unless a filter needs those details.
  const creatorFilter = !!(f.niche || f.gender || f.dialect);
  const select =
    f.role === "creator"
      ? `id, full_name, avatar_url, governorate, verification, accepts_travel, starting_price, price_currency, last_seen_at, trusted, creator_details${creatorFilter ? "!inner" : ""}(birth_year, gender, niches)`
      : f.role === "photographer"
        ? "id, full_name, avatar_url, governorate, verification, accepts_travel, starting_price, price_currency, last_seen_at, trusted, photographer_details(services, has_studio)"
        : f.role === "client"
          ? "id, full_name, brand_name, avatar_url, governorate, verification, industry, last_seen_at, trusted"
          : "id, full_name, avatar_url, governorate, verification, accepts_travel, starting_price, price_currency, last_seen_at, trusted, skills";

  let q = supabase.from("profiles").select(select).eq("role", f.role).eq("is_banned", false)
    .order("verification", { ascending: false }).limit(f.limit ?? 60);
  if (f.governorate) q = q.eq("governorate", f.governorate);
  if (f.verifiedOnly) q = q.eq("verification", "verified");
  if (f.role === "creator" && f.niche) q = q.contains("creator_details.niches", [f.niche]);
  if (f.role === "creator" && f.gender) q = q.eq("creator_details.gender", f.gender);
  if (f.role === "creator" && f.dialect) q = q.contains("creator_details.dialects", [f.dialect]);

  const { data } = await q;
  const rows = (data ?? []) as any[];
  if (!rows.length) return [];

  const ids = rows.map((r) => r.id);
  const [{ data: reviews }, { data: works }] = await Promise.all([
    supabase.from("reviews").select("reviewee_id, rating").in("reviewee_id", ids),
    supabase.from("portfolio_items").select("owner_id").in("owner_id", ids).is("child_id", null),
  ]);

  const year = new Date().getFullYear();
  return rows.map((r) => {
    const rs = (reviews ?? []).filter((x: any) => x.reviewee_id === r.id);
    const cd = Array.isArray(r.creator_details) ? r.creator_details[0] : r.creator_details;
    const pd = Array.isArray(r.photographer_details) ? r.photographer_details[0] : r.photographer_details;
    const meta = [
      r.governorate ?? "المحافظة مش محددة",
      cd?.birth_year ? `${year - cd.birth_year} سنة` : null,
      r.accepts_travel ? "بيسافر" : null,
      pd?.has_studio ? "عنده استوديو" : null,
    ].filter(Boolean).join(" · ");
    return {
      id: r.id,
      name: r.brand_name || r.full_name,
      avatarUrl: r.avatar_url,
      verified: r.verification === "verified",
      trusted: r.trusted === "approved",
      meta,
      tags: cd?.niches ?? pd?.services ?? r.skills ?? (r.industry ? [r.industry] : []),
      startingPrice: f.role === "client" ? undefined : r.starting_price,
      currency: r.price_currency,
      rating: rs.length ? (rs.reduce((s: number, x: any) => s + x.rating, 0) / rs.length).toFixed(1) : null,
      works: (works ?? []).filter((w: any) => w.owner_id === r.id).length,
      lastSeen: r.last_seen_at,
    };
  });
}
