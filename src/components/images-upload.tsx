/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage, uploadErrorMessage } from "@/lib/shrink-image";

// Several photos (product, references, mood) for a job. Uploads to media/<userId>/,
// and sends each public URL as a hidden "images" field.
export function ImagesUpload({ userId, max = 6, initial = [] }: { userId: string; max?: number; initial?: string[] }) {
  const [urls, setUrls] = useState<string[]>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith("image/")).slice(0, max - urls.length);
    e.target.value = "";
    if (!files.length) return;
    setError("");
    setBusy(true);
    const supabase = createClient();
    const added: string[] = [];
    for (const [i, file] of files.entries()) {
      try {
        const blob = await shrinkImage(file, 1600);
        const path = `${userId}/job-${Date.now()}-${i}.webp`;
        const { error: upErr } = await supabase.storage.from("media").upload(path, blob, { contentType: blob.type });
        if (upErr) throw upErr;
        added.push(supabase.storage.from("media").getPublicUrl(path).data.publicUrl);
      } catch (e) {
        setError(`فيه صورة مترفعتش: ${uploadErrorMessage(e)}`);
      }
    }
    setUrls((u) => [...u, ...added]);
    setBusy(false);
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {urls.map((u) => (
          <div key={u} className="relative aspect-square overflow-hidden rounded-2xl border border-line">
            <img src={u} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => setUrls((list) => list.filter((x) => x !== u))}
              aria-label="شيل الصورة"
              className="absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white"
            >
              ×
            </button>
            <input type="hidden" name="images" value={u} />
          </div>
        ))}
        {urls.length < max && (
          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line text-sm text-muted hover:border-brand hover:text-ink">
            <span className="font-display text-3xl">+</span>
            {busy ? "جاري الرفع..." : "ضيف صور"}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onPick} disabled={busy} className="sr-only" />
          </label>
        )}
      </div>
      <span className="block text-xs text-muted">لحد {max} صور: المنتج، أو ريفرنس للستايل اللي عايزه. أول صورة هي الغلاف.</span>
      {error && <span className="block text-sm text-red-300">{error}</span>}
    </div>
  );
}
