"use client";

import { useActionState, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage, uploadErrorMessage } from "@/lib/shrink-image";
import { requestVerification } from "@/app/profile/actions";
import { buttonClass, Card, ErrorNote } from "@/components/ui";

const STATUS: Record<string, string> = {
  pending: "بطاقتك وصلت وبتتراجع. هنبلّغك أول ما تخلص.",
  verified: "هويتك موثّقة، وعلامة \"هوية موثّقة\" ظاهرة على بروفايلك.",
  rejected: "طلب التوثيق اترفض. ارفع صورة أوضح للبطاقة وجرّب تاني.",
};

// Upload a photo of the national ID (private: only you and the admins can see it).
export function VerifyBox({ userId, status }: { userId: string; status: string }) {
  const [state, action, pending] = useActionState(requestVerification, undefined);
  const [path, setPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setBusy(true);
    try {
      const blob = await shrinkImage(file, 1800);
      const p = `${userId}/id-${Date.now()}.webp`;
      const { error } = await createClient().storage.from("ids").upload(p, blob, { contentType: blob.type });
      if (error) throw error;
      setPath(p);
    } catch (e) {
      setErr(uploadErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const canRequest = status === "none" || status === "rejected";
  return (
    <Card className="space-y-4">
      <h2 className="text-2xl">توثيق الهوية</h2>
      {STATUS[status] && <p className="leading-7">{STATUS[status]}</p>}
      {canRequest && (
        <form action={action} className="space-y-4">
          <p className="text-sm leading-7 text-muted">
            ارفع صورة واضحة لبطاقة الرقم القومي. الصورة مش بتظهر لأي حد غير الإدارة، وبعد التوثيق بيظهر على بروفايلك علامة &quot;هوية موثّقة&quot;.
          </p>
          <input type="hidden" name="id_path" value={path} />
          <label className="inline-block cursor-pointer rounded-full border border-line px-5 py-3 hover:border-brand">
            {busy ? "جاري الرفع..." : path ? "✓ الصورة اترفعت، غيّرها" : "ارفع صورة البطاقة"}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} disabled={busy} className="sr-only" />
          </label>
          <ErrorNote message={err || state?.error} />
          <button disabled={!path || pending} className={`${buttonClass} block`}>{pending ? "جاري الإرسال..." : "ابعت طلب التوثيق"}</button>
        </form>
      )}
    </Card>
  );
}
