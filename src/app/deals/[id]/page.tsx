/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { Avatar } from "@/components/person";
import { Card, inputClass } from "@/components/ui";
import { DEAL_STATUS, label, money } from "@/lib/constants";
import { answerPayment, setDealStatus } from "@/app/deals/actions";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Chat } from "./chat";
import { DisputeForm, PaymentForm, ReviewForm } from "./forms";

const STEPS = ["agreed", "in_progress", "delivered", "completed"] as const;
const KIND = { deposit: "عربون", balance: "باقي المبلغ", full: "المبلغ كامل" } as Record<string, string>;
const PAY_STATUS = { pending: "مستنية تأكيد", confirmed: "اتأكدت", not_received: "مستلمتش" } as Record<string, string>;

function StatusButton({ dealId, status, children, tone = "brand", confirm }: { dealId: string; status: string; children: React.ReactNode; tone?: "brand" | "ghost"; confirm?: string }) {
  return (
    <ActionForm action={setDealStatus} className="space-y-2">
      <input type="hidden" name="deal_id" value={dealId} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton confirm={confirm} className={tone === "brand" ? "rounded-full bg-brand px-5 py-3 font-bold text-brand-ink" : "rounded-full border border-line px-5 py-3 text-muted hover:text-ink"}>
        {children}
      </SubmitButton>
    </ActionForm>
  );
}

