/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui";
import {
  COLLAB_TYPE, COMPENSATION, JOB_NEED, OFFER_STATUS, PAID, PRODUCT_DELIVERY, ROLES, SHOOT_LOCATION, TRANSPORT, USAGE, label, money, moneyRange,
} from "@/lib/constants";
import { JobBadges } from "@/components/job-card";
import { decideOffer, deleteJob, setJobStatus, withdrawOffer } from "@/app/jobs/actions";
import { OfferForm } from "./offer-form";

function Info({ k, v }: { k: string; v: React.ReactNode }) {
  if (v == null || v === "") return null;
  return (
    <div className="flex justify-between gap-4 border-b border-line py-2 text-sm last:border-0">
      <span className="text-muted">{k}</span>
      <span className="text-left font-medium">{v}</span>
    </div>
  );
}

const statusColor: Record<string, string> = {
  pending: "bg-accent text-accent-ink",
  accepted: "bg-brand text-brand-ink",
  countered: "bg-accent text-accent-ink",
  rejected: "border border-line text-muted",
  withdrawn: "border border-line text-muted",
};

export default async function JobPage({ params }: PageProps<"/jobs/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: job } = await supabase
    .from("jobs")
    .select("*, profiles!jobs_client_id_fkey(id, full_name, brand_name, verification, governorate)")
    .eq("id", id)
    .maybeSingle();
  if (!job) notFound();

  const { data: me } = user
    ? await supabase.from("profiles").select("id, role, transport, travel_fee, free_revisions").eq("id", user.id).single()
    : { data: null };
  const isOwner = user?.id === job.client_id;
  const canApply = me && ["creator", "photographer", "guardian"].includes(me.role) && !isOwner;

  // Owner sees every offer; an applicant sees only their own (enforced by RLS too).
  const { data: offersData } = user
    ? await supabase
        .from("offers")
        .select("*, profiles!offers_applicant_id_fkey(id, full_name, verification, governorate, role), children(display_name, birth_year)")
        .eq("job_id", id)
        .order("created_at")
    : { data: [] };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const offers = (offersData ?? []) as any[];
  const myOffer = offers.find((o) => o.applicant_id === user?.id);

  // Deals visible to this viewer for this job (RLS: only their own).
  const { data: jobDeals } = user ? await supabase.from("deals").select("id, offer_id").eq("job_id", id) : { data: [] };
  const dealFor = (offerId: string) => (jobDeals ?? []).find((d) => d.offer_id === offerId)?.id;

  const { data: myChildren } =
    me?.role === "guardian" ? await supabase.from("children").select("id, display_name").eq("guardian_id", user!.id) : { data: null };

  const client = job.profiles;
  const paidAds = job.usage === "paid_ads";
  const images: string[] = (job.images ?? []).filter((u: string) => u.startsWith("https://"));
  const refs: string[] = (job.reference_links ?? []).filter((u: string) => /^https?:\/\//i.test(u));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-6 px-6 pb-16 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {images.length > 0 && (
            <div className={`grid gap-3 ${images.length > 1 ? "grid-cols-4" : ""}`}>
              {images.map((src: string, i: number) => (
                <a
                  key={src}
                  href={src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`block overflow-hidden rounded-3xl border border-line bg-card ${i === 0 ? "col-span-4 aspect-[16/9]" : "aspect-square"}`}
                >
                  <img src={src} alt={i === 0 ? job.title : ""} className="h-full w-full object-cover transition hover:scale-105" />
                </a>
              ))}
            </div>
          )}
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-4xl">{job.title}</h1>
              <span className={`rounded-full px-3 py-1 text-sm ${job.status === "open" ? "bg-brand text-brand-ink" : "border border-line text-muted"}`}>
                {job.status === "open" ? "مفتوح" : "مقفول"}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2"><JobBadges j={job} /></div>
            <p className="mt-2 font-display text-3xl text-brand">
              {PAID.includes(job.compensation) ? moneyRange(job.budget_min, job.budget_max, job.currency) : `${label(COMPENSATION, job.compensation)} · قيمة ~${moneyRange(job.budget_min, job.budget_max, job.currency)}`}
            </p>
            {!PAID.includes(job.compensation) && (
              <p className="mt-2 text-sm text-muted">الطلب ده من غير فلوس، وحقوق الاستخدام نشر عادي بس (من غير إعلانات ممولة).</p>
            )}
            {job.description && <p className="mt-4 whitespace-pre-line text-lg leading-8">{job.description}</p>}
            {refs.length > 0 && (
              <div className="mt-4 space-y-2">
                <span className="text-sm text-muted">ريفرنس من العميل</span>
                <ul className="space-y-1" dir="ltr">
                  {refs.map((r: string) => (
                    <li key={r} className="truncate">
                      <a href={r} target="_blank" rel="noopener noreferrer nofollow" className="text-brand underline">{r}</a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-4">
              <Info k="محتاج" v={label(JOB_NEED, job.need)} />
              <Info k="المقابل" v={label(COMPENSATION, job.compensation)} />
              <Info k="نوع التعاون" v={label(COLLAB_TYPE, job.collab_type)} />
              <Info k="المنتج" v={job.product} />
              <Info k="استلام المنتج" v={job.product_delivery && `${label(PRODUCT_DELIVERY, job.product_delivery)}${job.product_returned ? "، وهيرجع بعد التصوير" : ""}`} />
              <Info k="المطلوب تسليمه" v={job.deliverables} />
              <Info k="السكريبت" v={job.script_by_client ? "من العميل" : "صانع المحتوى يكتبه"} />
              <Info k="السن" v={job.age_min || job.age_max ? `${job.age_min ?? "؟"} – ${job.age_max ?? "؟"}` : null} />
              <Info k="النوع" v={job.gender === "female" ? "أنثى" : job.gender === "male" ? "ذكر" : null} />
              <Info k="اللهجة" v={job.dialect} />
              <Info k="المجال" v={job.niche} />
              <Info k="طفل" v={job.wants_children ? "أيوه، ولي الأمر يقدّم" : null} />
              <Info k="مكان التصوير" v={`${label(SHOOT_LOCATION, job.location)} · ${job.governorate}${job.area ? `، ${job.area}` : ""}`} />
              <Info k="المواصلات" v={job.transport_by ? label(TRANSPORT, job.transport_by) : "حسب الاتفاق"} />
              <Info k="آخر معاد للتسليم" v={job.deadline} />
              <Info k="حقوق الاستخدام" v={`${label(USAGE, job.usage)}${job.usage_months ? ` لمدة ${job.usage_months} شهور` : ""}`} />
              <Info k="الملفات الخام" v={job.raw_files ? "مطلوبة" : "مش مطلوبة"} />
            </div>
            {job.notes && <p className="mt-4 whitespace-pre-line rounded-xl bg-surface p-4 text-sm leading-7">{job.notes}</p>}
          </Card>

          {isOwner && (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold">العروض ({offers.length})</h2>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/jobs/${job.id}/edit`} className="rounded-full border border-line px-4 py-1.5 text-sm hover:border-brand">عدّل</Link>
                  <form action={setJobStatus}>
                    <input type="hidden" name="job_id" value={job.id} />
                    <input type="hidden" name="status" value={job.status === "open" ? "closed" : "open"} />
                    <button className="rounded-full border border-line px-4 py-1.5 text-sm hover:border-brand">
                      {job.status === "open" ? "اقفل الطلب" : "افتح الطلب تاني"}
                    </button>
                  </form>
                  {!(jobDeals ?? []).length && (
                    <form action={deleteJob}>
                      <input type="hidden" name="job_id" value={job.id} />
                      <button className="rounded-full px-4 py-1.5 text-sm text-red-300 hover:bg-red-500/10">امسح</button>
                    </form>
                  )}
                </div>
              </div>
              {offers.length === 0 && <p className="text-muted">لسه مفيش عروض.</p>}
              {offers.map((o) => (
                <div key={o.id} className="rounded-xl border border-line p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link href={`/u/${o.applicant_id}`} className="font-bold text-brand">{o.profiles?.full_name}</Link>
                      <p className="text-xs text-muted">
                        {label(ROLES, o.profiles?.role)}
                        {o.profiles?.governorate && ` · ${o.profiles.governorate}`}
                        {o.profiles?.verification === "verified" && " · موثّق"}
                        {o.children && ` · بيقدّم بـ ${o.children.display_name} (${new Date().getFullYear() - o.children.birth_year} سنين)`}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs ${statusColor[o.status]}`}>{label(OFFER_STATUS, o.status)}</span>
                  </div>
                  <p className="mt-3 text-sm leading-7">
                    أساسي {o.base_price} + مواصلات {o.transport_fee} + سفر {o.travel_fee}
                    {paidAds && ` + إعلانات ${o.usage_fee}`} = <b>{money(o.total, job.currency)}</b>
                    {o.deposit_percent > 0 && ` · عربون ${o.deposit_percent}%`}
                    {` · تسليم ${o.delivery_date} · ${o.free_revisions} تعديل مجاني`}
                  </p>
                  {o.message && <p className="mt-2 rounded-lg bg-surface p-3 text-sm leading-6">{o.message}</p>}
                  {o.status === "pending" && (
                    <form action={decideOffer} className="mt-3 flex flex-wrap gap-2">
                      <input type="hidden" name="offer_id" value={o.id} />
                      <button name="decision" value="accepted" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-ink">اقبل العرض</button>
                      <button name="decision" value="countered" className="rounded-lg border border-line px-4 py-2 text-sm">اطلب تعديل</button>
                      <button name="decision" value="rejected" className="rounded-lg border border-line px-4 py-2 text-sm text-muted">ارفض</button>
                    </form>
                  )}
                  {o.status === "accepted" && (
                    <Link href={dealFor(o.id) ? `/deals/${dealFor(o.id)}` : "/dashboard"} className="mt-3 inline-block rounded-full bg-brand px-4 py-2 text-sm font-bold text-brand-ink">افتح الصفقة ←</Link>
                  )}
                </div>
              ))}
            </Card>
          )}
        </div>

        <aside className="space-y-6">
          <Card>
            <p className="text-sm text-muted">صاحب الطلب</p>
            <Link href={`/u/${client?.id}`} className="mt-1 block text-lg font-bold text-brand">
              {client?.brand_name || client?.full_name}
            </Link>
            <p className="text-sm text-muted">
              {client?.governorate}
              {client?.verification === "verified" && " · براند موثّق"}
            </p>
          </Card>

          {!user && (
            <Card>
              <p className="leading-7">عشان تقدّم على الطلب ده، ادخل أو اعمل حساب.</p>
              <Link href="/login" className="mt-3 inline-block font-medium text-brand">دخول ←</Link>
            </Card>
          )}

          {canApply && myOffer && (
            <Card className="space-y-3">
              <h2 className="text-lg font-bold">عرضك</h2>
              <span className={`inline-block rounded-full px-3 py-1 text-xs ${statusColor[myOffer.status]}`}>{label(OFFER_STATUS, myOffer.status)}</span>
              <p className="text-sm">الإجمالي: <b>{money(myOffer.total, job.currency)}</b></p>
              {myOffer.status === "countered" && (
                <p className="rounded-lg bg-surface p-3 text-sm leading-6">العميل طلب تعديل. عدّل عرضك وابعته تاني.</p>
              )}
              {(myOffer.status === "pending" || myOffer.status === "countered") && (
                <>
                  <OfferForm jobId={job.id} paidAds={paidAds} currency={job.currency} defaults={{ ...myOffer, offer_id: myOffer.id }} />
                  <form action={withdrawOffer}>
                    <input type="hidden" name="offer_id" value={myOffer.id} />
                    <input type="hidden" name="job_id" value={job.id} />
                    <button className="text-sm text-muted underline">اسحب العرض</button>
                  </form>
                </>
              )}
              {myOffer.status === "accepted" && (
                <Link href={dealFor(myOffer.id) ? `/deals/${dealFor(myOffer.id)}` : "/dashboard"} className="inline-block rounded-full bg-brand px-4 py-2 text-sm font-bold text-brand-ink">افتح الصفقة ←</Link>
              )}
            </Card>
          )}

          {canApply && !myOffer && job.status === "open" && (
            <Card className="space-y-3">
              <h2 className="text-lg font-bold">قدّم عرضك</h2>
              {me.role === "guardian" && !myChildren?.length ? (
                <p className="text-sm leading-7 text-muted">ضيف طفل في حسابك الأول عشان تقدر تقدّم.</p>
              ) : me.role === "guardian" && !job.wants_children ? (
                <p className="text-sm leading-7 text-muted">الطلب ده مش محتاج أطفال.</p>
              ) : (
                <OfferForm
                  jobId={job.id}
                  currency={job.currency}
                  paidAds={paidAds}
                  childrenOptions={me.role === "guardian" ? myChildren ?? [] : undefined}
                  defaults={{
                    base_price: job.budget_min,
                    travel_fee: me.travel_fee ?? 0,
                    free_revisions: me.free_revisions ?? 1,
                    delivery_date: job.deadline,
                  }}
                />
              )}
            </Card>
          )}

          {me?.role === "client" && !isOwner && (
            <Card><p className="text-sm text-muted">حسابات العملاء مش بتقدّم على الطلبات.</p></Card>
          )}
        </aside>
      </main>
    </>
  );
}
