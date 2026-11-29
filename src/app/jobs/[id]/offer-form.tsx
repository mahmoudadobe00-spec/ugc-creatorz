"use client";

import { useActionState, useState } from "react";
import { submitOffer } from "@/app/jobs/actions";
import { buttonClass, ErrorNote, Field, inputClass } from "@/components/ui";
import { currencyName, money } from "@/lib/constants";

export type OfferDefaults = {
  offer_id?: string;
  base_price?: number;
  transport_fee?: number;
  travel_fee?: number;
  usage_fee?: number;
  deposit_percent?: number;
  delivery_date?: string;
  free_revisions?: number;
  message?: string | null;
};

export function OfferForm({
  jobId, paidAds, defaults, childrenOptions, currency,
}: {
  jobId: string;
  paidAds: boolean;
  currency?: string | null;
  defaults: OfferDefaults;
  childrenOptions?: { id: string; display_name: string }[];
}) {
  const [state, action, pending] = useActionState(submitOffer, undefined);
  const unit = currencyName(currency);
  const [v, setV] = useState({
    base: defaults.base_price ?? 0,
    transport: defaults.transport_fee ?? 0,
    travel: defaults.travel_fee ?? 0,
    usage: defaults.usage_fee ?? 0,
    deposit: defaults.deposit_percent ?? 0,
  });
  const total = v.base + v.transport + v.travel + (paidAds ? v.usage : 0);
  const deposit = Math.round((total * v.deposit) / 100);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV({ ...v, [k]: Number(e.target.value) || 0 });

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="job_id" value={jobId} />
      {defaults.offer_id && <input type="hidden" name="offer_id" value={defaults.offer_id} />}

      {childrenOptions && !defaults.offer_id && (
        <Field label="الطفل">
          <select name="child_id" required className={inputClass}>
            {childrenOptions.map((c) => <option key={c.id} value={c.id}>{c.display_name}</option>)}
          </select>
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`السعر الأساسي (${unit})`}>
          <input name="base_price" type="number" min={1} required defaultValue={defaults.base_price} onChange={set("base")} className={inputClass} />
        </Field>
        <Field label={`المواصلات (${unit})`}>
          <input name="transport_fee" type="number" min={0} defaultValue={defaults.transport_fee ?? 0} onChange={set("transport")} className={inputClass} />
        </Field>
        <Field label={`زيادة السفر (${unit})`}>
          <input name="travel_fee" type="number" min={0} defaultValue={defaults.travel_fee ?? 0} onChange={set("travel")} className={inputClass} />
        </Field>
        {paidAds && (
          <Field label={`حقوق الإعلانات الممولة (${unit})`}>
            <input name="usage_fee" type="number" min={0} defaultValue={defaults.usage_fee ?? 0} onChange={set("usage")} className={inputClass} />
          </Field>
        )}
        <Field label="العربون" hint="اختياري، حسب اتفاقكم.">
          <select name="deposit_percent" defaultValue={defaults.deposit_percent ?? 0} onChange={set("deposit")} className={inputClass}>
            <option value={0}>من غير عربون</option>
            <option value={30}>30%</option>
            <option value={50}>50%</option>
          </select>
        </Field>
        <Field label="معاد التسليم">
          <input name="delivery_date" type="date" required defaultValue={defaults.delivery_date} className={inputClass} />
        </Field>
        <Field label="التعديلات المجانية">
          <input name="free_revisions" type="number" min={0} defaultValue={defaults.free_revisions ?? 1} className={inputClass} />
        </Field>
      </div>
      <Field label="رسالة للعميل" hint="ليه إنت مناسب للطلب ده؟">
        <textarea name="message" rows={3} defaultValue={defaults.message ?? ""} className={inputClass} />
      </Field>

      <div className="rounded-xl bg-surface p-4 text-sm leading-7">
        <div className="flex justify-between font-bold"><span>الإجمالي</span><span>{money(total, currency)}</span></div>
        {v.deposit > 0 && (
          <div className="flex justify-between text-muted">
            <span>العربون قبل التصوير ({v.deposit}%)</span><span>{money(deposit, currency)}</span>
          </div>
        )}
      </div>

      <ErrorNote message={state?.error} />
      <button disabled={pending} className={buttonClass}>
        {pending ? "جاري الإرسال..." : defaults.offer_id ? "ابعت العرض بعد التعديل" : "قدّم العرض"}
      </button>
    </form>
  );
}
