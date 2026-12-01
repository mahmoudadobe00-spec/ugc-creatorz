"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SPECIALISTS } from "@/lib/constants";
import { logout } from "@/app/auth/actions";
import { ThemeMenuItem } from "@/components/theme-toggle";

const item = "block w-full px-4 py-2.5 text-start text-sm hover:bg-surface focus:bg-surface focus:outline-none";

// A button that opens a list; closes on Escape, a click outside, or choosing an item.
function Dropdown({ label, button, children, align = "start" }: { label: string; button: ReactNode; children: ReactNode; align?: "start" | "end" }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium hover:bg-card"
      >
        {button}
      </button>
      {open && (
        <div
          role="menu"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOpen(false);
          }}
          className={`absolute top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-card py-2 shadow-xl ${align === "end" ? "end-0" : "start-0"}`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

const chevron = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

// Every specialty on the site, plus brands and open jobs.
export function BrowseMenu() {
  return (
    <Dropdown label="تصفّح التخصصات" button={<>تصفّح {chevron}</>}>
      <Link href="/people" role="menuitem" className={item}>صناع المحتوى</Link>
      <Link href="/people?role=photographer" role="menuitem" className={item}>المصورين</Link>
      {Object.entries(SPECIALISTS).map(([role, s]) => (
        <Link key={role} href={`/people?role=${role}`} role="menuitem" className={item}>{s.title}</Link>
      ))}
      <div className="my-2 border-t border-line" />
      <Link href="/people?role=client" role="menuitem" className={item}>البراندات</Link>
      <Link href="/jobs" role="menuitem" className={item}>الطلبات المفتوحة</Link>
    </Dropdown>
  );
}

// The signed-in person's own pages, the theme switch, and sign out.
export function AccountMenu({ userId, name, avatarUrl, isAdmin }: { userId: string; name: string; avatarUrl: string | null; isAdmin: boolean }) {
  const photo = avatarUrl?.startsWith("https://") ? avatarUrl : null;
  return (
    <Dropdown
      label="حسابي"
      align="end"
      button={
        <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-line font-display text-lg text-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : name.trim().charAt(0) || "؟"}
        </span>
      }
    >
      <p className="truncate px-4 pb-2 pt-1 font-bold">{name}</p>
      <Link href="/dashboard" role="menuitem" className={item}>لوحتي</Link>
      <Link href={`/u/${userId}`} role="menuitem" className={item}>بروفايلي</Link>
      <Link href="/profile/edit" role="menuitem" className={item}>تعديل البيانات</Link>
      {isAdmin && <Link href="/admin" role="menuitem" className={`${item} font-bold text-brand`}>الإدارة</Link>}
      <div className="my-2 border-t border-line" />
      <ThemeMenuItem className={item} />
      <form action={logout}>
        <button role="menuitem" className={`${item} text-muted`}>خروج</button>
      </form>
    </Dropdown>
  );
}

const searchIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

// Searches people by name, specialty, niche or skill; keeps the current search in the box.
function SearchForm({ q, id, className }: { q: string; id: string; className: string }) {
  return (
    <form action="/people" role="search" className={`flex items-center rounded-full border border-line bg-card focus-within:border-brand ${className}`}>
      <label htmlFor={id} className="sr-only">دوّر على مبدع</label>
      <span className="ps-4 text-muted">{searchIcon}</span>
      <input
        id={id}
        name="q"
        type="search"
        defaultValue={q}
        placeholder="دوّر على صانع محتوى، مصور، مونتير…"
        className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm outline-none"
      />
      <button className="m-1 rounded-full bg-brand px-4 py-1.5 text-sm font-bold text-brand-ink">بحث</button>
    </form>
  );
}

export function SearchBox({ id, className = "" }: { id: string; className?: string }) {
  const q = useSearchParams().get("q") ?? "";
  return <SearchForm key={q} q={q} id={id} className={className} />;
}

// Shown before the search params are known (static pages), so the header never jumps.
export function SearchBoxFallback({ id, className = "" }: { id: string; className?: string }) {
  return <SearchForm q="" id={id} className={className} />;
}
