import { Suspense } from "react";
import Link from "next/link";
import { createClient, currentUser } from "@/lib/supabase/server";
import { isProviderRole } from "@/lib/constants";
import { Bell } from "@/components/bell";
import { Logo } from "@/components/logo";
import { AccountMenu, BrowseMenu, SearchBox, SearchBoxFallback } from "@/components/header-menus";

const iconLink = "relative flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted hover:text-ink";
const mainButton = "whitespace-nowrap rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink hover:brightness-110";

function Search({ id, className }: { id: string; className: string }) {
  return (
    <Suspense fallback={<SearchBoxFallback id={id} className={className} />}>
      <SearchBox id={id} className={className} />
    </Suspense>
  );
}

export async function SiteHeader() {
  const supabase = await createClient();
  const user = await currentUser();

  const [{ data: me }, { count: unread }, { data: convs }] = user
    ? await Promise.all([
        supabase.from("profiles").select("role, full_name, brand_name, avatar_url").eq("id", user.id).maybeSingle(),
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
        supabase.from("conversations").select("user_a, a_read_at, b_read_at, last_message_at").order("last_message_at", { ascending: false }).limit(100),
      ])
    : [{ data: null }, { count: 0 }, { data: null }];

  // A conversation is unread when its last message came after I last opened it.
  const hasUnreadMessages = (convs ?? []).some((c) => {
    const myRead = c.user_a === user?.id ? c.a_read_at : c.b_read_at;
    return !!c.last_message_at && (!myRead || Date.parse(c.last_message_at) > Date.parse(myRead));
  });

  // Brands post requests; creators and other providers look for work.
  const main = !user
    ? { href: "/signup?role=client", text: "انشر طلبك ببلاش" }
    : isProviderRole(me?.role) || me?.role === "guardian"
      ? { href: "/jobs", text: "دوّر على شغل" }
      : { href: "/jobs/new", text: "انشر طلب" };
  const name = me?.brand_name || me?.full_name || "حسابي";

  const account = user ? (
    <>
      <Bell key={unread ?? 0} userId={user.id} initialUnread={unread ?? 0} />
      <Link href="/messages" aria-label={hasUnreadMessages ? "الرسايل، فيه رسايل جديدة" : "الرسايل"} className={`${iconLink} hidden md:flex`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 5h16v11H8l-4 4z" />
        </svg>
        {hasUnreadMessages && <span className="absolute -left-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-surface bg-brand" />}
      </Link>
      <Link href={main.href} className={`${mainButton} hidden md:inline-block`}>{main.text}</Link>
      <AccountMenu userId={user.id} name={name} avatarUrl={me?.avatar_url ?? null} isAdmin={me?.role === "admin"} />
    </>
  ) : (
    <>
      <Link href="/login" className="whitespace-nowrap px-3 py-2 text-sm font-medium text-muted hover:text-ink">دخول</Link>
      <Link href={main.href} className={`${mainButton} hidden sm:inline-block`}>{main.text}</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-5 py-3">
        <Link href="/" aria-label="UGC Creatorz، الصفحة الرئيسية">
          <Logo />
        </Link>
        <Search id="site-search" className="mx-2 hidden max-w-xl flex-1 md:flex" />
        <div className="hidden md:block">
          <BrowseMenu />
        </div>
        <nav aria-label="حسابي" className="ms-auto flex items-center gap-2 md:ms-0">
          {account}
        </nav>
      </div>
      <div className="px-5 pb-3 md:hidden">
        <Search id="site-search-mobile" className="w-full" />
      </div>
    </header>
  );
}
