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

// The ID card was checked by the admins.
export function VerifiedBadge({ className = "" }: { className?: string }) {
  return (
    <span title="الإدارة راجعت البطاقة الشخصية" className={`inline-flex items-center gap-1 rounded-lg bg-brand px-2 py-1 text-xs font-bold text-brand-ink ${className}`}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="9" cy="11" r="2" />
        <path d="M6.5 16c.6-1.4 1.5-2 2.5-2s1.9.6 2.5 2M14 10h4M14 14h3" />
      </svg>
      هوية موثّقة
    </span>
  );
}

// Blue check, like Instagram: a trusted account with professional work, granted by the admins.
export function TrustedBadge({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`inline-block shrink-0 ${className}`} role="img" aria-label="حساب موثوق">
      <title>حساب موثوق: شغل احترافي وتقييمات عالية</title>
      <path
        fill="#0095F6"
        d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
      />
      <path d="m8.5 12.2 2.4 2.4 4.6-4.8" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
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
  trusted?: boolean;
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
          <b className="flex items-center gap-1.5 text-lg">
            {p.name}
            {p.trusted && <TrustedBadge className="h-5 w-5" />}
          </b>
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
