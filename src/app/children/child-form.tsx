"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useActionState, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage } from "@/lib/shrink-image";
import { saveChild } from "./actions";
import { buttonClass, Card, ErrorNote, Field, inputClass } from "@/components/ui";
import { LOOK_TAGS } from "@/lib/constants";

// Child photo goes to the PRIVATE child-media bucket; the form keeps the storage path, not a link.
function ChildPhoto({ userId, initialPath, initialPreview }: { userId: string; initialPath: string; initialPreview?: string }) {
  const [path, setPath] = useState(initialPath);
  const [preview, setPreview] = useState(initialPreview ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setBusy(true);
    try {
      const blob = await shrinkImage(file, 600);
      const p = `${userId}/child-${Date.now()}.webp`;
      const { error } = await createClient().storage.from("child-media").upload(p, blob, { contentType: "image/webp" });
      if (error) throw error;
      setPath(p);
      setPreview(URL.createObjectURL(blob));
    } catch {
      setErr("مقدرناش نرفع الصورة. جرّب تاني.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium">صورة الطفل</span>
      <div className="flex items-center gap-4">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border border-line bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview && <img src={preview} alt="" className="h-full w-full object-cover" />}
        </div>
        <label className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm hover:border-brand">
          {busy ? "جاري الرفع..." : preview ? "غيّر الصورة" : "ارفع صورة"}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} disabled={busy} className="sr-only" />
        </label>
      </div>
      <span className="block text-xs text-muted">الصورة محمية: بيشوفها البراندات الموثّقة بس. وأي تغيير في الصورة أو البيانات بيرجّع التوثيق للمراجعة.</span>
      <input type="hidden" name="avatar_url" value={path} />
      {err && <span className="block text-sm text-red-300">{err}</span>}
    </div>
  );
}

export function ChildForm({
  userId, child, portfolio = [], photoPreview,
}: { userId: string; child?: any; portfolio?: string[]; photoPreview?: string }) {
  const [state, action, pending] = useActionState(saveChild, undefined);
  const [cert, setCert] = useState<string>(child?.birth_cert_path ?? "");
  const [busy, setBusy] = useState(false);
  const [certErr, setCertErr] = useState("");
  const c = child ?? {};

  async function onCert(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCertErr("");
    setBusy(true);
    try {
      const blob = await shrinkImage(file, 1800);
      const path = `${userId}/child-cert-${Date.now()}.webp`;
      const { error } = await createClient().storage.from("ids").upload(path, blob, { contentType: "image/webp" });
      if (error) throw error;
      setCert(path);
    } catch {
      setCertErr("مقدرناش نرفع الصورة. جرّب تاني.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form action={action} className="space-y-6">
      {child && <input type="hidden" name="child_id" value={child.id} />}
      <Card className="space-y-5">
        <ChildPhoto userId={userId} initialPath={c.avatar_url ?? ""} initialPreview={photoPreview} />
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="الاسم الأول بس" hint="الاسم الكامل مش بيظهر لأي حد.">
            <input name="display_name" required defaultValue={c.display_name} className={inputClass} />
          </Field>
          <Field label="سنة الميلاد">
            <input name="birth_year" type="number" required defaultValue={c.birth_year} className={inputClass} />
          </Field>
          <Field label="النوع">
            <select name="gender" defaultValue={c.gender ?? ""} required className={inputClass}>
              <option value="" disabled>اختار</option>
              <option value="female">بنت</option>
              <option value="male">ولد</option>
            </select>
          </Field>
        </div>
        <Field label="الشكل والستايل">
          <div className="flex flex-wrap gap-2">
            {LOOK_TAGS.map((t) => (
              <label key={t} className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-brand-ink">
                <input type="checkbox" name="look_tags" value={t} defaultChecked={(c.look_tags ?? []).includes(t)} className="sr-only" />
                {t}
              </label>
            ))}
          </div>
        </Field>
        <Field label="نبذة" hint="خبرة الطفل في التصوير قبل كده، وإيه اللي بيحبه.">
          <textarea name="bio" rows={3} defaultValue={c.bio ?? ""} className={inputClass} />
        </Field>
        <Field label="لينكات أعمال الطفل" hint="لينك في كل سطر. بيظهروا للعملاء الموثّقين بس.">
          <textarea name="portfolio" rows={3} dir="ltr" defaultValue={portfolio.join("\n")} className={inputClass} />
        </Field>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-2xl">شهادة الميلاد للتوثيق</h2>
        <p className="text-sm leading-7 text-muted">
          الإدارة بتراجعها عشان تتأكد إنك ولي أمر الطفل. الصورة مش بتظهر لأي حد غير الإدارة. ولو غيّرتها، التوثيق بيتراجع تاني.
        </p>
        <input type="hidden" name="birth_cert_path" value={cert} />
        <label className="inline-block cursor-pointer rounded-full border border-line px-5 py-3 hover:border-brand">
          {busy ? "جاري الرفع..." : cert ? "✓ اترفعت، غيّرها" : "ارفع صورة شهادة الميلاد"}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onCert} disabled={busy} className="sr-only" />
        </label>
        <ErrorNote message={certErr} />
      </Card>

      <ErrorNote message={state?.error} />
      <button disabled={pending || busy} className={buttonClass}>{pending ? "جاري الحفظ..." : child ? "احفظ التعديلات" : "ضيف الطفل"}</button>
    </form>
  );
}
