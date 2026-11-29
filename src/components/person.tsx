/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { money } from "@/lib/constants";
import { isOnline } from "@/lib/presence";

const isPhoto = (u: string | null | undefined): u is string => !!u && u.startsWith("https://");

export function Avatar({ name, url, className = "h-12 w-12 text-xl" }: { name: string; url?: string | null; className?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-line font-display text-brand ${className}`}>
      {isPhoto(url) ? <img src={url} alt="" className="h-full w-full object-cover" /> : name.trim().charAt(0)}
    </span>
  );
}

export function VerifiedBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-lg bg-brand px-2 py-1 text-xs font-bold text-brand-ink ${className}`}>
      موثّق
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
    </span>
  );
}

export function Star({ className = "" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className={`text-brand ${className}`} aria-hidden="true">
      <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
    </svg>
  );
}

export type CardPerson = {
  id: string;
  name: string;
  avatarUrl?: string | null;
  verified: boolean;
  meta: string;
  tags: string[];
  startingPrice?: number | null;
  currency?: string | null;
  rating?: string | null;
  works?: number;
  lastSeen?: string | null;
};

// The big photo card used on the home and browse pages.
export function PersonCard({ p }: { p: CardPerson }) {
  return (
    <Link
      href={`/u/${p.id}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-card transition hover:-translate-y-1 hover:border-brand"
    >
      <div className="relative flex h-64 items-center justify-center bg-line font-display text-8xl text-brand">
        {isPhoto(p.avatarUrl) ? (
          <img src={p.avatarUrl} alt="" className="h-full w-full object-cover transition group-hover:scale-105" />
        ) : (
          p.name.trim().charAt(0)
        )}
        {p.verified && <VerifiedBadge className="absolute right-3 top-3" />}
        {isOnline(p.lastSeen) && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-xs font-bold text-white">
            <span className="h-2 w-2 rounded-full bg-green-500" aria-hidden />
            متصل الآن
          </span>
        )}
        {!!p.works && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-xs text-white">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>
            {p.works} أعمال
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <b className="text-lg">{p.name}</b>
          <span className="inline-flex items-center gap-1 text-sm text-muted">
            <Star />
            {p.rating ?? "جديد"}
          </span>
        </div>
        <span className="text-sm text-muted">{p.meta}</span>
        {p.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {p.tags.slice(0, 3).map((t) => (
              <span key={t} className="rounded-full bg-line px-2.5 py-1 text-xs">{t}</span>
            ))}
          </div>
        )}
        {/* Brands have no prices: their cards end with a link to the profile instead. */}
        {p.startingPrice === undefined ? (
          <div className="mt-auto border-t border-line pt-3 text-sm font-bold text-brand">شوف البراند ←</div>
        ) : (
          <div className="mt-auto flex items-end justify-between border-t border-line pt-3">
            <span className="text-xs text-muted">يبدأ من</span>
            <span className="font-display text-2xl text-brand">
              {p.startingPrice ? money(p.startingPrice, p.currency) : "حسب الطلب"}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
