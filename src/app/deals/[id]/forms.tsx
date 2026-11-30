/* eslint-disable @next/next/no-img-element */
"use client";

import { useActionState, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage, uploadErrorMessage } from "@/lib/shrink-image";
import { leaveReview, logPayment, openDispute } from "@/app/deals/actions";
import { buttonClass, ErrorNote, Field, inputClass } from "@/components/ui";
import { currencyName } from "@/lib/constants";

// Client logs a payment: uploads the receipt privately, then submits the details.
export function PaymentForm({
  dealId, userId, remaining, depositAmount, hasConfirmedDeposit, currency,
}: {
  dealId: string;
  userId: string;
  remaining: number;
  depositAmount: number;
  hasConfirmedDeposit: boolean;
  currency?: string;
}) {
  const [state, action, pending] = useActionState(logPayment, undefined);
  const [receipt, setReceipt] = useState<{ path: string; preview: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const suggestedKind = depositAmount > 0 && !hasConfirmedDeposit ? "deposit" : remaining > 0 ? "balance" : "full";
  const suggestedAmount = suggestedKind === "deposit" ? depositAmount : remaining;

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      const blob = await shrinkImage(file, 1600);
      const path = `${dealId}/${userId}-${Date.now()}.webp`;
      const supabase = createClient();
      const { error } = await supabase.storage.from("receipts").upload(path, blob, { contentType: blob.type });
      if (error) throw error;
      setReceipt({ path, preview: URL.createObjectURL(blob) });
    } catch (e) {
      setUploadError(uploadErrorMessage(e));
    } finally {
      setUploading(false);
    }
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="deal_id" value={dealId} />
      <input type="hidden" name="receipt_path" value={receipt?.path ?? ""} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="نوع الدفعة">
          <select name="kind" defaultValue={suggestedKind} className={inputClass}>
            <option value="deposit">عربون</option>
            <option value="balance">باقي المبلغ</option>
            <option value="full">المبلغ كامل</option>
          </select>
        </Field>
        <Field label={`المبلغ (${currencyName(currency)})`}>
          <input name="amount" type="number" min={1} max={remaining} defaultValue={suggestedAmount || ""} required className={inputClass} />
        </Field>
        <Field label="حوّلت بـ">
          <input name="method" required placeholder="فودافون كاش، إنستاباي..." className={inputClass} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="cursor-pointer rounded-full border border-line px-5 py-3 hover:border-brand">
          {uploading ? "جاري رفع الوصل..." : receipt ? "غيّر صورة الوصل" : "ارفع صورة الوصل"}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} disabled={uploading} className="sr-only" />
        </label>
        {receipt && <img src={receipt.preview} alt="الوصل" className="h-20 w-20 rounded-xl border border-line object-cover" />}
        <span className="text-xs text-muted">الوصل بيظهر ليك وللطرف التاني بس.</span>
      </div>
      <ErrorNote message={uploadError || state?.error} />
      <button disabled={pending || uploading || !receipt} className={buttonClass}>
        {pending ? "جاري التسجيل..." : "✓ تم الدفع، سجّل الدفعة"}
      </button>
    </form>
  );
}

export function ReviewForm({ dealId, otherName }: { dealId: string; otherName: string }) {
  const [state, action, pending] = useActionState(leaveReview, undefined);
  const [rating, setRating] = useState(0);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="deal_id" value={dealId} />
      <input type="hidden" name="rating" value={rating} />
      <p>قيّم تجربتك مع {otherName}</p>
      <div className="flex gap-1" role="radiogroup" aria-label="عدد النجوم">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} نجوم`}
            onClick={() => setRating(n)}
            className={`text-4xl transition ${n <= rating ? "text-brand" : "text-line hover:text-muted"}`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea name="comment" rows={3} placeholder="اكتب رأيك (اختياري)" className={inputClass} />
      <ErrorNote message={state?.error} />
      <button disabled={pending || !rating} className={buttonClass}>{pending ? "جاري الحفظ..." : "ابعت التقييم"}</button>
    </form>
  );
}

export function DisputeForm({ dealId }: { dealId: string }) {
  const [state, action, pending] = useActionState(openDispute, undefined);
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-muted underline hover:text-ink">
        فيه مشكلة؟ افتح بلاغ للإدارة
      </button>
    );
  }
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-red-400/40 p-4">
      <input type="hidden" name="deal_id" value={dealId} />
      <Field label="السبب">
        <select name="reason" required defaultValue="" className={inputClass}>
          <option value="" disabled>اختار</option>
          <option>دفعت ومستلمش الفلوس</option>
          <option>مسلّمش الشغل</option>
          <option>الشغل مختلف عن المتفق عليه</option>
          <option>مش بيرد</option>
          <option>سبب تاني</option>
        </select>
      </Field>
      <Field label="التفاصيل">
        <textarea name="details" rows={3} className={inputClass} />
      </Field>
      <ErrorNote message={state?.error} />
      <button disabled={pending} className="rounded-full bg-red-500 px-5 py-2.5 font-bold text-white">ابعت البلاغ</button>
    </form>
  );
}
