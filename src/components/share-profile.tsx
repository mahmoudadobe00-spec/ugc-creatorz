"use client";

import { useState } from "react";

// Shares a profile link: the phone's share sheet when there is one, otherwise WhatsApp and copy-link.
export function ShareProfile({ path, name, mine }: { path: string; name: string; mine: boolean }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const url = () => `${location.origin}${path}`;
  const text = mine ? `ده بروفايلي على UGC Creatorz، فيه شغلي وأسعاري:` : `شوف بروفايل ${name} على UGC Creatorz:`;

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: name, text, url: url() });
      } catch {}
      return;
    }
    setOpen((o) => !o);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={share}
        className={mine ? "rounded-full bg-accent px-6 py-3 font-bold text-accent-ink" : "rounded-full border border-line px-5 py-3 font-bold hover:border-brand"}
      >
        {mine ? "شارك بروفايلك ↗" : "شارك ↗"}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-20 mt-2 w-56 space-y-1 rounded-2xl border border-line bg-surface p-2 shadow-xl">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url()}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl px-3 py-2 hover:bg-card"
          >
            ابعته على واتساب
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl px-3 py-2 hover:bg-card"
          >
            شاركه على فيسبوك
          </a>
          <button type="button" onClick={copy} className="block w-full rounded-xl px-3 py-2 text-right hover:bg-card">
            {copied ? "اتنسخ ✓" : "انسخ اللينك"}
          </button>
        </div>
      )}
    </div>
  );
}
