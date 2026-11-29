import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { JobCard, JOB_CARD_SELECT } from "@/components/job-card";
import { EmptyState } from "@/components/empty-state";
import { GOVERNORATES, JOB_NEED, NICHES, PAID, urgentCutoff } from "@/lib/constants";

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);
const select = "rounded-full border border-line bg-surface px-4 py-3 outline-none focus:border-brand";

export default async function JobsPage({ searchParams }: PageProps<"/jobs">) {
  const sp = await searchParams;
  const governorate = one(sp.governorate);
  const need = one(sp.need);
  const niche = one(sp.niche);
  const paidOnly = one(sp.paid) === "1";
  const urgentOnly = one(sp.urgent) === "1";
  const monthlyOnly = one(sp.monthly) === "1";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: me } = user
    ? await supabase.from("profiles").select("role").eq("id", user.id).single()
    : { data: null };

  let query = supabase.from("jobs").select(JOB_CARD_SELECT).eq("status", "open").order("created_at", { ascending: false }).limit(60);
  if (governorate) query = query.eq("governorate", governorate);
  if (need && need in JOB_NEED) query = query.eq("need", need);
  if (niche) query = query.eq("niche", niche);
  if (paidOnly) query = query.in("compensation", PAID);
  if (monthlyOnly) query = query.eq("collab_type", "monthly");
  if (urgentOnly) query = query.lte("deadline", urgentCutoff());
  const { data } = await query;
  const jobs = data ?? [];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-5xl md:text-6xl">الطلبات المفتوحة</h1>
            <p className="mt-2 text-muted">قدّم عرضك بالحسبة كاملة، والعميل يختار</p>
          </div>
          {me?.role === "client" && (
            <Link href="/jobs/new" className="rounded-full bg-brand px-6 py-3 font-bold text-brand-ink">انشر طلب جديد</Link>
          )}
        </div>

        <form className="mt-6 flex flex-wrap items-center gap-2 rounded-3xl border border-line bg-card p-3">
          <select name="need" defaultValue={need ?? ""} className={select} aria-label="نوع المطلوب">
            <option value="">كل الأنواع</option>
            {Object.entries(JOB_NEED).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <select name="governorate" defaultValue={governorate ?? ""} className={select} aria-label="المحافظة">
            <option value="">كل المحافظات</option>
            {GOVERNORATES.map((g) => <option key={g}>{g}</option>)}
          </select>
          <select name="niche" defaultValue={niche ?? ""} className={select} aria-label="المجال">
            <option value="">كل المجالات</option>
            {NICHES.map((n) => <option key={n}>{n}</option>)}
          </select>
          {[
            { name: "paid", label: "مدفوع بس", on: paidOnly },
            { name: "urgent", label: "عاجل", on: urgentOnly },
            { name: "monthly", label: "تعاون شهري", on: monthlyOnly },
          ].map((f) => (
            <label
              key={f.name}
              className="flex cursor-pointer items-center rounded-full border border-line px-4 py-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:font-bold has-[:checked]:text-brand-ink"
            >
              <input type="checkbox" name={f.name} value="1" defaultChecked={f.on} className="sr-only" />
              {f.label}
            </label>
          ))}
          <button className="mr-auto rounded-full bg-brand px-6 py-3 font-bold text-brand-ink">بحث</button>
        </form>

        <p className="mt-4 text-sm text-muted">{jobs.length} طلب</p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((j) => <JobCard key={j.id} j={j} />)}
        </div>
        {jobs.length === 0 &&
          (governorate || need || niche || paidOnly || urgentOnly || monthlyOnly ? (
            <EmptyState className="mt-10" title="مفيش طلبات بالفلاتر دي" text="جرّب تشيل فلتر أو اتنين، أو ارجع بعد شوية: طلبات جديدة بتنزل كل يوم." href="/jobs" cta="شيل الفلاتر" />
          ) : (
            <EmptyState
              className="mt-10"
              title="كن أول براند ينشر طلب"
              text="إحنا لسه بادئين، وأول الطلبات هتاخد كل انتباه صناع المحتوى والمصورين. النشر ببلاش و0% عمولة."
              href={user ? "/jobs/new" : "/signup?role=client"}
              cta="انشر طلبك"
            />
          ))}
      </main>
    </>
  );
}
