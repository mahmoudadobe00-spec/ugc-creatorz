"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const KEY = "ugc_prompt_closed";
const HIDE_DAYS = 3;
const SKIP = ["/login", "/signup", "/auth", "/forgot-password", "/reset-password", "/terms", "/privacy"];

const perks = [
  { icon: "🎬", title: "ارفع شغلك", text: "حط أحسن فيديوهاتك وصورك في بروفايلك، والبراندات تشوفها قبل ما تكلمك." },
  { icon: "⭐", title: "اظهر ضمن المميزين", text: "الحسابات الموثقة اللي عندها أعمال بتظهر في قايمة صناع المحتوى المميزين على الصفحة الرئيسية." },
  { icon: "📈", title: "عروض أكتر", text: "البراندات بتدوّر بالمحافظة والمجال واللهجة. كل ما بروفايلك يكمل، تظهرلهم أكتر." },
  { icon: "💸", title: "مجاني و0% عمولة", text: "فلوسك كلها ليك، والدفع بينك وبين العميل على طول." },
];

// Invites visitors who aren't signed in to join. Shows once after a short while, then stays hidden for a few days after closing.
export function SignupPrompt() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (SKIP.some((p) => pathname.startsWith(p))) return;
    try {
      const closed = Number(localStorage.getItem(KEY) ?? 0);
      if (Date.now() - closed < HIDE_DAYS * 864e5) return;
    } catch {}

    let cancelled = false;
    const timer = setTimeout(async () => {
      const { data } = await createClient().auth.getSession();
      if (!cancelled && !data.session) setOpen(true);
    }, 12000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    setOpen(false);
    try {
      localStorage.setItem(KEY, String(Date.now()));
    } catch {}
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signup-prompt-title"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[2rem] border border-line bg-surface p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={close}
          aria-label="اقفل"
          className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-xl text-muted hover:bg-card hover:text-ink"
        >
          ×
        </button>
        <span className="inline-block -rotate-2 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-ink">التسجيل مجاني</span>
        <h2 id="signup-prompt-title" className="mt-3 text-4xl leading-tight">
          شغلك يستاهل <span className="text-brand">يتشاف</span>
        </h2>
        <p className="mt-2 text-muted">انضم لصناع المحتوى والمصورين اللي البراندات بتدوّر عليهم في مصر.</p>
        <ul className="mt-5 space-y-3">
          {perks.map((p) => (
            <li key={p.title} className="flex gap-3 rounded-2xl bg-card p-3">
              <span className="text-2xl" aria-hidden>{p.icon}</span>
              <span>
                <b className="block">{p.title}</b>
                <span className="text-sm leading-6 text-muted">{p.text}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/signup?role=creator" onClick={close} className="flex-1 rounded-full bg-brand px-6 py-3.5 text-center font-bold text-brand-ink hover:brightness-110">
            ارفع شغلك دلوقتي
          </Link>
          <Link href="/signup?role=client" onClick={close} className="rounded-full border border-line px-6 py-3.5 text-center font-bold hover:border-brand">
            أنا براند
          </Link>
        </div>
        <p className="mt-4 text-center text-xs text-muted">
          عندك حساب؟ <Link href="/login" onClick={close} className="font-bold text-brand">ادخل</Link>
        </p>
      </div>
    </div>
  );
}
