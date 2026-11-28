"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type ChatMessage = { id: string; sender_id: string; body: string | null; created_at: string };

const time = (iso: string) =>
  new Date(iso).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

const linkify = (text: string) =>
  text.split(/(https?:\/\/\S+)/g).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline">
        {part}
      </a>
    ) : (
      part
    ),
  );

// Live chat for one deal: new messages arrive instantly for both sides.
export function Chat({
  offerId, meId, names, initial, closed,
}: {
  offerId: string;
  meId: string;
  names: Record<string, string>;
  initial: ChatMessage[];
  closed: boolean;
}) {
  const [messages, setMessages] = useState(initial);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`chat-${offerId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `offer_id=eq.${offerId}` },
        (payload) => {
          const m = payload.new as ChatMessage;
          setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]));
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [offerId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    setError("");
    const supabase = createClient();
    const { data, error: err } = await supabase
      .from("messages")
      .insert({ offer_id: offerId, sender_id: meId, body })
      .select("id, sender_id, body, created_at")
      .single();
    setSending(false);
    if (err || !data) return setError("الرسالة متبعتتش. جرّب تاني.");
    setDraft("");
    setMessages((list) => (list.some((x) => x.id === data.id) ? list : [...list, data]));
  }

  return (
    <div className="flex h-[560px] flex-col overflow-hidden rounded-3xl border border-line bg-card">
      <div className="border-b border-line px-5 py-4">
        <h2 className="text-2xl">الشات</h2>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && <p className="text-center text-sm text-muted">لسه مفيش رسايل. ابدأ الكلام.</p>}
        {messages.map((m) => {
          const mine = m.sender_id === meId;
          return (
            <div key={m.id} className={`flex flex-col ${mine ? "items-start" : "items-end"}`}>
              <div
                className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 leading-7 ${
                  mine ? "rounded-tr-sm bg-brand text-brand-ink" : "rounded-tl-sm bg-line"
                }`}
              >
                {linkify(m.body ?? "")}
              </div>
              <span className="mt-1 text-xs text-muted">
                {mine ? "إنت" : names[m.sender_id] ?? ""} · {time(m.created_at)}
              </span>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      {closed ? (
        <p className="border-t border-line p-4 text-center text-sm text-muted">الصفقة اتقفلت، والشات للقراية بس.</p>
      ) : (
        <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
          <label className="sr-only" htmlFor="chat-input">رسالة</label>
          <input
            id="chat-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="اكتب رسالة..."
            className="flex-1 rounded-full border border-line bg-surface px-4 py-3 outline-none focus:border-brand"
          />
          <button disabled={sending || !draft.trim()} className="rounded-full bg-brand px-5 font-bold text-brand-ink disabled:opacity-50">
            ابعت
          </button>
        </form>
      )}
      {error && <p className="px-4 pb-3 text-sm text-red-300">{error}</p>}
    </div>
  );
}
