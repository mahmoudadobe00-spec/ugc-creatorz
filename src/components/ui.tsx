import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-xl border border-line bg-card px-4 py-3 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

export const buttonClass =
  "rounded-full bg-brand px-6 py-3 font-bold text-brand-ink transition hover:brightness-110 disabled:opacity-60";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-2">
      <span className="block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
      {message}
    </p>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-card p-6 ${className}`}>{children}</div>;
}
