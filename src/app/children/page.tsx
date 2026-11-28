/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { Avatar } from "@/components/person";
import { Card } from "@/components/ui";
import { ChildForm } from "./child-form";
import { deleteChild } from "./actions";
import { signChildPhotos } from "@/lib/child-photos";

export default async function ChildrenPage({ searchParams }: PageProps<"/children">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "guardian") redirect("/dashboard");

  const { edit, add } = await searchParams;
  const [{ data: kids }, { data: works }] = await Promise.all([
    supabase.from("children").select("*").eq("guardian_id", user.id).order("created_at"),
    supabase.from("portfolio_items").select("child_id, url").eq("owner_id", user.id).not("child_id", "is", null),
  ]);
  const children = (kids ?? []) as any[];
  const editing = typeof edit === "string" ? children.find((c) => c.id === edit) : undefined;
  const photos = await signChildPhotos(supabase, children.map((c) => c.avatar_url));
  const year = new Date().getFullYear();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-5 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-5xl">الأطفال</h1>
            <p className="mt-2 text-muted">بروفايلات الأطفال اللي إنت ولي أمرهم. بيظهروا للعملاء الموثّقين بس.</p>
          </div>
          {!editing && add !== "1" && (
            <Link href="/children?add=1" className="rounded-full bg-brand px-6 py-3 font-bold text-brand-ink">ضيف طفل</Link>
          )}
        </div>

        <Card className="space-y-2 text-sm leading-7">
          <b>قواعد مهمة</b>
          <p className="text-muted">• حضورك أثناء التصوير إجباري.  • مفيش شات مباشر مع الطفل، الكلام كله معاك.  • ممنوع أي محتوى مش مناسب لسن الطفل.</p>
        </Card>

        {(editing || add === "1") && (
          <ChildForm
            userId={user.id}
            child={editing}
            photoPreview={editing?.avatar_url ? photos[editing.avatar_url] : undefined}
            portfolio={editing ? (works ?? []).filter((w: any) => w.child_id === editing.id).map((w: any) => w.url) : []}
          />
        )}

        {!editing && add !== "1" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {children.length === 0 && <p className="text-muted">لسه مضفتش أطفال.</p>}
            {children.map((c) => (
              <Card key={c.id} className="space-y-3">
                <div className="flex items-center gap-3">
                  <Avatar name={c.display_name} url={c.avatar_url ? photos[c.avatar_url] : null} className="h-16 w-16 text-2xl" />
                  <div>
                    <b className="text-lg">{c.display_name}</b>
                    <p className="text-sm text-muted">{year - c.birth_year} سنين · {c.gender === "female" ? "بنت" : "ولد"}</p>
                  </div>
                </div>
                <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${c.verified ? "bg-brand text-brand-ink" : c.birth_cert_path ? "bg-accent text-accent-ink" : "border border-line text-muted"}`}>
                  {c.verified ? "موثّق" : c.birth_cert_path ? "مستني مراجعة الإدارة" : "ارفع شهادة الميلاد للتوثيق"}
                </span>
                <div className="flex gap-2">
                  <Link href={`/children?edit=${c.id}`} className="rounded-full border border-line px-4 py-2 text-sm hover:border-brand">عدّل</Link>
                  <form action={deleteChild}>
                    <input type="hidden" name="child_id" value={c.id} />
                    <button className="rounded-full px-4 py-2 text-sm text-red-300 hover:bg-red-500/10">امسح</button>
                  </form>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
