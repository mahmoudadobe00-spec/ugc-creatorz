import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { ROLES } from "@/lib/constants";
import { ProfileForm, type ProfileInitial } from "./profile-form";
import { VerifyBox } from "../verify";

export default async function EditProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: priv }, { data: creator }, { data: photographer }, { data: portfolio }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("profile_private").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("creator_details").select("*").eq("profile_id", user.id).maybeSingle(),
      supabase.from("photographer_details").select("*").eq("profile_id", user.id).maybeSingle(),
      supabase.from("portfolio_items").select("url").eq("owner_id", user.id).is("child_id", null).order("created_at"),
    ]);

  if (!profile) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto w-full max-w-2xl flex-1 px-6 pb-16">
          <p className="text-muted">البروفايل لسه بيتجهّز. جرّب تحدّث الصفحة بعد ثواني.</p>
        </main>
      </>
    );
  }

  const initial: ProfileInitial = {
    ...profile,
    phone: priv?.phone ?? null,
    payout_method: priv?.payout_method ?? null,
    payout_number: priv?.payout_number ?? null,
    payout_name: priv?.payout_name ?? null,
    portfolio: (portfolio ?? []).map((p) => p.url),
    creator,
    photographer,
  };

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 pb-16">
        <h1 className="text-3xl font-bold">بياناتك</h1>
        <p className="mb-6 mt-2 text-muted">
          نوع الحساب: {ROLES[profile.role as keyof typeof ROLES] ?? profile.role}
        </p>
        {profile.role === "guardian" && (
          <p className="mb-6 rounded-xl border border-line bg-card p-4 text-sm leading-7 text-muted">
            إضافة الأطفال وبروفايلاتهم هتكون في مرحلة جاية، بعد مراجعة الجانب القانوني.
          </p>
        )}
        <div className="mb-6">
          <VerifyBox userId={user.id} status={profile.verification} />
        </div>
        <ProfileForm initial={initial} />
      </main>
    </>
  );
}
