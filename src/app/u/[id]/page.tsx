/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { Avatar, Star, TrustedBadge, VerifiedBadge } from "@/components/person";
import { ROLES, TRANSPORT, isProviderRole, label, money } from "@/lib/constants";
import { platformOf, thumbnailOf } from "@/lib/media";
import { inviteToJob } from "@/app/jobs/actions";
import { signChildPhotos } from "@/lib/child-photos";
import { ShareProfile } from "@/components/share-profile";
import { Presence } from "@/components/presence";
import { SocialLinks } from "@/components/social-links";
import { startConversation } from "@/app/messages/actions";

const isWebUrl = (url: string | null | undefined): url is string => !!url && /^https?:\/\//i.test(url);

function Chips({ items, strong = false }: { items: string[]; strong?: boolean }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((t) => (
        <span key={t} className={`rounded-full px-3 py-1.5 text-sm ${strong ? "bg-brand/15 text-ink" : "border border-line"}`}>{t}</span>
      ))}
    </div>
  );
}

function Stat({ k, v, highlight = false }: { k: string; v: React.ReactNode; highlight?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ${highlight ? "bg-brand text-brand-ink" : "border border-line bg-card"}`}>
      <span className={`text-sm ${highlight ? "opacity-80" : "text-muted"}`}>{k}</span>
      <b className="mt-1 block font-display text-3xl font-normal">{v}</b>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-line py-2.5 text-sm last:border-0">
      <span className="text-muted">{k}</span>
      <b className="text-left">{v}</b>
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/u/[id]">): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: p } = await supabase.from("profiles").select("role, full_name, brand_name, bio, governorate").eq("id", id).maybeSingle();
  if (!p || p.role === "admin") return {};
  const name = p.brand_name || p.full_name;
  const title = `${name} · ${label(ROLES, p.role)}${p.governorate ? ` في ${p.governorate}` : ""}`;
  const description = p.bio?.slice(0, 160) || `شوف أعمال ${name} وأسعاره على UGC Creatorz، منصة صناع المحتوى والمصورين.`;
  return { title: `${title} | UGC Creatorz`, description, openGraph: { title, description, type: "profile" } };
}

export default async function PublicProfilePage({ params }: PageProps<"/u/[id]">) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!profile || profile.role === "admin") notFound();

  const [{ data: creator }, { data: photographer }, { data: portfolio }, { data: reviews }, { data: deals }, viewer] =
    await Promise.all([
      supabase.from("creator_details").select("*").eq("profile_id", id).maybeSingle(),
      supabase.from("photographer_details").select("*").eq("profile_id", id).maybeSingle(),
      supabase.from("portfolio_items").select("id, url, title").eq("owner_id", id).is("child_id", null).order("created_at"),
      supabase
        .from("reviews")
        .select("id, rating, comment, created_at, reviewer:profiles!reviews_reviewer_id_fkey(full_name, brand_name, avatar_url)")
        .eq("reviewee_id", id)
        .order("created_at", { ascending: false }),
      supabase.from("deals").select("id").eq("status", "completed").or(`client_id.eq.${id},provider_id.eq.${id}`),
      currentUser(),
    ]);

  const works = await Promise.all(
    (portfolio ?? []).filter((p) => isWebUrl(p.url)).map(async (p) => ({ ...p, platform: platformOf(p.url), host: new URL(p.url).hostname.replace(/^www\./, ""), thumb: await thumbnailOf(p.url) })),
  );

  const introThumb = isWebUrl(creator?.intro_video_url) ? await thumbnailOf(creator.intro_video_url).catch(() => null) : null;
  const isMe = viewer?.id === id;
  const ratingCount = reviews?.length ?? 0;
  const rating = ratingCount ? (reviews!.reduce((s, r) => s + r.rating, 0) / ratingCount).toFixed(1) : null;
  const age = creator?.birth_year ? new Date().getFullYear() - creator.birth_year : null;
  const isProvider = isProviderRole(profile.role);
  const name = profile.brand_name || profile.full_name;
  const isFemale = creator?.gender === "female";

  // A client viewing a creator can invite them to one of their open jobs.
  const { data: viewerProfile } = viewer
    ? await supabase.from("profiles").select("role").eq("id", viewer.id).maybeSingle()
    : { data: null };
  const viewerIsClient = viewerProfile?.role === "client" || viewerProfile?.role === "admin";
  // Chat offers are between a client and a creator or photographer.
  const canOffer =
    (viewerProfile?.role === "client" && isProvider) ||
    (profile.role === "client" && isProviderRole(viewerProfile?.role));
  const [{ data: openJobs }, { data: invites }] = viewerIsClient && isProvider && viewer
    ? await Promise.all([
        supabase.from("jobs").select("id, title").eq("client_id", viewer.id).eq("status", "open").order("created_at", { ascending: false }),
        supabase.from("job_invites").select("job_id").eq("invitee_id", id),
      ])
    : [{ data: [] }, { data: [] }];
  const myOpenJobs = openJobs ?? [];

  // Children show only to people the database allows (guardian, admins, verified clients).
  const { data: kids } = profile.role === "guardian"
    ? await supabase.from("children").select("id, display_name, birth_year, gender, avatar_url, verified, look_tags").eq("guardian_id", id)
    : { data: [] };
  const kidPhotos = await signChildPhotos(supabase, (kids ?? []).map((k) => k.avatar_url));
  const invitedJobIds = (invites ?? []).map((i) => i.job_id);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">
        <div className="relative h-44 overflow-hidden rounded-[2rem] bg-accent md:h-60">
          {isWebUrl(profile.cover_url) ? (
            <img src={profile.cover_url} alt="" className="h-full w-full object-cover" style={{ objectPosition: `center ${profile.cover_position ?? 50}%` }} />
          ) : (
            <>
              <div className="absolute -left-10 -top-16 h-64 w-64 rounded-full bg-brand" />
              <div className="absolute bottom-[-6rem] left-56 h-56 w-56 rounded-full bg-black/25" />
            </>
          )}
        </div>

        {/* Only the photo overlaps the cover; the name and buttons sit below it, so text never lands on the picture. */}
        <div className="relative z-10 flex flex-wrap items-start gap-x-5 gap-y-3 px-2 md:px-8">
          <Avatar name={name} url={profile.avatar_url} className="-mt-16 h-32 w-32 border-[6px] border-surface text-6xl md:-mt-20 md:h-40 md:w-40" />
          <div className="min-w-[240px] flex-1 space-y-1 pt-3">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="flex items-center gap-2 text-4xl md:text-5xl">
                {name}
                {profile.trusted === "approved" && <TrustedBadge className="h-8 w-8 md:h-10 md:w-10" />}
              </h1>
              {profile.verification === "verified" && <VerifiedBadge />}
            </div>
            <p className="text-muted">
              {label(ROLES, profile.role)}
              {age && ` · ${age} سنة`}
              {profile.governorate && ` · ${profile.governorate}`}
              {profile.area && `، ${profile.area}`}
            </p>
            <Presence lastSeen={profile.last_seen_at} />
            <div className="pt-2">
              <SocialLinks links={profile.social_links ?? []} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-3">
            <ShareProfile path={`/u/${id}`} name={name} mine={isMe} />
            {!isMe &&
              (viewer ? (
                <form action={startConversation} className="flex flex-wrap gap-2">
                  <input type="hidden" name="other_id" value={id} />
                  <button className="rounded-full border border-line px-5 py-3 font-bold hover:border-brand">💬 ابدأ محادثة</button>
                  {canOffer && (
                    <button name="offer" value="1" className="rounded-full bg-accent px-5 py-3 font-bold text-accent-ink">ابعت عرض</button>
                  )}
                </form>
              ) : (
                <Link href={`/login?next=/u/${id}`} className="rounded-full border border-line px-5 py-3 font-bold hover:border-brand">💬 ابدأ محادثة</Link>
              ))}
            {isMe ? (
              <Link href="/profile/edit" className="rounded-full bg-brand px-6 py-3 font-bold text-brand-ink">عدّل بروفايلك</Link>
            ) : isProvider && viewerIsClient ? (
              myOpenJobs.length ? (
                <form action={inviteToJob} className="flex flex-wrap gap-2">
                  <input type="hidden" name="invitee_id" value={id} />
                  <select name="job_id" aria-label="اختار الطلب" className="rounded-full border border-line bg-surface px-4 py-3">
                    {myOpenJobs.map((j) => (
                      <option key={j.id} value={j.id}>{invitedJobIds.includes(j.id) ? `✓ ${j.title}` : j.title}</option>
                    ))}
                  </select>
                  <button className="rounded-full bg-brand px-6 py-3 font-bold text-brand-ink">{isFemale ? "ادعيها للطلب" : "ادعوه للطلب"}</button>
                </form>
              ) : (
                <Link href="/jobs/new" className="rounded-full bg-brand px-6 py-3 font-bold text-brand-ink">انشر طلب وادعي {isFemale ? "ها" : "ه"}</Link>
              )
            ) : null}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat k="التقييم" v={<span className="inline-flex items-center gap-2">{rating ?? "جديد"}{rating && <Star className="h-5 w-5" />}</span>} />
          <Stat k="صفقات مكتملة" v={deals?.length ?? 0} />
          {isProvider ? <Stat k="تعديلات مجانية" v={profile.free_revisions} /> : <Stat k="المجال" v={profile.industry ?? "—"} />}
          {isProvider ? (
            <Stat k="يبدأ من" v={profile.starting_price ? money(profile.starting_price, profile.price_currency) : "حسب الطلب"} highlight />
          ) : (
            <Stat k="التقييمات" v={ratingCount} highlight />
          )}
        </div>

        {isWebUrl(creator?.intro_video_url) && (
          <a
            href={creator.intro_video_url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="group mt-6 flex items-center gap-4 overflow-hidden rounded-3xl border-2 border-accent bg-accent/10 p-3 pl-6 transition hover:bg-accent/20"
          >
            <span className="relative flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-ink/80">
              {introThumb && <img src={introThumb} alt="" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover opacity-80" />}
              <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-ink transition group-hover:scale-110">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l12 7-12 7z" /></svg>
              </span>
            </span>
            <span>
              <b className="block text-xl">شوف الفيديو التعريفي</b>
              <span className="text-sm text-muted">{isFemale ? "اتعرّف عليها" : "اتعرّف عليه"} بصوته وأسلوبه قبل ما تكلمه</span>
            </span>
          </a>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            {isProvider && (
              <section className="space-y-4">
                <h2 className="text-3xl">الأعمال <span className="text-muted">({works.length})</span></h2>
                {works.length ? (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    {works.map((w, i) => (
                      <a
                        key={w.id}
                        href={w.url}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className={`group relative block aspect-[9/14] overflow-hidden rounded-2xl ${i % 2 ? "bg-accent" : "bg-card"}`}
                      >
                        {w.thumb ? (
                          <img src={w.thumb} alt="" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover transition group-hover:scale-105" />
                        ) : (
                          <span className={`absolute inset-x-4 bottom-16 text-center text-sm font-bold opacity-70 ${i % 2 ? "text-accent-ink" : ""}`} dir="ltr">
                            {w.host}
                          </span>
                        )}
                        <span className="absolute right-3 top-3 rounded-full bg-black/75 px-2.5 py-1 text-xs text-white">{w.platform}</span>
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-black transition group-hover:scale-110">
                            {w.platform === "لينك" ? (
                              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
                              </svg>
                            ) : (
                              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l12 7-12 7z" /></svg>
                            )}
                          </span>
                        </span>
                        {w.title && <span className="absolute inset-x-0 bottom-0 bg-black/70 p-3 text-sm font-bold text-white">{w.title}</span>}
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">لسه مفيش أعمال.</p>
                )}
              </section>
            )}

            {profile.role === "guardian" && (
              <section className="space-y-4">
                <h2 className="text-3xl">الأطفال</h2>
                {kids?.length ? (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    {kids.map((k) => (
                      <div key={k.id} className="space-y-2 rounded-3xl border border-line bg-card p-4 text-center">
                        <Avatar name={k.display_name} url={k.avatar_url ? kidPhotos[k.avatar_url] : null} className="mx-auto h-24 w-24 text-4xl" />
                        <b className="block">{k.display_name}</b>
                        <span className="text-sm text-muted">{new Date().getFullYear() - k.birth_year} سنين · {k.gender === "female" ? "بنت" : "ولد"}</span>
                        {k.verified && <VerifiedBadge className="mx-auto" />}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">بروفايلات الأطفال بتظهر للبراندات الموثّقة بس.</p>
                )}
              </section>
            )}

            <section className="space-y-4">
              <h2 className="text-3xl">التقييمات <span className="text-muted">({ratingCount})</span></h2>
              {!ratingCount && <p className="text-muted">لسه مفيش تقييمات.</p>}
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {(reviews as any[] | null)?.map((r) => (
                <article key={r.id} className="space-y-3 rounded-3xl border border-line bg-card p-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={r.reviewer?.brand_name || r.reviewer?.full_name || "؟"} url={r.reviewer?.avatar_url} className="h-11 w-11 text-lg" />
                    <b>{r.reviewer?.brand_name || r.reviewer?.full_name}</b>
                    <span className="mr-auto flex" aria-label={`${r.rating} من 5`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={i < r.rating ? "" : "opacity-20"} />
                      ))}
                    </span>
                  </div>
                  {r.comment && <p className="leading-7">{r.comment}</p>}
                </article>
              ))}
            </section>
          </div>

          <aside className="space-y-4">
            {profile.bio && (
              <div className="rounded-3xl border border-line bg-card p-5">
                <h2 className="mb-2 text-2xl">نبذة</h2>
                <p className="whitespace-pre-line leading-8">{profile.bio}</p>
              </div>
            )}

            {creator && (
              <div className="space-y-4 rounded-3xl border border-line bg-card p-5">
                <div className="space-y-2"><span className="text-sm text-muted">المجالات</span><Chips items={creator.niches} strong /></div>
                <div className="space-y-2"><span className="text-sm text-muted">نوع المحتوى</span><Chips items={creator.content_types} strong /></div>
                <div className="space-y-2"><span className="text-sm text-muted">اللهجات والستايل</span><Chips items={[...creator.dialects, ...creator.look_tags]} /></div>
              </div>
            )}

            {(profile.skills ?? []).length > 0 && (
              <div className="space-y-2 rounded-3xl border border-line bg-card p-5">
                <span className="text-sm text-muted">المهارات</span>
                <Chips items={profile.skills} strong />
              </div>
            )}

            {photographer && (
              <div className="space-y-4 rounded-3xl border border-line bg-card p-5">
                <div className="space-y-2"><span className="text-sm text-muted">الخدمات</span><Chips items={photographer.services} strong /></div>
                {photographer.equipment && (
                  <div className="space-y-2"><span className="text-sm text-muted">المعدات</span><p className="whitespace-pre-line leading-7">{photographer.equipment}</p></div>
                )}
              </div>
            )}

            {isProvider && (
              <div className="rounded-3xl border border-line bg-card p-5">
                <h2 className="mb-2 text-2xl">السفر والتصوير</h2>
                <Row k="بيسافر" v={profile.accepts_travel ? (profile.travel_governorates.length ? profile.travel_governorates.join("، ") : "أيوه") : "لأ"} />
                {profile.accepts_travel && profile.travel_fee ? <Row k="زيادة السفر" v={money(profile.travel_fee, profile.price_currency)} /> : null}
                <Row k="المواصلات" v={profile.transport ? TRANSPORT[profile.transport as keyof typeof TRANSPORT] : "حسب الاتفاق"} />
                {creator?.device && <Row k="الجهاز" v={creator.device} />}
                {creator && <Row k="بيصوّر نفسه" v={creator.self_shoots ? "أيوه" : "محتاج مصور"} />}
                {photographer && <Row k="استوديو" v={photographer.has_studio ? "عنده" : "مفيش"} />}
                {photographer?.years_experience != null && <Row k="الخبرة" v={`${photographer.years_experience} سنين`} />}
              </div>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
