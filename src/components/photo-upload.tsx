"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage, uploadErrorMessage } from "@/lib/shrink-image";
import { savePhoto } from "@/app/profile/actions";

// Shrinks the picked image in the browser (keeps storage small), uploads it to
// media/<userId>/..., and puts the public URL in a hidden input for the form.

export function PhotoUpload({
  userId, kind, name, initialUrl, label, initialPosition = 50,
}: {
  userId: string;
  kind: "avatar" | "cover";
  name: string;
  initialUrl: string | null;
  label: string;
  initialPosition?: number;
}) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [position, setPosition] = useState(initialPosition);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setSaved(false);
    if (!file.type.startsWith("image/")) return setError("اختار صورة.");
    setBusy(true);
    try {
      const blob = await shrinkImage(file, kind === "avatar" ? 600 : 1600);
      setPosition(50);
      const supabase = createClient();
      const path = `${userId}/${kind}-${Date.now()}.webp`;
      const { error: upErr } = await supabase.storage.from("media").upload(path, blob, { contentType: blob.type });
      if (upErr) throw upErr;
      const publicUrl = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
      setUrl(publicUrl);
      const saved = await savePhoto(kind, publicUrl);
      if (saved.error) setError(saved.error);
      else setSaved(true);
    } catch (e) {
      setError(uploadErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const isAvatar = kind === "avatar";
  if (!isAvatar) {
    // The cover preview has the banner's shape, so what you see here is what shows on the profile.
    return (
      <div className="space-y-2">
        <span className="block text-sm font-medium">{label}</span>
        <div className="relative h-32 w-full overflow-hidden rounded-2xl border border-line bg-surface sm:h-40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url && <img src={url} alt="" className="h-full w-full object-cover" style={{ objectPosition: `center ${position}%` }} />}
          <label className="absolute bottom-3 left-3 cursor-pointer rounded-full bg-black/70 px-4 py-2 text-sm text-white hover:bg-black/85">
            {busy ? "جاري الرفع..." : url ? "غيّر الغلاف" : "ارفع غلاف"}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} disabled={busy} className="sr-only" />
          </label>
        </div>
        {url && (
          <label className="flex items-center gap-3 text-sm text-muted">
            <span className="shrink-0">مكان الصورة: فوق</span>
            <input type="range" min={0} max={100} value={position} onChange={(e) => setPosition(Number(e.target.value))} className="w-full accent-[var(--color-brand)]" />
            <span className="shrink-0">تحت</span>
          </label>
        )}
        <input type="hidden" name={name} value={url} />
        <input type="hidden" name="cover_position" value={position} />
        {error && <span className="block text-sm text-red-300">{error}</span>}
      {saved && <span className="block text-sm text-brand">✓ الصورة اتحفظت</span>}
      </div>
    );
  }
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
      {saved && <span className="block text-sm text-brand">✓ الصورة اتحفظت</span>}
    </div>
  );
}
