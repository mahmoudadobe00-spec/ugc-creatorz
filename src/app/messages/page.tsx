import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { Avatar } from "@/components/person";
import { OnlineDot, Presence } from "@/components/presence";
import { EmptyState } from "@/components/empty-state";

const PREVIEW: Record<string, string> = { offer: "📄 عرض جديد", accepted: "✅ العرض اتقبل", declined: "❌ العرض اترفض" };

const when = (iso: string) => {
  const d = new Date(iso);
  return Date.now() - d.getTime() < 864e5
    ? d.toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString("ar-EG", { day: "numeric", month: "short" });
};

export default async function MessagesPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/messages");
  const supabase = await createClient();

  const { data: convs } = await supabase
    .from("conversations")
    .select("id, user_a, user_b, a_read_at, b_read_at, last_message_at")
    .order("last_message_at", { ascending: false })
    .limit(100);
  const list = convs ?? [];
  const otherOf = (c: (typeof list)[number]) => (c.user_a === user.id ? c.user_b : c.user_a);

  const [{ data: people }, { data: recent }] = list.length
    ? await Promise.all([
        supabase.from("profiles").select("id, full_name, brand_name, avatar_url, last_seen_at").in("id", list.map(otherOf)),
        supabase
          .from("conversation_messages")
          .select("conversation_id, sender_id, kind, body, created_at")
          .in("conversation_id", list.map((c) => c.id))
          .order("created_at", { ascending: false })
          .limit(400),
      ])
    : [{ data: [] }, { data: [] }];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 px-5 pb-16">
        <h1 className="text-5xl">الرسايل</h1>
        {list.length === 0 && (
          <EmptyState
            title="مفيش محادثات لسه"
            text="افتح بروفايل أي صانع محتوى أو مصور أو براند، ودوس «ابدأ محادثة» أو «ابعت عرض»."
            href="/people"
            cta="تصفح صناع المحتوى"
          />
        )}
        <ul className="space-y-2">
          {list.map((c) => {
            const p = people?.find((x) => x.id === otherOf(c));
            const last = recent?.find((m) => m.conversation_id === c.id);
            const myRead = c.user_a === user.id ? c.a_read_at : c.b_read_at;
            const unread = !!last && last.sender_id !== user.id && Date.parse(c.last_message_at) > Date.parse(myRead);
            const name = p?.brand_name || p?.full_name || "حساب";
            return (
              <li key={c.id}>
                <Link
                  href={`/messages/${c.id}`}
                  className={`flex items-center gap-3 rounded-2xl border p-3 hover:border-brand ${unread ? "border-brand/60 bg-brand/10" : "border-line bg-card"}`}
                >
                  <span className="relative">
                    <Avatar name={name} url={p?.avatar_url} className="h-12 w-12 text-xl" />
                    <OnlineDot lastSeen={p?.last_seen_at} className="absolute -bottom-0.5 -left-0.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <b className="truncate">{name}</b>
                      <span className="shrink-0 text-xs text-muted">{last ? when(last.created_at) : ""}</span>
                    </span>
                    <span className={`block truncate text-sm ${unread ? "font-bold text-ink" : "text-muted"}`}>
                      {last ? `${last.sender_id === user.id ? "إنت: " : ""}${last.kind === "text" ? last.body : PREVIEW[last.kind]}` : <Presence lastSeen={p?.last_seen_at} />}
                    </span>
                  </span>
                  {unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand" aria-label="جديد" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
