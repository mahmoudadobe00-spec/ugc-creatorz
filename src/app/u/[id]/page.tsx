import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui";
import { ROLES, TRANSPORT } from "@/lib/constants";

const isWebUrl = (url: string | null | undefined): url is string => !!url && /^https?:\/\//i.test(url);

function Tags({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((t) => (
        <span key={t} className="rounded-full bg-brand/10 px-3 py-1 text-sm text-ink">{t}</span>
      ))}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-muted">{label}</h3>
      <div>{children}</div>
    </div>
  );
}

export default async function PublicProfilePage({ params }: PageProps<"/u/[id]">) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!profile || profile.role === "admin") notFound();

  const [{ data: creator }, { data: photographer }, { data: portfolio }, { data: reviews }, { data: me }] =
    await Promise.all([
      supabase.from("creator_details").select("*").eq("profile_id", id).maybeSingle(),
      supabase.from("photographer_details").select("*").eq("profile_id", id).maybeSingle(),
      supabase.from("portfolio_items").select("id, url").eq("owner_id", id).is("child_id", null).order("created_at"),
      supabase.from("reviews").select("rating").eq("reviewee_id", id),
      supabase.auth.getUser(),
    ]);

  const isMe = me.user?.id === id;
  const ratingCount = reviews?.length ?? 0;
  const rating = ratingCount ? (reviews!.reduce((s, r) => s + r.rating, 0) / ratingCount).toFixed(1) : null;
  const age = creator?.birth_year ? new Date().getFullYear() - creator.birth_year : null;
  const isProvider = profile.role === "creator" || profile.role === "photographer";

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-6 pb-16">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">{profile.brand_name || profile.full_name}</h1>
              <p className="mt-1 text-muted">
                {ROLES[profile.role as keyof typeof ROLES]}
                {profile.governorate && ` · ${profile.governorate}`}
                {profile.area && `، ${profile.area}`}
                {age && ` · ${age} سنة`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              {profile.verification === "verified" && (
                <span className="rounded-full bg-accent px-3 py-1 font-medium text-accent-ink">موثّق</span>
              )}
              <span className="rounded-full border border-line px-3 py-1">
                {rating ? `${rating} من 5 (${ratingCount} تقييم)` : "لسه مفيش تقييمات"}
              </span>
            </div>
          </div>
          {profile.bio && <p className="mt-4 whitespace-pre-line leading-8">{profile.bio}</p>}
          {isMe && (
            <Link href="/profile/edit" className="mt-5 inline-block font-medium text-brand">
              عدّل بياناتك ←
            </Link>
          )}
        </Card>

        {creator && (
          <Card className="space-y-5">
            <Row label="المجالات"><Tags items={creator.niches} /></Row>
            <Row label="نوع المحتوى"><Tags items={creator.content_types} /></Row>
            <Row label="اللهجات"><Tags items={creator.dialects} /></Row>
            <Row label="الستايل"><Tags items={creator.look_tags} /></Row>
            <p className="text-sm text-muted">
              {creator.self_shoots ? "بيصوّر نفسه" : "محتاج مصور"}
              {creator.device && ` · ${creator.device}`}
            </p>
            {isWebUrl(creator.intro_video_url) && (
              <a href={creator.intro_video_url} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-brand">
                شوف الفيديو التعريفي ←
              </a>
            )}
          </Card>
        )}

        {photographer && (
          <Card className="space-y-5">
            <Row label="الخدمات"><Tags items={photographer.services} /></Row>
            {photographer.equipment && (
              <Row label="المعدات"><p className="whitespace-pre-line leading-7">{photographer.equipment}</p></Row>
            )}
            <p className="text-sm text-muted">
              {photographer.years_experience != null && `${photographer.years_experience} سنين خبرة`}
              {photographer.has_studio && " · عنده استوديو"}
            </p>
          </Card>
        )}

        {isProvider && (
          <Card className="space-y-5">
            <Row label="الأعمال">
              {portfolio?.length ? (
                <ul className="space-y-2" dir="ltr">
                  {portfolio.filter((p) => isWebUrl(p.url)).map((p) => (
                    <li key={p.id} className="truncate">
                      <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="text-brand underline">
                        {p.url}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">لسه مفيش أعمال.</p>
              )}
            </Row>
            <Row label="السفر والمواصلات">
              <p className="leading-7">
                {profile.transport ? `المواصلات: ${TRANSPORT[profile.transport as keyof typeof TRANSPORT]}` : "المواصلات: حسب الاتفاق"}
                <br />
                {profile.accepts_travel
                  ? `بيقبل السفر${profile.travel_governorates.length ? ` لـ ${profile.travel_governorates.join("، ")}` : ""}${profile.travel_fee ? ` بزيادة ${profile.travel_fee} جنيه` : ""}`
                  : "مش بيسافر برا محافظته"}
                <br />
                {`${profile.free_revisions} تعديل مجاني`}
              </p>
            </Row>
          </Card>
        )}
      </main>
    </>
  );
}
