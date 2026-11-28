import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/auth/actions";

export async function SiteHeader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
      <Link href="/" className="text-xl font-bold">
        UGC <span className="text-brand">Creatorz</span>
      </Link>
      <nav className="flex items-center gap-3 text-sm">
        {user ? (
          <>
            <Link href={`/u/${user.id}`} className="px-3 py-2 text-muted hover:text-ink">
              بروفايلي
            </Link>
            <Link href="/profile/edit" className="px-3 py-2 text-muted hover:text-ink">
              تعديل البيانات
            </Link>
            <form action={logout}>
              <button className="rounded-lg border border-line bg-card px-4 py-2">خروج</button>
            </form>
          </>
        ) : (
          <>
            <Link href="/login" className="px-3 py-2 text-muted hover:text-ink">
              دخول
            </Link>
            <Link href="/signup" className="rounded-lg bg-brand px-4 py-2 font-medium text-brand-ink">
              حساب جديد
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
