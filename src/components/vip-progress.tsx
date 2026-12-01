/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isProviderRole } from "@/lib/constants";

type Step = { label: string; done: boolean };

const pick = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v);

// What a complete profile needs, by account type.
async function profileSteps(supabase: SupabaseClient, userId: string): Promise<Step[] | null> {
  const [{ data: p }, { count: works }, { count: kids }] = await Promise.all([
    supabase
      .from("profiles")
      .select("role, avatar_url, bio, governorate, social_links, verification, brand_name, industry, starting_price, skills, creator_details(niches), photographer_details(services)")
      .eq("id", userId)
      .maybeSingle(),
    supabase.from("portfolio_items").select("id", { count: "exact", head: true }).eq("owner_id", userId).is("child_id", null),
    supabase.from("children").select("id", { count: "exact", head: true }).eq("guardian_id", userId),
  ]);
  if (!p || p.role === "admin") return null;

  const steps: Step[] = [
    { label: "صورة شخصية", done: !!p.avatar_url },
    { label: "نبذة عنك", done: !!p.bio?.trim() },
    { label: "المحافظة", done: !!p.governorate },
    { label: "لينكات السوشيال", done: (p.social_links ?? []).length > 0 },
  ];
  if (isProviderRole(p.role)) {
    const tags = p.role === "creator" ? pick<any>(p.creator_details)?.niches : p.role === "photographer" ? pick<any>(p.photographer_details)?.services : p.skills;
    steps.push(
      { label: p.role === "creator" ? "مجالات المحتوى" : p.role === "photographer" ? "الخدمات" : "مهاراتك", done: (tags ?? []).length > 0 },
      { label: "سعر يبدأ من", done: !!p.starting_price },
      { label: "عمل واحد على الأقل", done: (works ?? 0) > 0 },
    );
  }
  if (p.role === "client") steps.push({ label: "اسم البراند", done: !!p.brand_name }, { label: "المجال", done: !!p.industry });
  if (p.role === "guardian") steps.push({ label: "بيانات طفل واحد على الأقل", done: (kids ?? 0) > 0 });
  steps.push({ label: "توثيق الهوية", done: p.verification === "verified" });
  return steps;
}

// Invites people to finish their profile and become early VIP members.
// Hidden once the profile is complete, unless showDone asks for a short confirmation.
export async function VipProgress({ supabase, userId, showDone = false }: { supabase: SupabaseClient; userId: string; showDone?: boolean }) {
  const steps = await profileSteps(supabase, userId);
  if (!steps) return null;
  const done = steps.filter((s) => s.done).length;
  const pct = Math.round((done / steps.length) * 100);

  if (done === steps.length) {
    if (!showDone) return null;
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-brand/40 bg-brand/10 px-5 py-4">
        <span className="text-2xl" aria-hidden>👑</span>
        <p className="leading-7">
          <b>بروفايلك كامل، وانت من أعضاء VIP الأوائل.</b> هتاخد الأولوية في الظهور والترويج والعروض الجاية.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-3xl border-2 border-brand bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-block -rotate-2 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-ink">👑 عضوية VIP للأوائل</span>
          <h2 className="mt-2 text-2xl md:text-3xl">كمّل بروفايلك وخليك عضو VIP</h2>
          <p className="mt-1 max-w-2xl text-sm leading-7 text-muted">
            اللي بيكمّلوا بروفايلهم دلوقتي هيكونوا أعضاء VIP لما الموقع ينتشر: أولوية في الظهور والترويج، وأولوية في الخدمات والمميزات الجديدة،
            وأول ناس توصلهم العروض الجاية.
          </p>
        </div>
        <Link href="/profile/edit" className="rounded-full bg-brand px-6 py-3 font-bold text-brand-ink hover:brightness-110">
          كمّل بروفايلك
        </Link>
      </div>
      <div>
        <div className="mb-2 flex justify-between text-sm">
          <span className="font-bold">بروفايلك مكتمل {pct}%</span>
          <span className="text-muted">
            {done} من {steps.length}
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <ul className="flex flex-wrap gap-2 text-sm">
        {steps.map((s) => (
          <li key={s.label} className={`rounded-full border px-3 py-1 ${s.done ? "border-brand/40 text-muted line-through" : "border-line font-medium"}`}>
            {s.done ? "✓ " : "○ "}
            {s.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
