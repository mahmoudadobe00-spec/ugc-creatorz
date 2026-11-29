import Link from "next/link";

const points = [
  {
    icon: "🚀",
    title: "إحنا لسه في البداية",
    text: "الموقع في فترة الانطلاق والتجربة، وبنطوّره كل يوم من ملاحظاتكم. لو قابلتك أي مشكلة، قولّنا ونصلّحها بسرعة.",
  },
  {
    icon: "📣",
    title: "متقلقش لو الموقع لسه هادي",
    text: "بنجهّز حملة إعلانية لضم البراندات وصناع المحتوى والمصورين من كل محافظات مصر، عشان نبني مجتمع متعاون الكل فيه كسبان.",
  },
  {
    icon: "🛡️",
    title: "حقك محفوظ",
    text: "كل اتفاق ودفعة بيتسجلوا في الموقع، والدفعة بتتأكد من اللي استلمها، والتقييم من الطرفين، وأي بلاغ بيتراجع من الإدارة.",
  },
  {
    icon: "⏳",
    title: "التأخير وارد في الأول",
    text: "لسه مش كل الناس دخلت، فممكن العروض أو الطلبات تاخد شوية وقت. كمّل بروفايلك دلوقتي عشان تكون من أول اللي بيظهروا لما الحملة تبدأ.",
  },
];

// The launch-phase message: shown once after signing in, and kept at /launch.
export function LaunchMessage({ onDone }: { onDone?: () => void }) {
  return (
    <div className="space-y-5">
      <div>
        <span className="inline-block -rotate-2 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-ink">رسالة مهمة</span>
        <h2 className="mt-3 text-4xl leading-tight">
          أهلًا بيك في <span className="text-brand">UGC Creatorz</span>
        </h2>
        <p className="mt-2 leading-7 text-muted">شكرًا إنك من أول الناس اللي انضمت. قبل ما تبدأ، حابين نكون صريحين معاك:</p>
      </div>
      <ul className="space-y-3">
        {points.map((p) => (
          <li key={p.title} className="flex gap-3 rounded-2xl bg-card p-4">
            <span className="text-2xl" aria-hidden>{p.icon}</span>
            <span>
              <b className="block">{p.title}</b>
              <span className="text-sm leading-6 text-muted">{p.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Link href="/profile/edit" onClick={onDone} className="flex-1 rounded-full bg-brand px-6 py-3.5 text-center font-bold text-brand-ink hover:brightness-110">
          كمّل بروفايلك
        </Link>
        {onDone && (
          <button type="button" onClick={onDone} className="rounded-full border border-line px-6 py-3.5 font-bold hover:border-brand">
            تمام، فهمت
          </button>
        )}
      </div>
      <p className="text-center text-xs text-muted">
        لأي مشكلة أو اقتراح: <span dir="ltr" className="font-bold">01015008841</span>
      </p>
    </div>
  );
}
