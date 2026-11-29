import Link from "next/link";

// What an empty list says while the site is new: an invitation to be first, not a dead end.
export function EmptyState({ title, text, href, cta, className = "" }: { title: string; text: string; href: string; cta: string; className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-3 rounded-[2rem] border-2 border-dashed border-line px-6 py-10 text-center ${className}`}>
      <b className="font-display text-3xl font-normal">{title}</b>
      <p className="max-w-md leading-7 text-muted">{text}</p>
      <Link href={href} className="mt-1 rounded-full bg-brand px-6 py-3 font-bold text-brand-ink hover:brightness-110">{cta}</Link>
    </div>
  );
}
