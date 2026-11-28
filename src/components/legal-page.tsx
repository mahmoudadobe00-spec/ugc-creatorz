import { SiteHeader } from "@/components/site-header";

export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: { h: string; p: string[] }[] }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16">
        <h1 className="text-5xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">آخر تحديث: {updated}</p>
        <p className="mt-4 rounded-2xl border border-accent/50 bg-accent/10 p-4 text-sm leading-7">
          مسودة أولية. لازم تتراجع مع محامي قبل الإطلاق، خصوصًا الأجزاء الخاصة بالأطفال وحقوق الاستخدام.
        </p>
        <div className="mt-8 space-y-8">
          {sections.map((s) => (
            <section key={s.h} className="space-y-3">
              <h2 className="text-3xl">{s.h}</h2>
              {s.p.map((line) => (
                <p key={line} className="leading-8 text-muted">{line}</p>
              ))}
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
