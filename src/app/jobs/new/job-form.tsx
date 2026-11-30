"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useActionState, useState } from "react";
import { createJob, updateJob } from "@/app/jobs/actions";
import {
  COLLAB_TYPE, COMPENSATION, CURRENCIES, DIALECT_GROUPS, PAID, JOB_NEED, NICHES, PRODUCT_DELIVERY, SHOOT_LOCATION, TRANSPORT, USAGE,
} from "@/lib/constants";
import { buttonClass, Card, ErrorNote, Field, inputClass } from "@/components/ui";
import { LocationOptions } from "@/components/location-options";
import { ImagesUpload } from "@/components/images-upload";

function Check({ name, label, defaultChecked = false }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-5 w-5 accent-brand" />
      <span>{label}</span>
    </label>
  );
}

// Used to post a new job, or to edit one when `job` is given.
export function JobForm({ userId, job, priceGuide }: { userId: string; job?: any; priceGuide?: string }) {
  const [state, action, pending] = useActionState(job ? updateJob : createJob, undefined);
  const [usage, setUsage] = useState<string>(job?.usage ?? "organic");
  const [comp, setComp] = useState<string>(job?.compensation ?? "cash");
  const paid = PAID.includes(comp);
  const today = new Date().toISOString().slice(0, 10);
  const j = job ?? {};

  return (
    <form action={action} className="space-y-6">
      {job && <input type="hidden" name="job_id" value={job.id} />}
      <Card className="space-y-5">
        <h2 className="text-2xl">الطلب</h2>
        <Field label="عنوان الطلب">
          <input name="title" required defaultValue={j.title} className={inputClass} placeholder="مثلًا: 3 فيديوهات UGC لسيروم فيتامين سي" />
        </Field>
        <Field label="محتاج إيه؟">
          <select name="need" required defaultValue={j.need ?? "creator"} className={inputClass}>
            {Object.entries(JOB_NEED).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="المنتج">
          <input name="product" required defaultValue={j.product} className={inputClass} placeholder="اسم المنتج ونوعه" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="استلام المنتج">
            <select name="product_delivery" defaultValue={j.product_delivery ?? "shipped"} className={inputClass}>
              {Object.entries(PRODUCT_DELIVERY).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <div className="flex items-end pb-3">
            <Check name="product_returned" label="المنتج هيرجع بعد التصوير" defaultChecked={!!j.product_returned} />
          </div>
        </div>
        <Field label="المطلوب تسليمه" hint="عدد الفيديوهات أو الصور، والمدة، والمقاس.">
          <textarea name="deliverables" required rows={2} defaultValue={j.deliverables} className={inputClass} placeholder="مثلًا: 3 فيديوهات 30 ثانية 9:16" />
        </Field>
        <Check name="script_by_client" label="أنا هبعت السكريبت" defaultChecked={job ? !!j.script_by_client : true} />
      </Card>

      <Card className="space-y-5">
        <h2 className="text-2xl">الصور والتفاصيل</h2>
        <ImagesUpload userId={userId} initial={j.images ?? []} />
        <Field label="وصف الطلب" hint="الفكرة، والإحساس اللي عايزه، والجمهور، وأي حاجة لازم تتقال أو تتشاف في الفيديو.">
          <textarea name="description" rows={5} defaultValue={j.description ?? ""} className={inputClass} placeholder="مثلًا: عايزين فيديو طبيعي كأنها بتكلم صاحبتها، تبيّن قوام السيروم وهي بتحطه..." />
        </Field>
        <Field label="لينكات ريفرنس" hint="فيديوهات عاجباك وعايز حاجة شبهها. لينك في كل سطر.">
          <textarea name="reference_links" rows={3} dir="ltr" defaultValue={(j.reference_links ?? []).join("\n")} className={inputClass} />
        </Field>
      </Card>

      <Card className="space-y-5">
        <h2 className="text-2xl">المواصفات</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="السن من">
            <input name="age_min" type="number" min={1} defaultValue={j.age_min ?? ""} className={inputClass} />
          </Field>
          <Field label="السن لحد">
            <input name="age_max" type="number" min={1} defaultValue={j.age_max ?? ""} className={inputClass} />
          </Field>
          <Field label="النوع">
            <select name="gender" defaultValue={j.gender ?? ""} className={inputClass}>
              <option value="">مش فارقة</option>
              <option value="female">أنثى</option>
              <option value="male">ذكر</option>
            </select>
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="اللهجة">
            <select name="dialect" defaultValue={j.dialect ?? ""} className={inputClass}>
              <option value="">مش فارقة</option>
              {DIALECT_GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.items.map((d) => <option key={d}>{d}</option>)}
                </optgroup>
              ))}
            </select>
          </Field>
          <Field label="المجال">
            <select name="niche" defaultValue={j.niche ?? ""} className={inputClass}>
              <option value="">اختار</option>
              {NICHES.map((n) => <option key={n}>{n}</option>)}
            </select>
          </Field>
        </div>
        <Check name="wants_children" label="محتاج طفل (ولي الأمر هو اللي هيقدّم)" defaultChecked={!!j.wants_children} />
      </Card>

      <Card className="space-y-5">
        <h2 className="text-2xl">المكان والميزانية</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="مكان التصوير">
            <select name="location" required defaultValue={j.location ?? "creator_home"} className={inputClass}>
              {Object.entries(SHOOT_LOCATION).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="المحافظة أو الدولة">
            <select name="governorate" required defaultValue={j.governorate ?? ""} className={inputClass}>
              <option value="" disabled>اختار</option>
              <LocationOptions />
            </select>
          </Field>
          <Field label="المنطقة">
            <input name="area" defaultValue={j.area ?? ""} className={inputClass} />
          </Field>
        </div>
        <Field label="المواصلات">
          <select name="transport_by" defaultValue={j.transport_by ?? ""} className={inputClass}>
            <option value="">حسب الاتفاق</option>
            {Object.entries(TRANSPORT).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="المقابل" hint="الكريتورز بيحبوا يعرفوا من الأول.">
            <select name="compensation" value={comp} onChange={(e) => { setComp(e.target.value); if (!PAID.includes(e.target.value)) setUsage("organic"); }} className={inputClass}>
              {Object.entries(COMPENSATION).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="نوع التعاون">
            <select name="collab_type" defaultValue={j.collab_type ?? "one_time"} className={inputClass}>
              {Object.entries(COLLAB_TYPE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
        </div>
        {!paid && (
          <p className="rounded-2xl border border-accent/50 bg-accent/10 p-3 text-sm leading-7">
            الطلبات من غير فلوس بتتعرض بعلامة واضحة، وحقوق الاستخدام بتبقى نشر عادي بس (من غير إعلانات ممولة). اكتب تحت القيمة التقريبية للمنتج أو الخدمة.
          </p>
        )}
        {priceGuide && paid && (
          <p className="rounded-2xl border border-line p-3 text-sm leading-7 text-muted">
            <b className="text-ink">دليل أسعار:</b> {priceGuide}
          </p>
        )}
        <div className="grid gap-5 sm:grid-cols-4">
          <Field label="العملة" hint="العروض والدفعات بتبقى بيها.">
            <select name="currency" defaultValue={j.currency ?? "EGP"} className={inputClass}>
              {Object.entries(CURRENCIES).map(([code, c]) => (
                <option key={code} value={code}>{c.name} ({c.short})</option>
              ))}
            </select>
          </Field>
          <Field label={paid ? "الميزانية من" : "القيمة التقريبية من"}>
            <input name="budget_min" type="number" min={1} required defaultValue={j.budget_min} className={inputClass} />
          </Field>
          <Field label="لحد">
            <input name="budget_max" type="number" min={1} required defaultValue={j.budget_max} className={inputClass} />
          </Field>
          <Field label="آخر معاد للتسليم">
            <input name="deadline" type="date" min={today} required defaultValue={j.deadline} className={inputClass} />
          </Field>
        </div>
      </Card>

      <Card className="space-y-5">
        <h2 className="text-2xl">حقوق الاستخدام</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="الفيديو هيتنشر إزاي؟" hint="الإعلانات الممولة سعرها أعلى.">
            <select name="usage" value={usage} onChange={(e) => setUsage(e.target.value)} className={inputClass}>
              {Object.entries(USAGE).map(([v, l]) => (
                <option key={v} value={v} disabled={v === "paid_ads" && !paid}>{l}</option>
              ))}
            </select>
          </Field>
          {usage === "paid_ads" && (
            <Field label="مدة الإعلانات (بالشهور)">
              <input name="usage_months" type="number" min={1} defaultValue={j.usage_months ?? 3} className={inputClass} />
            </Field>
          )}
        </div>
        <Check name="raw_files" label="محتاج الملفات الخام" defaultChecked={!!j.raw_files} />
        <Field label="ملاحظات">
          <textarea name="notes" rows={3} defaultValue={j.notes ?? ""} className={inputClass} />
        </Field>
      </Card>

      <ErrorNote message={state?.error} />
      <button disabled={pending} className={`${buttonClass} w-full sm:w-auto`}>
        {pending ? "جاري الحفظ..." : job ? "احفظ التعديلات" : "انشر الطلب"}
      </button>
    </form>
  );
}
