import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { describe } from "@/lib/notifications";

async function markAllRead() {
  "use server";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  revalidatePath("/", "layout");
}

export default async function NotificationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase
    .from("notifications")
    .select("id, type, payload, read_at, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);
  const items = data ?? [];
  const unread = items.filter((n) => !n.read_at).length;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 px-5 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-5xl">الإشعارات</h1>
          {unread > 0 && (
            <form action={markAllRead}>
              <button className="rounded-full border border-line px-4 py-2 text-sm hover:border-brand">علّم الكل كمقروء</button>
            </form>
          )}
        </div>
        {items.length === 0 && <p className="text-muted">مفيش إشعارات لسه.</p>}
        <ul className="space-y-2">
          {items.map((n) => {
            const d = describe(n.type, n.payload ?? {});
            return (
              <li key={n.id}>
                <Link
                  href={d.href}
                  className={`flex items-center gap-3 rounded-2xl border p-4 hover:border-brand ${n.read_at ? "border-line bg-card" : "border-brand/60 bg-brand/10"}`}
                >
                  {!n.read_at && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand" aria-label="جديد" />}
                  <span className="flex-1 leading-7">{d.text}</span>
                  <span className="shrink-0 text-xs text-muted">
                    {new Date(n.created_at).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
