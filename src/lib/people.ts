import type { SupabaseClient } from "@supabase/supabase-js";
import type { CardPerson } from "@/components/person";
import { NICHES, PROVIDER_ROLES, SPECIALISTS } from "@/lib/constants";

/* eslint-disable @typescript-eslint/no-explicit-any */

export type PeopleFilters = {
  role: string;
  governorate?: string;
  niche?: string;
  gender?: string;
  dialect?: string;
  verifiedOnly?: boolean;
  limit?: number;
  ids?: string[];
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
  if (f.ids) q = q.in("id", f.ids);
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

// Words people type when they look for each kind of provider.
const ROLE_WORDS: Record<string, string[]> = {
  creator: ["صانع", "صناع", "محتوى", "ugc", "كريتور"],
  photographer: ["مصور", "تصوير", "فوتو"],
  scriptwriter: ["سكريبت", "كاتب", "كتاب", "هوك"],
  copywriter: ["كوبي", "كابشن", "إعلان"],
  editor: ["مونتير", "مونتاج", "ايديت", "إيديت", "موشن"],
  voiceover: ["فويس", "صوت", "تعليق", "دوبلاج"],
  designer: ["مصمم", "تصميم", "جرافيك"],
};
const SKILLS = Object.values(SPECIALISTS).flatMap((s) => s.skills);
// Either one contains the other, so "مون" finds "مونتير" and "مونتاج ريلز" finds "مونتاج".
const near = (a: string, b: string) => a.includes(b) || (b.length >= 3 && b.includes(a) && a.length >= 3);

// Providers matching a search by name, specialty, niche or skill; verified and trusted first.
export async function searchPeople(supabase: SupabaseClient, raw: string): Promise<CardPerson[]> {
  // Characters that would break the filter syntax are dropped.
  const q = raw.replace(/[%,()*\\"]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  if (!q) return [];

  const roles = Object.keys(ROLE_WORDS).filter((r) => ROLE_WORDS[r].some((w) => near(q, w)));
  const niches = NICHES.filter((n) => near(n, q) || near(q, n));
  const skills = SKILLS.filter((s) => near(s.toLowerCase(), q) || near(q, s.toLowerCase()));
  const none = Promise.resolve({ data: [] as any[] });

  const [byName, byRole, byNiche, bySkill] = await Promise.all([
    supabase.from("profiles").select("id, role").in("role", PROVIDER_ROLES).eq("is_banned", false)
      .or(`full_name.ilike.%${q}%,brand_name.ilike.%${q}%`).limit(60),
    roles.length ? supabase.from("profiles").select("id, role").in("role", roles).eq("is_banned", false).limit(60) : none,
    niches.length ? supabase.from("creator_details").select("profile_id").overlaps("niches", niches).limit(60) : none,
    skills.length ? supabase.from("profiles").select("id, role").in("role", PROVIDER_ROLES).eq("is_banned", false).overlaps("skills", skills).limit(60) : none,
  ]);

  const byRoleIds = new Map<string, string[]>();
  const add = (id: string, role: string) => {
    const list = byRoleIds.get(role) ?? [];
    if (!list.includes(id)) byRoleIds.set(role, [...list, id]);
  };
  for (const r of [...(byName.data ?? []), ...(byRole.data ?? []), ...(bySkill.data ?? [])] as any[]) add(r.id, r.role);
  for (const r of (byNiche.data ?? []) as any[]) add(r.profile_id, "creator");

  const groups = await Promise.all([...byRoleIds].map(([role, ids]) => loadPeopleCards(supabase, { role, ids })));
  return groups.flat().sort((a, b) => Number(!!b.trusted) - Number(!!a.trusted) || Number(b.verified) - Number(a.verified));
}
