"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage } from "@/lib/shrink-image";

// Shrinks the picked image in the browser (keeps storage small), uploads it to
// media/<userId>/..., and puts the public URL in a hidden input for the form.

export function PhotoUpload({
  userId, kind, name, initialUrl, label,
}: {
  userId: string;
  kind: "avatar" | "cover";
  name: string;
  initialUrl: string | null;
  label: string;
}) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) return setError("اختار صورة.");
    setBusy(true);
    try {
      const blob = await shrinkImage(file, kind === "avatar" ? 600 : 1600);
      const supabase = createClient();
      const path = `${userId}/${kind}-${Date.now()}.webp`;
      const { error: upErr } = await supabase.storage.from("media").upload(path, blob, { contentType: "image/webp" });
      if (upErr) throw upErr;
      setUrl(supabase.storage.from("media").getPublicUrl(path).data.publicUrl);
    } catch {
      setError("مقدرناش نرفع الصورة. جرّب صورة تانية.");
    } finally {
      setBusy(false);
    }
  }

  const isAvatar = kind === "avatar";
  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium">{label}</span>
      <div className="flex items-center gap-4">
        <div
          className={`${isAvatar ? "h-24 w-24 rounded-full" : "h-24 w-full max-w-xs rounded-2xl"} shrink-0 overflow-hidden border border-line bg-surface`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url && <img src={url} alt="" className="h-full w-full object-cover" />}
        </div>
        <label className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm hover:border-brand">
          {busy ? "جاري الرفع..." : url ? "غيّر الصورة" : "ارفع صورة"}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} disabled={busy} className="sr-only" />
        </label>
      </div>
      <input type="hidden" name={name} value={url} />
      {error && <span className="block text-sm text-red-300">{error}</span>}
    </div>
  );
}
