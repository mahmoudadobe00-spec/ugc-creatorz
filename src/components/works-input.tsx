"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage, uploadErrorMessage } from "@/lib/shrink-image";
import { previewWork } from "@/app/profile/actions";
import { inputClass } from "@/components/ui";

// thumb: undefined while the preview is still being looked up.
type Work = { url: string; title: string; thumb?: string | null; platform?: string };

const MAX = 12;

// Adding work samples: paste a link (or upload a picture), see its preview, give it a short title if you like.
// The list goes to the form as lines "link | title".
export function WorksInput({ userId, initial }: { userId: string; initial: string[] }) {
  const [works, setWorks] = useState<Work[]>(() =>
    initial.map((l) => {
      const [url, ...title] = l.split("|");
      return { url: url.trim(), title: title.join("|").trim() };
    }),
  );

  // Look up previews for works that don't have one yet (saved works, or ones the assistant added).
  const missing = works.filter((w) => w.thumb === undefined).map((w) => w.url).join(" ");
  useEffect(() => {
    if (!missing) return;
    let live = true;
    Promise.all(missing.split(" ").map((u) => previewWork(u).then((p) => [u, p] as const).catch(() => [u, null] as const))).then((found) => {
      if (!live) return;
      const map = new Map(found);
      setWorks((ws) => ws.map((w) => (map.has(w.url) ? { ...w, thumb: map.get(w.url)?.thumb ?? null, platform: map.get(w.url)?.platform ?? "لينك" } : w)));
    });
    return () => {
      live = false;
    };
  }, [missing]);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const full = works.length >= MAX;

  async function addLink() {
    const url = link.trim();
    setError("");
    if (!/^https?:\/\/\S+$/i.test(url)) return setError("الصق لينك كامل يبدأ بـ https://");
    if (works.some((w) => w.url === url)) return setError("اللينك ده مضاف بالفعل.");
    setBusy(true);
    const p = await previewWork(url).catch(() => null);
    setWorks((ws) => [...ws, { url, title: "", thumb: p?.thumb ?? null, platform: p?.platform ?? "لينك" }]);
    setLink("");
    setBusy(false);
  }

  async function addImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const blob = await shrinkImage(file, 1600);
      const supabase = createClient();
      const path = `${userId}/work-${Date.now()}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
      const { error: upErr } = await supabase.storage.from("media").upload(path, blob, { contentType: blob.type });
      if (upErr) throw upErr;
      const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
      setWorks((ws) => [...ws, { url, title: "", thumb: url, platform: "صورة" }]);
    } catch (err) {
      setError(uploadErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium">أعمالك</span>
        <span className="text-xs text-muted">{works.length} من {MAX}</span>
      </div>

      {!full && (
        <div className="flex flex-wrap gap-2">
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLink();
              }
            }}
            dir="ltr"
            placeholder="الصق لينك العمل: تيك توك، إنستا، يوتيوب، Drive، Behance…"
            className={`${inputClass} min-w-0 flex-1`}
          />
          <button type="button" onClick={addLink} disabled={busy || !link.trim()} className="rounded-full bg-brand px-5 py-3 font-bold text-brand-ink disabled:opacity-50">
            {busy ? "..." : "ضيف"}
          </button>
          <label className="cursor-pointer rounded-full border border-line px-5 py-3 font-bold hover:border-brand">
            ارفع صورة
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={addImage} disabled={busy} className="sr-only" />
          </label>
        </div>
      )}
      {error && <p className="text-sm text-red-300">{error}</p>}

      {works.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {works.map((w, i) => (
            <li key={w.url} className="overflow-hidden rounded-2xl border border-line bg-card">
              <div className="relative aspect-[4/5] bg-surface">
                {w.thumb === undefined ? (
                  <span className="absolute inset-0 animate-pulse bg-line" />
                ) : w.thumb ? (
                  <img src={w.thumb} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center p-3 text-center text-xs text-muted" dir="ltr">
                    {w.url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)}
                  </span>
                )}
                <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white">{w.platform ?? "..."}</span>
                <button
                  type="button"
                  onClick={() => setWorks((ws) => ws.filter((_, j) => j !== i))}
                  aria-label="شيل العمل"
                  className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-red-600"
                >
                  ×
                </button>
              </div>
              <input
                value={w.title}
                onChange={(e) => setWorks((ws) => ws.map((x, j) => (j === i ? { ...x, title: e.target.value.slice(0, 120) } : x)))}
                placeholder="عنوان قصير (اختياري)"
                className="w-full border-t border-line bg-transparent px-3 py-2 text-sm outline-none focus:bg-surface"
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">لسه مفيش أعمال. الصق لينك أو ارفع صورة.</p>
      )}

      <input type="hidden" name="portfolio" value={works.map((w) => (w.title.trim() ? `${w.url} | ${w.title.trim().replace(/\|/g, " ")}` : w.url)).join("\n")} />
    </div>
  );
}
