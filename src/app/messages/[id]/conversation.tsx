"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CURRENCIES, money } from "@/lib/constants";
import { inputClass } from "@/components/ui";

export type DmMessage = { id: string; sender_id: string; kind: string; body: string | null; offer_id: string | null; created_at: string };
export type DirectOffer = {
  id: string;
  sender_id: string;
  title: string;
  details: string | null;
  price: number;
  currency: string;
  delivery_date: string;
  status: "pending" | "accepted" | "declined" | "replaced" | "withdrawn";
  deal_id: string | null;
};

const time = (iso: string) => new Date(iso).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const day = (d: string) => new Date(d).toLocaleDateString("ar-EG", { day: "numeric", month: "long" });
const today = () => new Date().toISOString().slice(0, 10);

const STATUS: Record<DirectOffer["status"], { text: string; cls: string }> = {
  pending: { text: "مستني الرد", cls: "bg-accent text-accent-ink" },
  accepted: { text: "اتقبل ✓", cls: "bg-brand text-brand-ink" },
  declined: { text: "اترفض", cls: "bg-red-500/20 text-red-300" },
  replaced: { text: "اتبعت عرض أحدث", cls: "bg-line text-muted" },
  withdrawn: { text: "اتسحب", cls: "bg-line text-muted" },
};

const ERRORS: [RegExp, string][] = [
  [/delivery date/, "معاد التسليم لازم يكون النهارده أو بعد كده."],
  [/no longer open/, "العرض ده اتقفل خلاص."],
  [/banned/, "الحساب ده موقوف."],
  [/offers are between/, "العروض بتبقى بين براند وصانع محتوى أو مصور."],
];
const errorText = (msg?: string) => ERRORS.find(([re]) => re.test(msg ?? ""))?.[1] ?? "حصلت مشكلة. جرّب تاني.";

type Draft = { title: string; details: string; price: string; currency: string; delivery: string };

function OfferForm({ initial, onSend, onCancel }: { initial: Draft; onSend: (d: Draft) => Promise<string | null>; onCancel: () => void }) {
  const [d, setD] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value });

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError((await onSend(d)) ?? "");
        setBusy(false);
      }}
      className="space-y-3 border-t border-line bg-surface p-4"
    >
      <b className="block">عرض جديد</b>
      <input value={d.title} onChange={set("title")} required minLength={3} maxLength={120} placeholder="الشغل إيه؟ مثلًا: 3 فيديوهات ريفيو لمنتج عناية" className={inputClass} />
      <textarea value={d.details} onChange={set("details")} maxLength={2000} rows={3} placeholder="التفاصيل: المدة، عدد التعديلات، حقوق الاستخدام…" className={inputClass} />
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1 text-sm">
          <span className="text-muted">السعر</span>
          <input type="number" min={1} step="any" value={d.price} onChange={set("price")} required className={inputClass} />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-muted">العملة</span>
          <select value={d.currency} onChange={set("currency")} className={inputClass}>
            {Object.entries(CURRENCIES).map(([code, c]) => <option key={code} value={code}>{c.name}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-muted">معاد التسليم</span>
          <input type="date" min={today()} value={d.delivery} onChange={set("delivery")} required className={inputClass} />
        </label>
      </div>
      {error && <p className="text-sm text-red-300">{error}</p>}
      <div className="flex gap-2">
        <button disabled={busy} className="rounded-full bg-brand px-6 py-2.5 font-bold text-brand-ink disabled:opacity-60">{busy ? "بيتبعت..." : "ابعت العرض"}</button>
        <button type="button" onClick={onCancel} className="rounded-full border border-line px-5 py-2.5">إلغاء</button>
      </div>
    </form>
  );
}