export default async function DealPage({ params }: PageProps<"/deals/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await currentUser();
  if (!user) redirect(`/login?next=/deals/${id}`);

  const { data: deal } = await supabase
    .from("deals")
    .select("*, jobs(id, title, deliverables, deadline, currency), offers(deposit_percent, delivery_date, free_revisions, base_price, transport_fee, travel_fee, usage_fee), client:profiles!deals_client_id_fkey(id, full_name, brand_name, avatar_url), provider:profiles!deals_provider_id_fkey(id, full_name, avatar_url)")
    .eq("id", id)
    .maybeSingle();
  if (!deal) notFound();

  const isClient = deal.client_id === user.id;
  const isProvider = deal.provider_id === user.id;
  const party = isClient || isProvider;
  const other: any = isClient ? deal.provider : deal.client;
  const otherName = other?.brand_name || other?.full_name || "";

  const [{ data: payments }, { data: messages }, { data: providerPrivate }, { data: myReview }] = await Promise.all([
    supabase.from("payments").select("*").eq("deal_id", id).order("created_at"),
    supabase.from("messages").select("id, sender_id, body, created_at").eq("offer_id", deal.offer_id).order("created_at"),
    supabase.from("profile_private").select("payout_method, payout_number, payout_name, phone").eq("id", deal.provider_id).maybeSingle(),
    supabase.from("reviews").select("id").eq("deal_id", id).eq("reviewer_id", user.id).maybeSingle(),
  ]);

  const receiptPaths = (payments ?? []).map((p: any) => p.receipt_path).filter((p: string) => !p.startsWith("seed/"));
  const { data: signed } = receiptPaths.length
    ? await supabase.storage.from("receipts").createSignedUrls(receiptPaths, 3600)
    : { data: [] };
  const receiptUrl = (path: string) => signed?.find((s) => s.path === path)?.signedUrl ?? undefined;

  const total = Number(deal.agreed_total);
  const cur: string = (deal.jobs as any)?.currency ?? "EGP";
  const confirmed = (payments ?? []).filter((p: any) => p.status === "confirmed").reduce((s: number, p: any) => s + Number(p.amount), 0);
  const pendingSum = (payments ?? []).filter((p: any) => p.status === "pending").reduce((s: number, p: any) => s + Number(p.amount), 0);
  const remaining = Math.max(0, total - confirmed - pendingSum);
  const depositPercent = deal.offers?.deposit_percent ?? 0;
  const depositAmount = Math.round((total * depositPercent) / 100);
  const hasConfirmedDeposit = (payments ?? []).some((p: any) => p.kind === "deposit" && p.status === "confirmed");
  const closed = deal.status === "completed" || deal.status === "cancelled";
  const stepIndex = STEPS.indexOf(deal.status === "revisions" ? "in_progress" : (deal.status as any));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-5 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href={`/jobs/${deal.jobs?.id}`} className="text-sm text-muted hover:text-ink">← الطلب</Link>
            <h1 className="mt-1 text-4xl md:text-5xl">{deal.jobs?.title}</h1>
            <div className="mt-3 flex items-center gap-3">
              <Avatar name={otherName} url={other?.avatar_url} className="h-10 w-10 text-lg" />
              <span>مع <Link href={`/u/${other?.id}`} className="font-bold text-brand">{otherName}</Link></span>
            </div>
          </div>
          <span className="rounded-full bg-accent px-4 py-2 font-bold text-accent-ink">{label(DEAL_STATUS, deal.status)}</span>
        </div>

        <ol className="grid grid-cols-4 gap-2" aria-label="مراحل الصفقة">
          {STEPS.map((s, i) => (
            <li key={s} className={`rounded-2xl px-3 py-3 text-center text-sm font-bold ${i <= stepIndex ? "bg-brand text-brand-ink" : "border border-line text-muted"}`}>
              {i + 1}. {label(DEAL_STATUS, s)}
            </li>
          ))}
        </ol>

        <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
          <div className="space-y-6">
            <Card className="space-y-4">
              <h2 className="text-3xl">الفلوس</h2>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl border border-line p-3"><span className="text-xs text-muted">المتفق عليه</span><b className="block font-display text-2xl font-normal">{money(total, cur)}</b></div>
                <div className="rounded-2xl bg-brand p-3 text-brand-ink"><span className="text-xs opacity-80">اتأكد وصوله</span><b className="block font-display text-2xl font-normal">{money(confirmed, cur)}</b></div>
                <div className="rounded-2xl border border-line p-3"><span className="text-xs text-muted">الباقي</span><b className="block font-display text-2xl font-normal">{money(Math.max(0, total - confirmed), cur)}</b></div>
              </div>
              {depositPercent > 0 && <p className="text-sm text-muted">متفقين على عربون {depositPercent}% = {money(depositAmount, cur)} قبل التصوير.</p>}

              {isClient && providerPrivate?.payout_number && !closed && (
                <div className="rounded-2xl border border-brand/50 p-4 text-sm leading-7">
                  <b className="block">حوّل على:</b>
                  {providerPrivate.payout_method} · <span dir="ltr" className="font-bold">{providerPrivate.payout_number}</span>
                  {providerPrivate.payout_name && <> · باسم {providerPrivate.payout_name}</>}
                  <p className="mt-1 text-xs text-muted">الدفع بيكون بينكم مباشرة. سجّل كل دفعة هنا بالوصل، و{otherName} يأكد الاستلام.</p>
                </div>
              )}

              {(payments ?? []).length > 0 && (
                <ul className="space-y-2">
                  {(payments as any[]).map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-3">
                      {receiptUrl(p.receipt_path) ? (
                        <a href={receiptUrl(p.receipt_path)} target="_blank" rel="noopener noreferrer">
                          <img src={receiptUrl(p.receipt_path)} alt="الوصل" className="h-14 w-14 rounded-xl object-cover" />
                        </a>
                      ) : (
                        <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-line text-xs text-muted">وصل</span>
                      )}
                      <div className="flex-1 text-sm">
                        <b>{KIND[p.kind]} · {money(p.amount, cur)}</b>
                        <span className="block text-muted">{p.method} · {new Date(p.created_at).toLocaleDateString("ar-EG")}</span>
                      </div>
                      {p.status === "pending" && isProvider ? (
                        <ActionForm action={answerPayment} className="flex flex-wrap gap-2">
                          <input type="hidden" name="payment_id" value={p.id} />
                          <input type="hidden" name="deal_id" value={deal.id} />
                          <SubmitButton name="answer" value="confirmed" confirm={`متأكد إن ${money(p.amount, cur)} وصلوك فعلًا؟`} className="rounded-full bg-brand px-4 py-2 text-sm font-bold text-brand-ink">استلمت</SubmitButton>
                          <SubmitButton name="answer" value="not_received" confirm="متأكد إن الدفعة دي موصلتكش؟" className="rounded-full border border-line px-4 py-2 text-sm">مستلمتش</SubmitButton>
                        </ActionForm>
                      ) : (
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${p.status === "confirmed" ? "bg-brand text-brand-ink" : p.status === "pending" ? "bg-accent text-accent-ink" : "bg-red-500/20 text-red-300"}`}>
                          {PAY_STATUS[p.status]}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {isClient && deal.status !== "cancelled" && remaining > 0 && (
                <div className="border-t border-line pt-4">
                  <h3 className="mb-3 font-bold">سجّل دفعة</h3>
                  <PaymentForm currency={cur} dealId={deal.id} userId={user.id} remaining={remaining} depositAmount={depositAmount} hasConfirmedDeposit={hasConfirmedDeposit} />
                </div>
              )}
            </Card>

            <Card className="space-y-4">
              <h2 className="text-3xl">الخطوة الجاية</h2>

              {isProvider && deal.status === "agreed" && (
                <div className="space-y-3">
                  {depositPercent > 0 && !hasConfirmedDeposit && <p className="text-sm text-muted">مستني العربون. أكّد استلامه الأول، وبعدين ابدأ.</p>}
                  <StatusButton dealId={deal.id} status="in_progress">بدأت الشغل</StatusButton>
                </div>
              )}

              {isProvider && (deal.status === "in_progress" || deal.status === "revisions") && (
                <ActionForm action={setDealStatus} className="space-y-3">
                  <input type="hidden" name="deal_id" value={deal.id} />
                  <input type="hidden" name="status" value="delivered" />
                  <label className="block space-y-2">
                    <span className="text-sm">لينك الملفات (Drive أو WeTransfer)</span>
                    <input name="link" type="url" dir="ltr" placeholder="https://" className={inputClass} />
                  </label>
                  <textarea name="note" rows={2} placeholder="ملاحظة للعميل (اختياري)" className={inputClass} />
                  <SubmitButton pendingText="جاري التسليم..." className="rounded-full bg-brand px-5 py-3 font-bold text-brand-ink">سلّمت الشغل</SubmitButton>
                </ActionForm>
              )}

              {isClient && deal.status === "delivered" && (
                <div className="space-y-3">
                  <p className="leading-7">{otherName} سلّم الشغل. اللينك في الشات. راجعه وقرّر.</p>
                  <div className="flex flex-wrap gap-2">
                    <StatusButton dealId={deal.id} status="completed" confirm="متأكد إن الشغل تمام؟ الصفقة هتتقفل ومش هينفع تطلب تعديلات بعد كده.">الشغل تمام، اقفل الصفقة</StatusButton>
                  </div>
                  <ActionForm action={setDealStatus} className="space-y-2">
                    <input type="hidden" name="deal_id" value={deal.id} />
                    <input type="hidden" name="status" value="revisions" />
                    <textarea name="note" rows={2} required placeholder="إيه التعديلات المطلوبة؟" className={inputClass} />
                    <SubmitButton className="rounded-full border border-line px-5 py-2.5">اطلب تعديلات</SubmitButton>
                  </ActionForm>
                  <p className="text-xs text-muted">متفقين على {deal.offers?.free_revisions ?? 0} تعديل مجاني.</p>
                </div>
              )}

              {isClient && ["agreed", "in_progress", "revisions"].includes(deal.status) && (
                <p className="text-sm text-muted">مستنيين {otherName} {deal.status === "agreed" ? "يبدأ الشغل" : "يسلّم الشغل"}. التسليم المتفق عليه {deal.offers?.delivery_date}.</p>
              )}
              {isProvider && deal.status === "delivered" && <p className="text-sm text-muted">مستنيين العميل يراجع التسليم.</p>}
              {deal.status === "disputed" && <p className="leading-7">فيه بلاغ مفتوح، والإدارة هتراجع الشات وسجل الدفعات وتتواصل معاكم.</p>}

              {deal.status === "completed" && (
                myReview ? <p className="text-muted">شكرًا، تقييمك اتسجل.</p> : <ReviewForm dealId={deal.id} otherName={otherName} />
              )}
              {deal.status === "cancelled" && <p className="text-muted">الصفقة دي اتلغت.</p>}

              {party && ["agreed", "in_progress"].includes(deal.status) && (
                <div className="border-t border-line pt-3">
                  <StatusButton dealId={deal.id} status="cancelled" tone="ghost" confirm="متأكد إنك عايز تلغي الصفقة؟ الإلغاء مينفعش يرجع.">إلغاء الصفقة</StatusButton>
                </div>
              )}
              {party && !closed && deal.status !== "disputed" && <DisputeForm dealId={deal.id} />}
              {!party && <p className="text-sm text-muted">إنت بتشوف الصفقة دي كإدارة، للقراية بس.</p>}
            </Card>

            <Card className="space-y-2 text-sm">
              <h2 className="text-2xl">تفاصيل الاتفاق</h2>
              <p className="leading-7">المطلوب: {deal.jobs?.deliverables}</p>
              <p className="text-muted">
                أساسي {deal.offers?.base_price} + مواصلات {deal.offers?.transport_fee} + سفر {deal.offers?.travel_fee}
                {Number(deal.offers?.usage_fee) > 0 && ` + إعلانات ${deal.offers?.usage_fee}`} = {money(total, cur)} · تسليم {deal.offers?.delivery_date}
              </p>
            </Card>
          </div>

          <Chat
            offerId={deal.offer_id}
            meId={user.id}
            names={{ [deal.client_id]: (deal.client as any)?.brand_name || (deal.client as any)?.full_name, [deal.provider_id]: (deal.provider as any)?.full_name }}
            initial={messages ?? []}
            closed={closed || !party}
          />
        </div>
      </main>
    </>
  );
}
