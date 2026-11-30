import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui";
import { VipProgress } from "@/components/vip-progress";
import { DEAL_STATUS, OFFER_STATUS, ROLES, label, money } from "@/lib/constants";

/* eslint-disable @typescript-eslint/no-explicit-any */

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const user = await currentUser();
  if (!user) redirect("/login");

  const { data: me } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!me) redirect("/profile/edit");
  const isClient = me.role === "client" || me.role === "admin";

  const [{ data: deals }, { data: jobs }, { data: offers }, { data: payments }, { data: reports }] = await Promise.all([
    supabase
      .from("deals")
      .select("id, status, agreed_total, client_id, provider_id, created_at, jobs(id, title, currency), client:profiles!deals_client_id_fkey(full_name, brand_name), provider:profiles!deals_provider_id_fkey(full_name)")
      .or(`client_id.eq.${user.id},provider_id.eq.${user.id}`)
      .order("created_at", { ascending: false }),
    isClient
      ? supabase.from("jobs").select("id, title, status, deadline, offers(count)").eq("client_id", user.id).order("created_at", { ascending: false })
      : Promise.resolve({ data: null }),
    !isClient
      ? supabase.from("offers").select("id, status, total, job_id, jobs(title, status, currency)").eq("applicant_id", user.id).order("created_at", { ascending: false })
      : Promise.resolve({ data: null }),
    supabase.from("payments").select("deal_id, amount, status"),
    me.role === "admin"
      ? supabase.from("reports").select("id, reason, details, status, created_at, reporter:profiles!reports_reporter_id_fkey(full_name), reported:profiles!reports_reported_id_fkey(id, full_name)").eq("status", "open")
      : Promise.resolve({ data: null }),
  ]);

  const paidFor = (dealId: string) =>
    (payments ?? []).filter((p: any) => p.deal_id === dealId && p.status === "confirmed").reduce((s: number, p: any) => s + Number(p.amount), 0);
  const waitingFor = (dealId: string) =>
    (payments ?? []).filter((p: any) => p.deal_id === dealId && p.status === "pending").length;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-6 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold">أهلًا، {me.full_name}</h1>
            <p className="mt-1 text-muted">{label(ROLES, me.role) === "—" ? "إدارة" : label(ROLES, me.role)}</p>
          </div>
          <div className="flex gap-2">
            {isClient && <Link href="/jobs/new" className="rounded-xl bg-brand px-5 py-3 font-medium text-brand-ink">انشر طلب</Link>}
            {!isClient && <Link href="/jobs" className="rounded-xl bg-brand px-5 py-3 font-medium text-brand-ink">دوّر على طلبات</Link>}
            {me.role === "guardian" && <Link href="/children" className="rounded-xl border border-line bg-card px-5 py-3">الأطفال</Link>}
            {me.role === "admin" && <Link href="/admin" className="rounded-xl border border-line bg-card px-5 py-3">لوحة الإدارة</Link>}
            <Link href="/profile/edit" className="rounded-xl border border-line bg-card px-5 py-3">تعديل البيانات</Link>
          </div>
        </div>

        <VipProgress supabase={supabase} userId={user.id} showDone />

        {me.role === "admin" && (
          <Card className="space-y-3">
            <h2 className="text-lg font-bold">البلاغات المفتوحة ({reports?.length ?? 0})</h2>
            {!reports?.length && <Empty>مفيش بلاغات مفتوحة.</Empty>}
            {(reports as any[] | null)?.map((r) => (
              <div key={r.id} className="rounded-xl border border-line p-3 text-sm leading-7">
                <b>{r.reason}</b> · من {r.reporter?.full_name} على{" "}
                <Link href={`/u/${r.reported?.id}`} className="text-brand">{r.reported?.full_name}</Link>
                {r.details && <p className="text-muted">{r.details}</p>}
              </div>
            ))}
          </Card>
        )}

        <Card className="space-y-3">
          <h2 className="text-lg font-bold">صفقاتي ({deals?.length ?? 0})</h2>
          {!deals?.length && <Empty>لسه مفيش صفقات.</Empty>}
          {(deals as any[] | null)?.map((d) => {
            const other = d.client_id === user.id ? d.provider?.full_name : d.client?.brand_name || d.client?.full_name;
            const paid = paidFor(d.id);
            const waiting = waitingFor(d.id);
            return (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4">
                <div>
                  <Link href={`/deals/${d.id}`} className="font-bold text-brand">{d.jobs?.title}</Link>
                  <p className="text-sm text-muted">مع {other} · {money(d.agreed_total, d.jobs?.currency)} · اتدفع {money(paid, d.jobs?.currency)}</p>
                  {waiting > 0 && <p className="text-sm font-medium text-accent-ink">{waiting} دفعة مستنية تأكيد</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-brand/10 px-3 py-1 text-sm">{label(DEAL_STATUS, d.status)}</span>
                  <Link href={`/deals/${d.id}`} className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-brand-ink">افتح الصفقة</Link>
                </div>
              </div>
            );
          })}
        </Card>

        {isClient && (
          <Card className="space-y-3">
            <h2 className="text-lg font-bold">طلباتي ({jobs?.length ?? 0})</h2>
            {!jobs?.length && <Empty>لسه منشرتش طلبات.</Empty>}
            {(jobs as any[] | null)?.map((j) => (
              <Link key={j.id} href={`/jobs/${j.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4 hover:border-brand">
                <div>
                  <p className="font-bold">{j.title}</p>
                  <p className="text-sm text-muted">التسليم قبل {j.deadline} · {j.offers?.[0]?.count ?? 0} عرض</p>
                </div>
                <span className="rounded-full bg-brand/10 px-3 py-1 text-sm">{j.status === "open" ? "مفتوح" : "مقفول"}</span>
              </Link>
            ))}
          </Card>
        )}

        {!isClient && (
          <Card className="space-y-3">
            <h2 className="text-lg font-bold">عروضي ({offers?.length ?? 0})</h2>
            {!offers?.length && <Empty>لسه مقدّمتش على طلبات.</Empty>}
            {(offers as any[] | null)?.map((o) => (
              <Link key={o.id} href={`/jobs/${o.job_id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4 hover:border-brand">
                <div>
                  <p className="font-bold">{o.jobs?.title}</p>
                  <p className="text-sm text-muted">{money(o.total, o.jobs?.currency)}</p>
                </div>
                <span className="rounded-full bg-brand/10 px-3 py-1 text-sm">{label(OFFER_STATUS, o.status)}</span>
              </Link>
            ))}
          </Card>
        )}
      </main>
    </>
  );
}
