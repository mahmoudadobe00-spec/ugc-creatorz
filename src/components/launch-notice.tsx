"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LaunchMessage } from "@/components/launch-message";

const SKIP = ["/login", "/signup", "/auth", "/forgot-password", "/reset-password", "/launch"];

// Shows the launch-phase message once to each signed-in account on this device.
export function LaunchNotice() {
  const pathname = usePathname();
  const [key, setKey] = useState<string | null>(null);

  useEffect(() => {
    if (SKIP.some((p) => pathname.startsWith(p))) return;
    let cancelled = false;
    createClient()
      .auth.getSession()
      .then(({ data }) => {
        const id = data.session?.user.id;
        if (!id || cancelled) return;
        const k = `ugc_launch_seen_${id}`;
        try {
          if (!localStorage.getItem(k)) setKey(k);
        } catch {}
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (!key) return null;

  const close = () => {
    try {
      localStorage.setItem(key, "1");
    } catch {}
    setKey(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="رسالة مهمة"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[2rem] border border-line bg-surface p-6 shadow-2xl sm:p-8"
      >
        <LaunchMessage onDone={close} />
      </div>
    </div>
  );
}
