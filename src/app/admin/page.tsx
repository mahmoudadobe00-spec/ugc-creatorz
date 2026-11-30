/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { Avatar } from "@/components/person";
import { Card, inputClass } from "@/components/ui";
import { DEAL_STATUS, ROLES, label, money } from "@/lib/constants";
import { resolveReport, setBan, setTrusted, setVerification, verifyChild } from "./actions";
import { TrustedBadge } from "@/components/person";

// A WhatsApp chat link for a stored number: Egyptian 01… numbers or international +… numbers.
function whatsapp(phone: string | null | undefined, name: string) {
  const digits = (phone ?? "").replace(/[^\d+]/g, "");
  const intl = /^01\d{9}$/.test(digits) ? `2${digits}` : digits.startsWith("+") ? digits.slice(1) : digits.startsWith("00") ? digits.slice(2) : "";
  if (!/^\d{8,15}$/.test(intl)) return null;
  const text = `أهلًا ${name}، معاك فريق UGC Creatorz 👋 حابين نساعدك تكمّل بروفايلك عشان تظهر للبراندات وتاخد مميزات عضوية VIP: https://ugccreatorz.com/profile/edit`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

function Stat({ k, v }: { k: string; v: number }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <span className="text-sm text-muted">{k}</span>
      <b className="block font-display text-4xl font-normal text-brand">{v}</b>
    </div>
  );
}

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const supabase = await createClient();
  const user = await currentUser();
  if (!user) redirect("/login");
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "admin") redirect("/");

  const { q, incomplete: inc } = await searchParams;
  const search = typeof q === "string" ? q.trim() : "";
  const incomplete = inc === "1";

  const count = (table: string, f?: (x: any) => any) => {
    let query: any = supabase.from(table).select("id", { count: "exact", head: true });
    if (f) query = f(query);
    return query;
  };

  const [creators, photographers, clients, openJobs, activeDeals, openReports, { data: pending }, { data: reports }, { data: users }, { data: deals }] =
    await Promise.all([
      count("profiles", (x) => x.eq("role", "creator")),
      count("profiles", (x) => x.eq("role", "photographer")),
      count("profiles", (x) => x.eq("role", "client")),
      count("jobs", (x) => x.eq("status", "open")),
      count("deals", (x) => x.in("status", ["agreed", "in_progress", "delivered", "revisions", "disputed"])),
      count("reports", (x) => x.eq("status", "open")),
      supabase.from("profiles").select("id, full_name, role, governorate, avatar_url, profile_private(id_document_path, payout_name)").eq("verification", "pending"),
      supabase
        .from("reports")
        .select("id, reason, details, deal_id, created_at, reporter:profiles!reports_reporter_id_fkey(id, full_name), reported:profiles!reports_reported_id_fkey(id, full_name, is_banned)")
        .eq("status", "open")
        .order("created_at"),
      (() => {
        let users = supabase
          .from("profiles")
          .select("id, full_name, role, verification, trusted, is_banned, avatar_url, bio, governorate, social_links, profile_private(phone)")
          .order("created_at", { ascending: false });
        if (search) users = users.ilike("full_name", `%${search}%`);
        if (incomplete) users = users.neq("role", "admin").or("avatar_url.is.null,bio.is.null,governorate.is.null");
        return users.limit(incomplete ? 100 : 20);
      })(),
      supabase
        .from("deals")
        .select("id, status, agreed_total, jobs(title, currency), client:profiles!deals_client_id_fkey(full_name, brand_name), provider:profiles!deals_provider_id_fkey(full_name)")
        .order("created_at", { ascending: false })
        .limit(10),
    ]);
  // Sign-in emails live in the auth schema, read through an admin-only function.
  const { data: emailRows } = users?.length ? await supabase.rpc("admin_user_emails", { ids: users.map((u: any) => u.id) }) : { data: [] };
  const emails = new Map<string, string>(((emailRows ?? []) as { id: string; email: string }[]).map((r) => [r.id, r.email]));

  // Blue badge requests, with what the decision rests on: reviews and completed deals.
  const { data: trustRequests } = await supabase
    .from("profiles")
    .select("id, full_name, brand_name, role, avatar_url, trust_note")
    .eq("trusted", "pending")
    .order("created_at");
  const trustIds = (trustRequests ?? []).map((p) => p.id);
  const [{ data: trustReviews }, { data: trustDeals }, { data: trustWorks }] = trustIds.length
    ? await Promise.all([
        supabase.from("reviews").select("reviewee_id, rating").in("reviewee_id", trustIds),
        supabase.from("deals").select("client_id, provider_id").eq("status", "completed").or(`client_id.in.(${trustIds.join(",")}),provider_id.in.(${trustIds.join(",")})`),
        supabase.from("portfolio_items").select("owner_id").in("owner_id", trustIds).is("child_id", null),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const trustStats = (id: string) => {
    const rs = (trustReviews ?? []).filter((r) => r.reviewee_id === id);
    return {
      rating: rs.length ? (rs.reduce((s, r) => s + r.rating, 0) / rs.length).toFixed(1) : null,
      reviews: rs.length,
      deals: (trustDeals ?? []).filter((d) => d.client_id === id || d.provider_id === id).length,
      works: (trustWorks ?? []).filter((w) => w.owner_id === id).length,
    };
  };

  const { data: pendingKids } = await supabase
    .from("children")
    .select("id, display_name, birth_year, birth_cert_path, guardian:profiles!children_guardian_id_fkey(id, full_name)")
    .eq("verified", false)
    .not("birth_cert_path", "is", null);

  const idPaths = [
    ...((pending ?? []) as any[]).map((p) => p.profile_private?.id_document_path),
    ...((pendingKids ?? []) as any[]).map((k) => k.birth_cert_path),
  ].filter(Boolean);
  const { data: signed } = idPaths.length ? await supabase.storage.from("ids").createSignedUrls(idPaths, 600) : { data: [] };
  const idUrl = (path?: string) => (path ? signed?.find((s) => s.path === path)?.signedUrl ?? undefined : undefined);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-5 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-5xl">لوحة الإدارة</h1>
          <Link href="/admin/analytics" className="rounded-full bg-brand px-5 py-2.5 font-bold text-brand-ink">التحليلات والزيارات ←</Link>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          <Stat k="صناع محتوى" v={creators.count ?? 0} />
          <Stat k="مصورين" v={photographers.count ?? 0} />
          <Stat k="عملاء" v={clients.count ?? 0} />
          <Stat k="طلبات مفتوحة" v={openJobs.count ?? 0} />
          <Stat k="صفقات شغالة" v={activeDeals.count ?? 0} />
          <Stat k="بلاغات مفتوحة" v={openReports.count ?? 0} />
        </div>

        <Card className="space-y-4">
          <h2 className="text-3xl">طلبات التوثيق ({pending?.length ?? 0})</h2>
          {!pending?.length && <p className="text-muted">مفيش طلبات مستنية.</p>}
          {(pending as any[] | null)?.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line p-4">
              {idUrl(p.profile_private?.id_document_path) ? (
                <a href={idUrl(p.profile_private?.id_document_path)} target="_blank" rel="noopener noreferrer">
                  <img src={idUrl(p.profile_private?.id_document_path)} alt="صورة البطاقة" className="h-24 w-36 rounded-xl object-cover" />
                </a>
              ) : (
                <span className="flex h-24 w-36 items-center justify-center rounded-xl bg-line text-xs text-muted">مفيش صورة</span>
              )}
              <div className="flex-1">
                <Link href={`/u/${p.id}`} className="font-bold text-brand">{p.full_name}</Link>
                <p className="text-sm text-muted">{label(ROLES, p.role)} · {p.governorate ?? "—"}</p>
                {p.profile_private?.payout_name && <p className="text-sm">الاسم على حساب التحويل: {p.profile_private.payout_name}</p>}
              </div>
              <form action={setVerification} className="flex gap-2">
                <input type="hidden" name="profile_id" value={p.id} />
                <button name="decision" value="verified" className="rounded-full bg-brand px-5 py-2.5 font-bold text-brand-ink">وثّق</button>
                <button name="decision" value="rejected" className="rounded-full border border-line px-5 py-2.5">ارفض</button>
              </form>
            </div>
          ))}
        </Card>

        <Card className="space-y-4">
          <h2 className="flex items-center gap-2 text-3xl">طلبات العلامة الزرقاء <TrustedBadge className="h-7 w-7" /> ({trustRequests?.length ?? 0})</h2>
          {!trustRequests?.length && <p className="text-muted">مفيش طلبات مستنية. وتقدر تدّي العلامة لأي حد من قايمة الحسابات تحت.</p>}
          {(trustRequests ?? []).map((p) => {
            const s = trustStats(p.id);
            return (
              <div key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line p-4">
                <Avatar name={p.brand_name || p.full_name} url={p.avatar_url} className="h-14 w-14 text-xl" />
                <div className="min-w-[220px] flex-1 space-y-1">
                  <Link href={`/u/${p.id}`} className="font-bold text-brand">{p.brand_name || p.full_name}</Link>
                  <p className="text-sm text-muted">
                    {label(ROLES, p.role)} · التقييم {s.rating ? `${s.rating} من 5 (${s.reviews})` : "لسه مفيش"} · {s.deals} صفقة مكتملة · {s.works} أعمال
                  </p>
                  {p.trust_note && <p className="text-sm leading-6">{p.trust_note}</p>}
                </div>
                <form action={setTrusted} className="flex gap-2">
                  <input type="hidden" name="profile_id" value={p.id} />
                  <button name="decision" value="approved" className="rounded-full bg-[#0095F6] px-5 py-2.5 font-bold text-white">اديله العلامة</button>
                  <button name="decision" value="rejected" className="rounded-full border border-line px-5 py-2.5">ارفض</button>
                </form>
              </div>
            );
          })}
        </Card>

        <Card className="space-y-4">
          <h2 className="text-3xl">توثيق الأطفال ({pendingKids?.length ?? 0})</h2>
          {!pendingKids?.length && <p className="text-muted">مفيش أطفال مستنيين التوثيق.</p>}
          {(pendingKids as any[] | null)?.map((k) => (
            <div key={k.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line p-4">
              {idUrl(k.birth_cert_path) ? (
                <a href={idUrl(k.birth_cert_path)} target="_blank" rel="noopener noreferrer">
                  <img src={idUrl(k.birth_cert_path)} alt="شهادة الميلاد" className="h-24 w-36 rounded-xl object-cover" />
                </a>
              ) : (
                <span className="flex h-24 w-36 items-center justify-center rounded-xl bg-line text-xs text-muted">مفيش صورة</span>
              )}
              <div className="flex-1">
                <b>{k.display_name}</b> · {new Date().getFullYear() - k.birth_year} سنين
                <p className="text-sm text-muted">ولي الأمر: <Link href={`/u/${k.guardian?.id}`} className="text-brand">{k.guardian?.full_name}</Link></p>
              </div>
              <form action={verifyChild} className="flex gap-2">
                <input type="hidden" name="child_id" value={k.id} />
                <button name="decision" value="verified" className="rounded-full bg-brand px-5 py-2.5 font-bold text-brand-ink">وثّق</button>
                <button name="decision" value="rejected" className="rounded-full border border-line px-5 py-2.5">ارفض</button>
              </form>
            </div>
          ))}
        </Card>

        <Card className="space-y-4">
          <h2 className="text-3xl">البلاغات المفتوحة ({reports?.length ?? 0})</h2>
          {!reports?.length && <p className="text-muted">مفيش بلاغات مفتوحة.</p>}
          {(reports as any[] | null)?.map((r) => (
            <div key={r.id} className="space-y-3 rounded-2xl border border-line p-4">
              <p className="leading-7">
                <b>{r.reason}</b> · من <Link href={`/u/${r.reporter?.id}`} className="text-brand">{r.reporter?.full_name}</Link> على{" "}
                <Link href={`/u/${r.reported?.id}`} className="text-brand">{r.reported?.full_name}</Link>
                {r.reported?.is_banned && <span className="mr-2 rounded-full bg-red-500/20 px-2 py-0.5 text-xs text-red-300">محظور</span>}
              </p>
              {r.details && <p className="text-sm text-muted">{r.details}</p>}
              {r.deal_id && <Link href={`/deals/${r.deal_id}`} className="inline-block text-sm text-brand">شوف الصفقة والشات والدفعات ←</Link>}
              <div className="flex flex-wrap items-end gap-2">
                <form action={resolveReport} className="flex flex-1 gap-2">
                  <input type="hidden" name="report_id" value={r.id} />
                  <input name="note" placeholder="ملاحظة الإدارة (اختياري)" className={inputClass} />
                  <button className="shrink-0 rounded-full bg-brand px-5 py-2.5 font-bold text-brand-ink">اتحل</button>
                </form>
                {!r.reported?.is_banned && (
                  <form action={setBan}>
                    <input type="hidden" name="profile_id" value={r.reported?.id} />
                    <input type="hidden" name="ban" value="1" />
                    <button className="rounded-full bg-red-500 px-5 py-2.5 font-bold text-white">احظر الحساب</button>
                  </form>
                )}
              </div>
            </div>
          ))}
        </Card>

        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-3xl">الحسابات</h2>
            <form className="flex gap-2">
              <input name="q" defaultValue={search} placeholder="دوّر بالاسم" className={inputClass} />
              <button className="rounded-full bg-brand px-5 font-bold text-brand-ink">بحث</button>
            </form>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link href="/admin" className={`rounded-full border px-4 py-1.5 ${incomplete ? "border-line" : "border-brand bg-brand text-brand-ink"}`}>الكل</Link>
            <Link href="/admin?incomplete=1" className={`rounded-full border px-4 py-1.5 ${incomplete ? "border-brand bg-brand text-brand-ink" : "border-line"}`}>بروفايلهم ناقص</Link>
          </div>
          {(users as any[] | null)?.map((u) => {
            const phone = (Array.isArray(u.profile_private) ? u.profile_private[0] : u.profile_private)?.phone as string | undefined;
            const email = emails.get(u.id);
            const wa = whatsapp(phone, u.full_name);
            const missing = [!u.avatar_url && "صورة", !u.bio?.trim() && "نبذة", !u.governorate && "المكان"].filter(Boolean);
            return (
            <div key={u.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-3">
              <Avatar name={u.full_name} url={u.avatar_url} className="h-10 w-10 text-lg" />
              <div className="flex-1">
                <Link href={`/u/${u.id}`} className="inline-flex items-center gap-1.5 font-bold">
                  {u.full_name}
                  {u.trusted === "approved" && <TrustedBadge className="h-4 w-4" />}
                </Link>
                <p className="text-xs text-muted">{label(ROLES, u.role) === "—" ? "إدارة" : label(ROLES, u.role)} · {u.verification === "verified" ? "هوية موثّقة" : u.verification === "pending" ? "مستني توثيق الهوية" : "هوية مش موثّقة"}</p>
                {u.role !== "admin" && missing.length > 0 && <p className="text-xs text-accent-ink">ناقص: {missing.join("، ")}</p>}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" dir="ltr">
                  {phone && <a href={`tel:${phone}`} className="font-bold hover:text-brand">{phone}</a>}
                  {email && <a href={`mailto:${email}`} className="hover:text-brand">{email}</a>}
                  {(u.social_links ?? []).map((l: string) => (
                    <a key={l} href={l} target="_blank" rel="noopener noreferrer nofollow" className="text-muted hover:text-brand">
                      {l.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)}
                    </a>
                  ))}
                </div>
              </div>
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#25D366] px-4 py-2 text-sm font-bold text-black">
                  واتساب
                </a>
              )}
              {u.role !== "admin" && (
                <form action={setTrusted}>
                  <input type="hidden" name="profile_id" value={u.id} />
                  <input type="hidden" name="decision" value={u.trusted === "approved" ? "none" : "approved"} />
                  <button className={u.trusted === "approved" ? "rounded-full border border-line px-4 py-2 text-sm" : "rounded-full px-4 py-2 text-sm text-[#0095F6] hover:bg-[#0095F6]/10"}>
                    {u.trusted === "approved" ? "شيل العلامة الزرقاء" : "اديله العلامة الزرقاء"}
                  </button>
                </form>
              )}
              {u.id !== user.id && (
                <form action={setBan}>
                  <input type="hidden" name="profile_id" value={u.id} />
                  <input type="hidden" name="ban" value={u.is_banned ? "0" : "1"} />
                  <button className={u.is_banned ? "rounded-full border border-line px-4 py-2 text-sm" : "rounded-full px-4 py-2 text-sm text-red-300 hover:bg-red-500/10"}>
                    {u.is_banned ? "فك الحظر" : "حظر"}
                  </button>
                </form>
              )}
            </div>
            );
          })}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-3xl">آخر الصفقات</h2>
          {(deals as any[] | null)?.map((d) => (
            <Link key={d.id} href={`/deals/${d.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-3 hover:border-brand">
              <span>
                <b>{d.jobs?.title}</b>
                <span className="block text-sm text-muted">{d.client?.brand_name || d.client?.full_name} ← {d.provider?.full_name} · {money(d.agreed_total, d.jobs?.currency)}</span>
              </span>
              <span className="rounded-full bg-line px-3 py-1 text-sm">{label(DEAL_STATUS, d.status)}</span>
            </Link>
          ))}
        </Card>
      </main>
    </>
  );
}
