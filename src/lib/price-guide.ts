import type { SupabaseClient } from "@supabase/supabase-js";

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
const fmt = (n: number) => n.toLocaleString("en-US");

// One line of real price data from the platform (EGP only), shown under the job budget.
export async function priceGuide(supabase: SupabaseClient): Promise<string | undefined> {
  const [{ data: profiles }, { data: offers }] = await Promise.all([
    supabase.from("profiles").select("role, starting_price").eq("price_currency", "EGP").not("starting_price", "is", null),
    supabase.from("offers").select("total, jobs!inner(currency)").eq("status", "accepted").eq("jobs.currency", "EGP"),
  ]);
  const creators = median((profiles ?? []).filter((p) => p.role === "creator").map((p) => Number(p.starting_price)));
  const photographers = median((profiles ?? []).filter((p) => p.role === "photographer").map((p) => Number(p.starting_price)));
  const deals = median((offers ?? []).map((o) => Number(o.total)));

  const parts = [
    creators && `صناع المحتوى بيبدأوا من حوالي ${fmt(creators)} ج.م`,
    photographers && `المصورين من حوالي ${fmt(photographers)} ج.م`,
    deals && `ومتوسط الصفقات اللي اتقفلت ${fmt(deals)} ج.م`,
  ].filter(Boolean);
  return parts.length ? `على المنصة، ${parts.join("، ")}.` : undefined;
}
