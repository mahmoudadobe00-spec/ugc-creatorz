import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { PersonCard } from "@/components/person";
import { EmptyState } from "@/components/empty-state";
import { LocationOptions } from "@/components/location-options";
import { DIALECT_GROUPS, NICHES, SPECIALISTS } from "@/lib/constants";
import { loadPeopleCards, searchPeople } from "@/lib/people";

const TITLES: Record<string, string> = {
  creator: "صناع المحتوى",
  photographer: "المصورين",
  ...Object.fromEntries(Object.entries(SPECIALISTS).map(([k, v]) => [k, v.title])),
  client: "البراندات",
};
type BrowseRole = string;
const SUBTITLES: Record<string, string> = {
  creator: "لاقي الوش المناسب لبراندك، وشوف أعماله قبل ما تكلمه",
  photographer: "مصورين بمعداتهم وأعمالهم، لو محتاج تصوير احترافي",
  ...Object.fromEntries(Object.entries(SPECIALISTS).map(([k, v]) => [k, v.subtitle])),
  client: "البراندات اللي بتنشر طلبات على المنصة",
};

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);
const select = "rounded-full border border-line bg-surface px-4 py-3 outline-none focus:border-brand";

export default async function PeoplePage({ searchParams }: PageProps<"/people">) {
  const sp = await searchParams;
  const role: BrowseRole = one(sp.role) && one(sp.role)! in TITLES ? (one(sp.role) as BrowseRole) : "creator";
  const filters = {
    role,
    governorate: one(sp.governorate),
    niche: one(sp.niche),
    gender: one(sp.gender),
    dialect: one(sp.dialect),
    verifiedOnly: one(sp.verified) === "1",
  };

  const q = one(sp.q)?.trim() ?? "";
  const supabase = await createClient();
  // A search shows its matches; with none, it still shows creators instead of an empty page.
  const found = q ? await searchPeople(supabase, q) : null;
  const people = found?.length ? found : await loadPeopleCards(supabase, q ? { role: "creator" } : filters);
  const noMatch = !!q && !found?.length;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-5xl md:text-6xl">{q ? `نتايج «${q}»` : TITLES[role]}</h1>
            <p className="mt-2 text-muted">{q ? (noMatch ? `مفيش نتايج لـ «${q}». دول صناع محتوى ممكن يناسبوك:` : `${people.length} نتيجة`) : SUBTITLES[role]}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TITLES) as BrowseRole[]).map((r) => (
              <Link
                key={r}
                href={`/people?role=${r}`}
                className={`rounded-full px-4 py-2 text-sm font-bold ${r === role ? "bg-brand text-brand-ink" : "border border-line"}`}
              >
                {TITLES[r]}
              </Link>
            ))}
          </div>
        </div>

        {!q && (
        <form className="mt-6 flex flex-wrap items-center gap-2 rounded-3xl border border-line bg-card p-3">
          <input type="hidden" name="role" value={role} />
          <select name="governorate" defaultValue={filters.governorate ?? ""} className={select} aria-label="المكان">
            <option value="">كل الأماكن</option>
            <LocationOptions />
          </select>
          {role === "creator" && (
            <>
              <select name="niche" defaultValue={filters.niche ?? ""} className={select} aria-label="المجال">
                <option value="">كل المجالات</option>
                {NICHES.map((n) => <option key={n}>{n}</option>)}
              </select>
              <select name="dialect" defaultValue={filters.dialect ?? ""} className={select} aria-label="اللهجة أو اللغة">
                <option value="">كل اللهجات واللغات</option>
                {DIALECT_GROUPS.map((g) => (
                  <optgroup key={g.label} label={g.label}>
                    {g.items.map((d) => <option key={d}>{d}</option>)}
                  </optgroup>
                ))}
              </select>
              <select name="gender" defaultValue={filters.gender ?? ""} className={select} aria-label="النوع">
                <option value="">الكل</option>
                <option value="female">أنثى</option>
                <option value="male">ذكر</option>
              </select>
            </>
          )}
          <label className="flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-brand-ink">
            <input type="checkbox" name="verified" value="1" defaultChecked={filters.verifiedOnly} className="sr-only" />
            موثّقين بس
          </label>
          <button className="mr-auto rounded-full bg-brand px-6 py-3 font-bold text-brand-ink">بحث</button>
        </form>
        )}

        {!q && <p className="mt-4 text-sm text-muted">{people.length} نتيجة</p>}
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {people.map((p) => <PersonCard key={p.id} p={p} />)}
        </div>
        {people.length === 0 &&
          (filters.governorate || filters.niche || filters.gender || filters.dialect || filters.verifiedOnly ? (
            <EmptyState className="mt-10" title="مفيش نتايج بالفلاتر دي" text="جرّب تشيل فلتر أو اتنين. ناس جديدة بتسجل كل يوم." href={`/people?role=${role}`} cta="شيل الفلاتر" />
          ) : (
            <EmptyState
              className="mt-10"
              title={role === "client" ? "كن أول براند هنا" : "المكان ده مستنيك"}
              text={
                role === "client"
                  ? "سجّل براندك وانشر طلبك، وصناع المحتوى والمصورين يبعتولك عروضهم."
                  : "سجّل دلوقتي وارفع شغلك، والبراندات هتشوفك هنا."
              }
              href={`/signup?role=${role}`}
              cta={role === "client" ? "سجّل براندك" : "ارفع شغلك"}
            />
          ))}
      </main>
    </>
  );
}
