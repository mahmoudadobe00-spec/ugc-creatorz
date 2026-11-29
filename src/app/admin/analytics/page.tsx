import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui";
import { COMPENSATION, DEAL_STATUS, ROLES, currencyName, label } from "@/lib/constants";

type Row = { k: string; n: number };
type Day = { d: string; views: number; visitors: number; signups: number };
type Data = {
  daily?: Day[];
  hours?: { h: number; n: number }[];
  pages?: Row[];
  [key: string]: unknown;
};

const RANGES = [
  { days: 1, name: "آخر 24 ساعة" },
  { days: 7, name: "7 أيام" },
  { days: 30, name: "30 يوم" },
  { days: 90, name: "90 يوم" },
];

const PAGE_NAMES: Record<string, string> = {
  "/": "الرئيسية",
  "/people": "صناع المحتوى والمصورين",
  "/jobs": "الطلبات",
  "/jobs/:id": "صفحة طلب",
  "/jobs/new": "نشر طلب",
  "/u/:id": "بروفايل",
  "/signup": "إنشاء حساب",
  "/login": "تسجيل الدخول",
  "/dashboard": "لوحتي",
  "/deals/:id": "صفحة صفقة",
  "/notifications": "الإشعارات",
  "/profile/edit": "تعديل البروفايل",
  "/terms": "الشروط",
  "/privacy": "الخصوصية",
};
const JOB_STATUS = { open: "مفتوح", closed: "مقفول", cancelled: "ملغي" };
const SOURCES: Record<string, string> = { direct: "مباشر (لينك متنسخ أو واتساب أو كتابة)", other: "مواقع تانية" };
const DEVICES = { mobile: "موبايل", tablet: "تابلت", desktop: "كمبيوتر" };
const ALL_ROLES = { ...ROLES, admin: "إدارة" };

const fmt = (n: number | null | undefined) => (n ?? 0).toLocaleString("ar-EG");
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const regionName = new Intl.DisplayNames(["ar"], { type: "region" });
const country = (code: string) => {
  if (code === "?") return "مش معروف";
  try {
    return code.length === 2 ? regionName.of(code) ?? code : code;
  } catch {
    return code;
  }
};

