import Link from "next/link";

const roles = [
  {
    title: "عميل أو براند",
    text: "انشر طلبك بالمواصفات والميزانية، واستقبل عروض وقارن البروفايلات قبل ما تختار.",
    cta: "انشر طلب",
    href: "/signup?role=client",
  },
  {
    title: "صانع محتوى UGC",
    text: "اعمل بروفايل بأعمالك وأسعارك والمحافظات اللي بتقبل تسافر لها، وقدّم على الطلبات.",
    cta: "سجّل كصانع محتوى",
    href: "/signup?role=creator",
  },
  {
    title: "مصور",
    text: "اعرض معداتك وخبرتك وأعمالك، وقدّم على الطلبات اللي محتاجة مصور.",
    cta: "سجّل كمصور",
    href: "/signup?role=photographer",
  },
];

const steps = [
  "العميل ينشر طلب أو يبعت دعوة مباشرة",
  "صناع المحتوى والمصورين يقدّموا عروض بالحسبة كاملة",
  "العميل يراجع البروفايلات والأعمال ويقبل العرض المناسب",
  "الدفع بيكون بينكم مباشرة، والمنصة بتسجل كل دفعة وتأكيد استلامها",
  "التسليم والتقييم من الطرفين",
];

export default function Home() {
  return (
    <main className="flex-1">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <span className="text-xl font-bold">
          UGC <span className="text-brand">Creatorz</span>
        </span>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/login" className="px-3 py-2 text-muted hover:text-ink">
            دخول
          </Link>
          <Link href="/signup" className="rounded-lg bg-brand px-4 py-2 font-medium text-brand-ink">
            حساب جديد
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-5xl px-6 pb-16 pt-10 text-center sm:pt-20">
        <span className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-ink">
          في كل محافظات مصر
        </span>
        <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
          لاقي صانع المحتوى المناسب لبراندك في دقايق
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-muted">
          انشر طلبك، واستقبل عروض من صناع محتوى UGC ومصورين، وشوف أعمالهم وتقييماتهم قبل ما تختار.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/signup?role=client" className="rounded-xl bg-brand px-6 py-3 font-medium text-brand-ink">
            انشر طلبك
          </Link>
          <Link href="/signup?role=creator" className="rounded-xl border border-line bg-card px-6 py-3 font-medium">
            أنا صانع محتوى
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-6 pb-16 sm:grid-cols-3">
        {roles.map((r) => (
          <div key={r.title} className="flex flex-col rounded-2xl border border-line bg-card p-6">
            <h2 className="text-lg font-bold">{r.title}</h2>
            <p className="mt-2 flex-1 leading-7 text-muted">{r.text}</p>
            <Link href={r.href} className="mt-5 font-medium text-brand">
              {r.cta} ←
            </Link>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-3xl px-6 pb-24">
        <h2 className="text-center text-2xl font-bold">الصفقة بتمشي إزاي</h2>
        <ol className="mt-8 space-y-3">
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-4 rounded-xl border border-line bg-card p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-brand-ink">
                {i + 1}
              </span>
              <span className="leading-7">{s}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
