"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// A random id kept in storage: tells repeat visitors apart without cookies or personal data.
function id(store: Storage, key: string) {
  let v = store.getItem(key);
  if (!v) {
    v = crypto.randomUUID();
    store.setItem(key, v);
  }
  return v;
}

export function Track() {
  const pathname = usePathname();

  useEffect(() => {
    // Automated browsers (link checkers, crawlers) aren't visitors.
    if (navigator.webdriver) return;
    try {
      const params = new URLSearchParams(location.search);
      const first = !sessionStorage.getItem("ugc_s");
      const body = {
        visitor: id(localStorage, "ugc_v"),
        session: id(sessionStorage, "ugc_s"),
        path: pathname,
        // Referrer and campaign only matter on the first page of a visit.
        referrer: first ? document.referrer : "",
        utm_source: first ? params.get("utm_source") : null,
        utm_medium: first ? params.get("utm_medium") : null,
        utm_campaign: first ? params.get("utm_campaign") : null,
      };
      fetch("/api/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: true });
    } catch {}
  }, [pathname]);

  return null;
}