export function Conversation({
  conversationId, meId, names, initialMessages, initialOffers, canOffer, openOfferForm, defaultCurrency,
}: {
  conversationId: string;
  meId: string;
  names: Record<string, string>;
  initialMessages: DmMessage[];
  initialOffers: DirectOffer[];
  canOffer: boolean;
  openOfferForm: boolean;
  defaultCurrency: string;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages);
  const [offers, setOffers] = useState(() => Object.fromEntries(initialOffers.map((o) => [o.id, o])));
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [busyOffer, setBusyOffer] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Draft | null>(
    openOfferForm ? { title: "", details: "", price: "", currency: defaultCurrency, delivery: "" } : null,
  );
  const bottom = useRef<HTMLDivElement>(null);

  // Live: new messages and offer changes from either side.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`dm-${conversationId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "conversation_messages", filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const m = payload.new as DmMessage;
          setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]));
          if (m.sender_id !== meId) supabase.rpc("read_conversation", { conv: conversationId });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "direct_offers", filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          const o = payload.new as DirectOffer;
          if (o?.id) setOffers((all) => ({ ...all, [o.id]: o }));
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, meId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, form]);

  // Pull an offer fresh, for when the live update is slower than our own action.
  async function refreshOffers() {
    const { data } = await createClient().from("direct_offers").select("*").eq("conversation_id", conversationId);
    if (data) setOffers(Object.fromEntries((data as DirectOffer[]).map((o) => [o.id, o])));
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    setError("");
    const { data, error: err } = await createClient()
      .from("conversation_messages")
      .insert({ conversation_id: conversationId, sender_id: meId, body })
      .select("id, sender_id, kind, body, offer_id, created_at")
      .single();
    setSending(false);
    if (err || !data) return setError("الرسالة متبعتتش. جرّب تاني.");
    setDraft("");
    setMessages((list) => (list.some((x) => x.id === data.id) ? list : [...list, data as DmMessage]));
  }

  async function sendOffer(d: Draft) {
    const { error: err } = await createClient().rpc("send_direct_offer", {
      conv: conversationId,
      p_title: d.title,
      p_details: d.details,
      p_price: Number(d.price),
      p_currency: d.currency,
      p_delivery: d.delivery,
    });
    if (err) return errorText(err.message);
    setForm(null);
    await refreshOffers();
    return null;
  }

  async function respond(offerId: string, decision: "accept" | "decline" | "withdraw") {
    if (decision === "accept" && !confirm("متأكد؟ لما تقبل العرض هتتعمل صفقة بالسعر ومعاد التسليم ده.")) return;
    setBusyOffer(offerId);
    setError("");
    const { data: dealId, error: err } = await createClient().rpc("respond_direct_offer", { p_offer: offerId, decision });
    setBusyOffer(null);
    if (err) return setError(errorText(err.message));
    if (decision === "accept" && dealId) return router.push(`/deals/${dealId}`);
    await refreshOffers();
  }

  function OfferCard({ o }: { o: DirectOffer }) {
    const mine = o.sender_id === meId;
    const s = STATUS[o.status];
    return (
      <div className={`w-full max-w-md rounded-2xl border-2 p-4 ${o.status === "pending" ? "border-accent" : "border-line"} bg-card`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted">📄 عرض من {names[o.sender_id]}</span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${s.cls}`}>{s.text}</span>
        </div>
        <b className="mt-2 block text-lg">{o.title}</b>
        {o.details && <p className="mt-1 whitespace-pre-line text-sm leading-6 text-muted">{o.details}</p>}
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <span>السعر: <b className="font-display text-2xl font-normal text-brand">{money(o.price, o.currency)}</b></span>
          <span className="self-end">التسليم: <b>{day(o.delivery_date)}</b></span>
        </div>
        {o.status === "pending" && !mine && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button disabled={busyOffer === o.id} onClick={() => respond(o.id, "accept")} className="rounded-full bg-brand px-5 py-2 font-bold text-brand-ink disabled:opacity-60">اقبل واعمل صفقة</button>
            <button
              disabled={busyOffer === o.id}
              onClick={() => setForm({ title: o.title, details: o.details ?? "", price: String(o.price), currency: o.currency, delivery: o.delivery_date })}
              className="rounded-full border border-line px-5 py-2 hover:border-brand"
            >
              اعرض سعر تاني
            </button>
            <button disabled={busyOffer === o.id} onClick={() => respond(o.id, "decline")} className="rounded-full px-4 py-2 text-red-300 hover:bg-red-500/10">ارفض</button>
          </div>
        )}
        {o.status === "pending" && mine && (
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-xs text-muted">مستنيين رد {Object.values(names).find((n) => n !== "إنت")}</span>
            <button disabled={busyOffer === o.id} onClick={() => respond(o.id, "withdraw")} className="rounded-full border border-line px-4 py-1.5 text-sm">اسحب العرض</button>
          </div>
        )}
        {o.status === "accepted" && o.deal_id && (
          <Link href={`/deals/${o.deal_id}`} className="mt-4 inline-block rounded-full bg-brand px-5 py-2 font-bold text-brand-ink">افتح الصفقة ←</Link>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-[70vh] min-h-[480px] flex-col overflow-hidden rounded-3xl border border-line bg-card">
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && (
          <p className="py-10 text-center text-sm leading-7 text-muted">
            ابدأ الكلام{canOffer ? "، أو ابعت عرض بسعرك ومعاد التسليم" : ""}.
            <br />
            الأرقام واللينكات بتتخفي لحد ما تتفقوا على صفقة، عشان حق الطرفين.
          </p>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === meId;
          if (m.kind === "offer" && m.offer_id && offers[m.offer_id]) {
            return (
              <div key={m.id} className={`flex flex-col ${mine ? "items-start" : "items-end"}`}>
                <OfferCard o={offers[m.offer_id]} />
                <span className="mt-1 text-xs text-muted">{time(m.created_at)}</span>
              </div>
            );
          }
          if (m.kind === "accepted" || m.kind === "declined") {
            return (
              <p key={m.id} className="text-center text-xs text-muted">
                {m.kind === "accepted" ? "✅" : "❌"} {names[m.sender_id]} {m.kind === "accepted" ? "قبل العرض واتعملت صفقة" : "رفض العرض"} · {time(m.created_at)}
              </p>
            );
          }
          return (
            <div key={m.id} className={`flex flex-col ${mine ? "items-start" : "items-end"}`}>
              <div className={`max-w-[85%] whitespace-pre-line break-words rounded-2xl px-4 py-2.5 leading-7 ${mine ? "rounded-tr-sm bg-brand text-brand-ink" : "rounded-tl-sm bg-line"}`}>
                {m.body}
              </div>
              <span className="mt-1 text-xs text-muted">{time(m.created_at)}</span>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      {form ? (
        <OfferForm initial={form} onSend={sendOffer} onCancel={() => setForm(null)} />
      ) : (
        <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
          {canOffer && (
            <button
              type="button"
              onClick={() => setForm({ title: "", details: "", price: "", currency: defaultCurrency, delivery: "" })}
              className="shrink-0 rounded-full bg-accent px-4 font-bold text-accent-ink"
            >
              + عرض
            </button>
          )}
          <label className="sr-only" htmlFor="dm-input">رسالة</label>
          <input
            id="dm-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={2000}
            placeholder="اكتب رسالة..."
            className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-3 outline-none focus:border-brand"
          />
          <button disabled={sending || !draft.trim()} className="shrink-0 rounded-full bg-brand px-5 font-bold text-brand-ink disabled:opacity-50">ابعت</button>
        </form>
      )}
      {error && <p className="px-4 pb-3 text-sm text-red-300">{error}</p>}
    </div>
  );
}
