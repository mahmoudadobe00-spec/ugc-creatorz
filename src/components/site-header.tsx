import Link from "next/link";
import { createClient, currentUser } from "@/lib/supabase/server";
import { logout } from "@/app/auth/actions";
import { ThemeToggle } from "@/components/theme-toggle";
import { Bell } from "@/components/bell";

const navLink = "hidden px-3 py-2 text-muted hover:text-ink md:inline";

export async function SiteHeader() {
  const supabase = await createClient();
  const user = await currentUser();

  const [{ data: me }, { count: unread }] = user
    ? await Promise.all([
        supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
      ])
    : [{ data: null }, { count: 0 }];

  return (
    <header className="mx-auto w-full max-w-6xl px-5 py-5">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="font-display text-2xl md:text-3xl">
          UGC <span className="text-brand">CREATORZ</span>
        </Link>
        <nav className="flex items-center gap-1.5 text-sm">
          <Link href="/jobs" className={navLink}>الطلبات</Link>
          <Link href="/people" className={navLink}>صناع المحتوى</Link>
          <Link href="/people?role=photographer" className={navLink}>المصورين</Link>
          <Link href="/people?role=scriptwriter" className={navLink}>كتّاب ومونتيرين</Link>
          <Link href="/people?role=client" className={navLink}>البراندات</Link>
          {me?.role === "admin" && <Link href="/admin" className="px-3 py-2 font-bold text-brand">الإدارة</Link>}
          <ThemeToggle />
          {user ? (
            <>
              <Bell key={unread ?? 0} userId={user.id} initialUnread={unread ?? 0} />
              <Link href="/messages" className={navLink}>الرسايل</Link>
              <Link href={`/u/${user.id}`} className={navLink}>بروفايلي</Link>
              <Link href="/dashboard" className="hidden rounded-full bg-brand px-5 py-2.5 font-bold text-brand-ink md:inline">لوحتي</Link>
              <form action={logout}>
                <button className="rounded-full border border-line px-4 py-2.5 text-muted hover:text-ink">خروج</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="px-3 py-2 text-muted hover:text-ink">دخول</Link>
              <Link href="/signup" className="rounded-full bg-brand px-5 py-2.5 font-bold text-brand-ink">ابدأ ببلاش</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
