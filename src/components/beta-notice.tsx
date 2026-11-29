"use client";

import { useState } from "react";
import Link from "next/link";

// Testing-phase notice shown at the top of every page. Closing it hides it until the next visit.
export function BetaNotice() {
  const [open, setOpen] = useState(true);
  if (!open) return null;

  return (
    <div role="status" className="relative z-40 bg-accent text-accent-ink">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-3 text-sm leading-6">
        <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">نسخة تجريبية</span>
        <p className="flex-1">
          الموقع في مرحلة <b>الانطلاق والتجربة</b>، وبنجهّز حملة لضم البراندات وصناع المحتوى والمصورين. سجّل بدري وخليك من أول اللي بيظهروا.
          لأي مشكلة أو اقتراح كلمنا على <span dir="ltr" className="font-bold">01015008841</span>.{" "}
          <Link href="/launch" className="font-bold underline">اعرف أكتر</Link>
        </p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="اقفل التنبيه"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-white/20"
        >
          ×
        </button>
      </div>
    </div>
  );
}
