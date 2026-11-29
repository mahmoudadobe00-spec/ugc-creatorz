"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

// Tells the site the signed-in person is here, once a minute while the tab is visible.
export function Heartbeat() {
  useEffect(() => {
    const supabase = createClient();
    const beat = async () => {
      if (document.visibilityState !== "visible") return;
      const { data } = await supabase.auth.getSession();
      if (data.session) await supabase.rpc("touch_last_seen");
    };
    beat();
    const timer = setInterval(beat, 60_000);
    document.addEventListener("visibilitychange", beat);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, []);
  return null;
}