function Kpi({ k, v, sub, accent }: { k: string; v: string; sub?: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${accent ? "border-brand bg-brand/10" : "border-line bg-card"}`}>
      <span className="text-sm text-muted">{k}</span>
      <b className="block font-display text-4xl font-normal text-brand">{v}</b>
      {sub && <span className="text-xs text-muted">{sub}</span>}
    </div>
  );
}

// Vercel's ISO 3166-2 region codes for Egypt's governorates.
const EG_GOVERNORATES: Record<string, string> = {
  C: "القاهرة", GZ: "الجيزة", ALX: "الإسكندرية", KB: "القليوبية", SHR: "الشرقية", DK: "الدقهلية",
  GH: "الغربية", MNF: "المنوفية", BH: "البحيرة", KFS: "كفر الشيخ", DT: "دمياط", PTS: "بورسعيد",
  IS: "الإسماعيلية", SUZ: "السويس", FYM: "الفيوم", BNS: "بني سويف", MN: "المنيا", AST: "أسيوط",
  SHG: "سوهاج", KN: "قنا", LX: "الأقصر", ASN: "أسوان", BA: "البحر الأحمر", WAD: "الوادي الجديد",
  MT: "مطروح", SIN: "شمال سيناء", JS: "جنوب سيناء",
};

function Bars({ title, rows, name = (k) => k, unit = "زائر" }: { title: string; rows: Row[]; name?: (k: string) => string; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => Number(r.n)));
  const total = rows.reduce((s, r) => s + Number(r.n), 0);
  return (
    <Card className="space-y-3">
      <h3 className="text-2xl">{title}</h3>
      {!rows.length && <p className="text-sm text-muted">لسه مفيش بيانات.</p>}
      {rows.map((r) => (
        <div key={r.k} className="space-y-1">
          <div className="flex justify-between gap-3 text-sm">
            <span className="truncate">{name(r.k)}</span>
            <span className="shrink-0 text-muted">
              {fmt(Number(r.n))} {unit} · {pct(Number(r.n), total)}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-line">
            <div className="h-2 rounded-full bg-brand" style={{ width: `${(Number(r.n) / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </Card>
  );
}

function DailyChart({ days }: { days: Day[] }) {
  const max = Math.max(1, ...days.map((d) => d.views));
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-2xl">الزيارات يوم بيوم</h3>
        <div className="flex gap-4 text-xs text-muted">
          <span><i className="ml-1 inline-block h-2 w-2 rounded-full bg-brand/40" />مشاهدات صفحات</span>
          <span><i className="ml-1 inline-block h-2 w-2 rounded-full bg-brand" />زوار</span>
          <span><i className="ml-1 inline-block h-2 w-2 rounded-full bg-[#7b61ff]" />تسجيلات</span>
        </div>
      </div>
      <div className="flex h-48 items-end gap-[2px]" dir="ltr">
        {days.map((d) => (
          <div key={d.d} className="group relative flex h-full flex-1 flex-col justify-end" title={`${d.d}: ${d.visitors} زائر · ${d.views} مشاهدة · ${d.signups} تسجيل`}>
            <div className="relative w-full rounded-t bg-brand/30" style={{ height: `${(d.views / max) * 100}%` }}>
              <div className="absolute inset-x-0 bottom-0 rounded-t bg-brand" style={{ height: `${d.views ? (d.visitors / d.views) * 100 : 0}%` }} />
            </div>
            {d.signups > 0 && <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#7b61ff]" />}
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted" dir="ltr">
        <span>{days[0]?.d}</span>
        <span>{days[days.length - 1]?.d}</span>
      </div>
    </Card>
  );
}

function Hours({ hours }: { hours: { h: number; n: number }[] }) {
  const byHour = Array.from({ length: 24 }, (_, h) => hours.find((x) => x.h === h)?.n ?? 0);
  const max = Math.max(1, ...byHour);
  const peak = byHour.indexOf(Math.max(...byHour));
  return (
    <Card className="space-y-4">
      <h3 className="text-2xl">أنسب وقت للنشر</h3>
      <p className="text-sm text-muted">الزيارات حسب الساعة بتوقيت القاهرة. {byHour[peak] ? `الذروة الساعة ${peak}:00` : ""}</p>
      <div className="flex h-32 items-end gap-[3px]" dir="ltr">
        {byHour.map((n, h) => (
          <div key={h} className={`flex-1 rounded-t ${h === peak && n ? "bg-brand" : "bg-brand/35"}`} style={{ height: `${Math.max(2, (n / max) * 100)}%` }} title={`${h}:00 · ${n}`} />
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted" dir="ltr">
        <span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span>
      </div>
    </Card>
  );
}

function Funnel({ steps }: { steps: { k: string; n: number }[] }) {
  const top = Math.max(1, steps[0].n);
  return (
    <Card className="space-y-3">
      <h3 className="text-2xl">من زيارة لصفقة</h3>
      {steps.map((s, i) => (
        <div key={s.k} className="flex items-center gap-3">
          <div className="h-10 rounded-xl bg-brand/80" style={{ width: `${Math.max(4, (s.n / top) * 70)}%` }} />
          <span className="text-sm">
            <b>{fmt(s.n)}</b> {s.k}
            {i > 0 && <span className="text-muted"> · {pct(s.n, steps[i - 1].n)}% من اللي قبلها</span>}
          </span>
        </div>
      ))}
    </Card>
  );
}

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "admin") redirect("/");

  const { days: rawDays } = await searchParams;
  const days = RANGES.find((r) => String(r.days) === rawDays)?.days ?? 30;
  const [{ data: raw, error }, { data: govRaw }] = await Promise.all([
    supabase.rpc("admin_analytics", { days }),
    supabase.rpc("admin_visits_by_governorate", { days }),
  ]);
  const governorates = ((govRaw as Row[] | null) ?? []).map((r) => ({ k: String(r.k), n: Number(r.n) }));
  const a = raw as Data | null;
  const list = (key: string) => ((a?.[key] as Row[] | undefined) ?? []).map((r) => ({ k: String(r.k), n: Number(r.n) }));
  const n = (key: string) => Number(a?.[key] ?? 0);

  const change = n("prev_visitors") ? Math.round(((n("visitors") - n("prev_visitors")) / n("prev_visitors")) * 100) : null;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-5 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href="/admin" className="text-sm text-brand">→ لوحة الإدارة</Link>
            <h1 className="text-5xl">التحليلات</h1>
          </div>
          <nav className="flex flex-wrap gap-2">
            {RANGES.map((r) => (
              <Link
                key={r.days}
                href={`/admin/analytics?days=${r.days}`}
                className={`rounded-full px-4 py-2 text-sm ${r.days === days ? "bg-brand font-bold text-brand-ink" : "border border-line"}`}
              >
                {r.name}
              </Link>
            ))}
          </nav>
        </div>

        {error || !a ? (
          <Card>
            <p className="text-red-300">التحليلات مش شغالة لسه: محتاجين نطبق migration رقم 0015 على Supabase.</p>
          </Card>
        ) : (
          <>
            <section className="space-y-3">
              <h2 className="text-3xl">الزيارات</h2>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Kpi k="موجودين دلوقتي" v={fmt(n("live"))} sub="آخر 5 دقايق" accent />
                <Kpi k="زوار النهارده" v={fmt(n("today"))} />
                <Kpi
                  k="زوار الفترة دي"
                  v={fmt(n("visitors"))}
                  sub={change === null ? "مفيش فترة قبلها للمقارنة" : `${change >= 0 ? "▲" : "▼"} ${Math.abs(change)}% عن الفترة اللي قبلها`}
                />
                <Kpi k="مشاهدات الصفحات" v={fmt(n("views"))} />
                <Kpi k="زيارات (جلسات)" v={fmt(n("sessions"))} />
                <Kpi k="صفحات في الزيارة" v={String(n("pages_per_session") || 0)} />
                <Kpi k="خرجوا من أول صفحة" v={`${n("bounce")}%`} sub="نسبة الارتداد" />
                <Kpi k="أعضاء مسجلين زاروا" v={fmt(n("members"))} />
              </div>
            </section>

            <DailyChart days={a.daily ?? []} />

            <div className="grid gap-6 md:grid-cols-2">
              <Bars title="الزوار جايين منين" rows={list("sources")} name={(k) => SOURCES[k] ?? k} />
              <Bars title="المواقع اللي جابت زوار" rows={list("referrers")} unit="زيارة" />
            </div>

            <Bars title="أكتر الصفحات زيارة" rows={(a.pages ?? []).map((p) => ({ k: p.k, n: Number(p.n) }))} name={(k) => `${PAGE_NAMES[k] ?? k}  ·  ${k}`} unit="مشاهدة" />

            <div className="grid gap-6 md:grid-cols-2">
              <Bars title="البلاد" rows={list("countries")} name={country} />
              <Bars title="المدن" rows={list("cities")} />
            </div>

            <Bars title="زوار مصر حسب المحافظة" rows={governorates} name={(k) => EG_GOVERNORATES[k] ?? (k === "?" ? "مش معروف" : k)} />

            <div className="grid gap-6 md:grid-cols-3">
              <Bars title="الأجهزة" rows={list("devices")} name={(k) => label(DEVICES, k)} />
              <Bars title="المتصفحات" rows={list("browsers")} />
              <Bars title="أنظمة التشغيل" rows={list("os")} />
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Hours hours={a.hours ?? []} />
              <Bars title="الحملات (UTM)" rows={list("campaigns")} />
            </div>

            <section className="space-y-3">
              <h2 className="text-3xl">نشاط المنصة في الفترة دي</h2>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Kpi k="حسابات جديدة" v={fmt(n("signups"))} sub={`${pct(n("signups"), n("visitors"))}% من الزوار سجّلوا`} accent />
                <Kpi k="طلبات اتنشرت" v={fmt(n("jobs_new"))} />
                <Kpi k="عروض اتقدمت" v={fmt(n("offers_new"))} sub={`${fmt(n("offers_accepted"))} اتقبلت`} />
                <Kpi k="صفقات جديدة" v={fmt(n("deals_new"))} />
                <Kpi k="رسايل في الشات" v={fmt(n("messages_new"))} />
                <Kpi k="دفعات اتأكدت" v={fmt(n("payments_confirmed"))} />
                <Kpi k="تقييمات جديدة" v={fmt(n("reviews_new"))} sub={`متوسط التقييم ${n("rating_avg") || "—"} ★`} />
                <Kpi k="بلاغات" v={fmt(n("reports_new"))} />
              </div>
            </section>

            <Funnel
              steps={[
                { k: "زائر", n: n("visitors") },
                { k: "حساب جديد", n: n("signups") },
                { k: "طلب اتنشر", n: n("jobs_new") },
                { k: "عرض اتقدم", n: n("offers_new") },
                { k: "صفقة", n: n("deals_new") },
              ]}
            />

            <div className="grid gap-6 md:grid-cols-2">
              <Bars title="التسجيلات الجديدة حسب النوع" rows={list("signups_by_role")} name={(k) => label(ALL_ROLES, k)} unit="حساب" />
              <Bars title="كل الحسابات حسب النوع" rows={list("users_by_role")} name={(k) => label(ALL_ROLES, k)} unit="حساب" />
              <Bars title="الحسابات حسب المحافظة" rows={list("users_by_governorate")} unit="حساب" />
              <Card className="space-y-2">
                <h3 className="text-2xl">التوثيق</h3>
                <p>موثّقين: <b className="text-brand">{fmt(n("verified"))}</b></p>
                <p>مستنيين التوثيق: <b className="text-brand">{fmt(n("pending_verification"))}</b></p>
                {n("pending_verification") > 0 && <Link href="/admin" className="text-sm text-brand">راجع طلبات التوثيق ←</Link>}
              </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Bars title="الطلبات حسب المجال" rows={list("jobs_by_niche")} unit="طلب" />
              <Bars title="الطلبات حسب المحافظة" rows={list("jobs_by_governorate")} unit="طلب" />
              <Bars title="الطلبات حسب نوع المقابل" rows={list("jobs_by_comp")} name={(k) => label(COMPENSATION, k)} unit="طلب" />
              <Bars title="كل الطلبات حسب الحالة" rows={list("jobs_by_status")} name={(k) => label(JOB_STATUS, k)} unit="طلب" />
              <Bars title="الصفقات حسب الحالة" rows={list("deals_by_status")} name={(k) => label(DEAL_STATUS, k)} unit="صفقة" />
              <Bars title="الدفعات المتأكدة حسب العملة" rows={list("payments_by_currency")} name={currencyName} unit="" />
            </div>
          </>
        )}
      </main>
    </>
  );
}
