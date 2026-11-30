/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Avatar, PersonCard, TrustedBadge, VerifiedBadge } from "@/components/person";
import { createClient, currentUser } from "@/lib/supabase/server";
import { loadPeopleCards } from "@/lib/people";
import { money, moneyRange } from "@/lib/constants";
import { JobCard, JOB_CARD_SELECT } from "@/components/job-card";
import { EmptyState } from "@/components/empty-state";
import { VipProgress } from "@/components/vip-progress";

const steps = [
  { title: "انشر طلبك", text: "المنتج والمواصفات والميزانية ومعاد التسليم." },
  { title: "استقبل عروض", text: "كل عرض بالحسبة كاملة: السعر والمواصلات والسفر." },
  { title: "اختار واتفق", text: "قارن الأعمال والتقييمات واقبل العرض المناسب." },
  { title: "استلم وقيّم", text: "الدفعات بتتسجل وتتأكد، والتقييم من الطرفين." },
];

export default async function Home() {
  const supabase = await createClient();
  const [user, creators, brands, { data: jobsData }] = await Promise.all([
    currentUser(),
    loadPeopleCards(supabase, { role: "creator", verifiedOnly: false, limit: 24 }),
    // Every brand and client, verified or not; verified ones come first.
    loadPeopleCards(supabase, { role: "client", verifiedOnly: false, limit: 8 }),
    supabase
      .from("jobs")
      .select(JOB_CARD_SELECT)
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(3),
  ]);
  // Featured: verified first, then whoever uploaded the most work, then the best rated.
  const featured = [...creators]
    .sort((a, b) => Number(!!b.trusted) - Number(!!a.trusted) || Number(b.verified) - Number(a.verified) || (b.works ?? 0) - (a.works ?? 0) || Number(b.rating ?? 0) - Number(a.rating ?? 0))
    .slice(0, 4);
  const uploadHref = user ? "/profile/edit" : "/signup?role=creator";
  const jobs = (jobsData ?? []) as any[];
  const hero = featured[0];

  return (
    <main className="flex-1">
      <SiteHeader />

      {user && (
        <div className="mx-auto max-w-6xl px-5 pt-4">
          <VipProgress supabase={supabase} userId={user.id} />
        </div>
      )}

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 md:grid-cols-2 md:pt-12">
        <div className="space-y-6">
          <span className="inline-block -rotate-3 rounded-full bg-accent px-4 py-2 text-sm font-bold text-accent-ink">0% عمولة · مجاني بالكامل</span>
          <h1 className="text-6xl leading-[1.05] md:text-7xl">
            محتوى <span className="text-brand">حقيقي</span>
            <br />
            من ناس حقيقيين
          </h1>
          <p className="max-w-lg text-lg leading-8 text-muted">
            بدل جروبات الفيسبوك والكومنتات: انشر طلبك، وخلّي أحسن صناع محتوى UGC في مصر يقدّموا عليه.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/signup?role=client" className="rounded-full bg-brand px-7 py-4 text-lg font-bold text-brand-ink hover:brightness-110">انشر طلبك</Link>
            <Link href="/signup?role=creator" className="rounded-full border border-ink/20 px-7 py-4 text-lg font-bold hover:border-brand">أنا صانع محتوى</Link>
          </div>
          <p className="max-w-lg rounded-2xl border border-line bg-card px-4 py-3 text-sm leading-6 text-muted">
            <b className="text-ink">ببلاش؟ فين الفخ؟</b> مفيش. الموقع مش بيمسك فلوسك ولا بياخد نسبة منها: الدفع بينك وبين الطرف التاني على طول،
            والموقع بيسجّل الاتفاق والدفعات عشان حق الطرفين.
          </p>
        </div>

        <div className="relative grid grid-cols-2 gap-4">
          <div className="rotate-2 rounded-3xl border-2 border-brand bg-card p-5">
            <div className="flex items-center gap-3">
              <Avatar name={hero?.name ?? "ن"} url={hero?.avatarUrl} className="h-14 w-14 text-2xl" />
              <div>
                <b className="flex items-center gap-1.5">{hero?.name ?? "صانع محتوى"}{hero?.trusted && <TrustedBadge className="h-5 w-5" />}</b>
                <span className="text-sm text-muted">{hero?.tags[0] ?? "UGC"}</span>
              </div>
            </div>
            {hero?.verified && <VerifiedBadge className="mt-4" />}
            <p className="mt-4 font-display text-3xl text-brand">
              {hero?.startingPrice ? money(hero.startingPrice, hero.currency) : "حسب الطلب"}
            </p>
            <span className="text-xs text-muted">يبدأ من</span>
          </div>
          <div className="-rotate-2 self-end rounded-3xl bg-accent p-5 text-accent-ink">
            <span className="text-sm opacity-80">طلب جديد</span>
            <b className="mt-1 block text-lg leading-7">{jobs[0]?.title ?? "فيديوهات UGC لمنتجك"}</b>
            <p className="mt-2 font-display text-2xl">
              {jobs[0] ? moneyRange(jobs[0].budget_min, jobs[0].budget_max, jobs[0].currency) : "ميزانيتك"}
            </p>
          </div>
          <div className="col-span-2 rounded-3xl bg-card p-5">
            <span className="font-display text-5xl text-brand">27</span>
            <span className="mr-3 text-muted">محافظة، من إسكندرية لأسوان</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-12">
        <div className="flex flex-col items-start gap-5 rounded-[2rem] border-2 border-dashed border-brand/60 bg-brand/5 p-6 md:flex-row md:items-center md:p-8">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand text-3xl text-brand-ink" aria-hidden>↑</span>
          <div className="flex-1 space-y-1">
            <h2 className="text-3xl md:text-4xl">ارفع شغلك</h2>
            <p className="leading-7 text-muted">
              صانع محتوى أو مصور؟ حط أعمالك في بروفايلك عشان تظهر ضمن المميزين وتوصلك عروض أكتر.
              وعندنا مساعد ذكي يملالك بياناتك من الـ CV في ثواني.
            </p>
          </div>
          <Link href={uploadHref} className="rounded-full bg-brand px-7 py-4 text-lg font-bold text-brand-ink hover:brightness-110">
            {user ? "ارفع أعمالك" : "ابدأ مجانًا"}
          </Link>
        </div>
      </section>

      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-6xl space-y-6 px-5 py-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-4xl md:text-5xl">صناع محتوى مميزين</h2>
              <p className="mt-1 text-muted">موثّقين وعندهم أعمال وتقييمات</p>
            </div>
            <Link href="/people" className="font-bold text-brand">شوف الكل ←</Link>
          </div>
          {featured.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((p) => <PersonCard key={p.id} p={p} />)}
            </div>
          ) : (
            <EmptyState
              title="المكان ده مستنيك"
              text="لسه بادئين، وأول صناع المحتوى اللي يكمّلوا بروفايلهم ويرفعوا شغلهم هيظهروا هنا قدام كل البراندات."
              href={uploadHref}
              cta="ارفع شغلك وخليك منهم"
            />
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-6 px-5 py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-4xl md:text-5xl">براندات وعملاء على المنصة</h2>
            <p className="mt-1 text-muted">اللي بيدوّروا على صناع محتوى ومصورين دلوقتي</p>
          </div>
          <Link href="/people?role=client" className="font-bold text-brand">شوف الكل ←</Link>
        </div>
        {brands.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {brands.map((p) => <PersonCard key={p.id} p={p} />)}
          </div>
        ) : (
          <EmptyState
            title="كن أول براند هنا"
            text="سجّل براندك ببلاش، وصناع المحتوى والمصورين يشوفوك ويبعتولك عروضهم."
            href={user ? "/jobs/new" : "/signup?role=client"}
            cta="سجّل براندك"
          />
        )}
      </section>

      <section className="mx-auto max-w-6xl space-y-6 px-5 py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-4xl md:text-5xl">أحدث الطلبات</h2>
            <p className="mt-1 text-muted">قدّم عرضك قبل ما الطلب يتقفل</p>
          </div>
          <Link href="/jobs" className="font-bold text-brand">كل الطلبات ←</Link>
        </div>
        {jobs.length ? (
          <div className="grid gap-5 md:grid-cols-3">
            {jobs.map((j) => <JobCard key={j.id} j={j} />)}
          </div>
        ) : (
          <EmptyState
            title="كن أول براند ينشر طلب"
            text="انشر طلبك ببلاش، وصناع المحتوى والمصورين يبعتولك عروضهم بالسعر كامل."
            href={user ? "/jobs/new" : "/signup?role=client"}
            cta="انشر طلبك"
          />
        )}
      </section>

      <section className="bg-brand text-brand-ink">
        <div className="mx-auto max-w-6xl space-y-8 px-5 py-14">
          <h2 className="text-center text-4xl md:text-5xl">الصفقة بتمشي إزاي؟</h2>
          <ol className="grid gap-4 md:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-3xl bg-brand-ink p-6 text-[#f5f5f0]">
                <span className="font-display text-5xl text-[#c6f432]">{i + 1}</span>
                <b className="mt-2 block text-lg">{s.title}</b>
                <p className="mt-1 leading-7 text-[#b9b9b0]">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[2rem] bg-accent p-8 text-accent-ink md:p-12">
          <div className="max-w-xl space-y-2">
            <h2 className="text-4xl md:text-5xl">إنت صانع محتوى أو مصور؟</h2>
            <p className="text-lg leading-8 opacity-90">اعمل بروفايلك بأعمالك وأسعارك، وخلّي البراندات توصلك. التسجيل مجاني.</p>
          </div>
          <Link href="/signup?role=creator" className="rounded-full bg-white px-7 py-4 text-lg font-bold text-black">اعمل بروفايلك</Link>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-sm text-muted">
          <span><span className="font-display text-lg text-ink">UGC <span className="text-brand">CREATORZ</span></span> · أول منصة تجمع صناع محتوى UGC في مصر</span>
          <span className="flex gap-4">
            <Link href="/terms" className="hover:text-ink">الشروط</Link>
            <Link href="/privacy" className="hover:text-ink">الخصوصية</Link>
          </span>
          <span>تطوير Mahmoud Ali · Filmmaker · Videography · Video Editor · 01015008841 · 01033846056</span>
        </div>
      </footer>
    </main>
  );
}
