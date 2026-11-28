"use client";

import { useActionState, useState } from "react";
import { createJob } from "@/app/jobs/actions";
import {
  DIALECTS, GOVERNORATES, JOB_NEED, NICHES, PRODUCT_DELIVERY, SHOOT_LOCATION, TRANSPORT, USAGE,
} from "@/lib/constants";
import { buttonClass, Card, ErrorNote, Field, inputClass } from "@/components/ui";
import { ImagesUpload } from "@/components/images-upload";

function Check({ name, label, defaultChecked = false }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-5 w-5 accent-brand" />
      <span>{label}</span>
    </label>
  );
}

export function JobForm({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(createJob, undefined);
  const [usage, setUsage] = useState("organic");
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={action} className="space-y-6">
      <Card className="space-y-5">
        <h2 className="text-lg font-bold">الطلب</h2>
        <Field label="عنوان الطلب">
          <input name="title" required className={inputClass} placeholder="مثلًا: 3 فيديوهات UGC لسيروم فيتامين سي" />
        </Field>
        <Field label="محتاج إيه؟">
          <select name="need" required defaultValue="creator" className={inputClass}>
            {Object.entries(JOB_NEED).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="المنتج">
          <input name="product" required className={inputClass} placeholder="اسم المنتج ونوعه" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="استلام المنتج">
            <select name="product_delivery" defaultValue="shipped" className={inputClass}>
              {Object.entries(PRODUCT_DELIVERY).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <div className="flex items-end pb-3">
            <Check name="product_returned" label="المنتج هيرجع بعد التصوير" />
          </div>
        </div>
        <Field label="المطلوب تسليمه" hint="عدد الفيديوهات أو الصور، والمدة، والمقاس.">
          <textarea name="deliverables" required rows={2} className={inputClass} placeholder="مثلًا: 3 فيديوهات 30 ثانية 9:16" />
        </Field>
        <Check name="script_by_client" label="أنا هبعت السكريبت" defaultChecked />
      </Card>

      <Card className="space-y-5">
        <h2 className="text-2xl">الصور والتفاصيل</h2>
        <ImagesUpload userId={userId} />
        <Field label="وصف الطلب" hint="الفكرة، والإحساس اللي عايزه، والجمهور، وأي حاجة لازم تتقال أو تتشاف في الفيديو.">
          <textarea name="description" rows={5} className={inputClass} placeholder="مثلًا: عايزين فيديو طبيعي كأنها بتكلم صاحبتها، تبيّن قوام السيروم وهي بتحطه..." />
        </Field>
        <Field label="لينكات ريفرنس" hint="فيديوهات عاجباك وعايز حاجة شبهها. لينك في كل سطر.">
          <textarea name="reference_links" rows={3} dir="ltr" className={inputClass} />
        </Field>
      </Card>

      <Card className="space-y-5">
        <h2 className="text-lg font-bold">المواصفات</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="السن من">
            <input name="age_min" type="number" min={1} className={inputClass} />
          </Field>
          <Field label="السن لحد">
            <input name="age_max" type="number" min={1} className={inputClass} />
          </Field>
          <Field label="النوع">
            <select name="gender" defaultValue="" className={inputClass}>
              <option value="">مش فارقة</option>
              <option value="female">أنثى</option>
              <option value="male">ذكر</option>
            </select>
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="اللهجة">
            <select name="dialect" defaultValue="" className={inputClass}>
              <option value="">مش فارقة</option>
              {DIALECTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="المجال">
            <select name="niche" defaultValue="" className={inputClass}>
              <option value="">اختار</option>
              {NICHES.map((n) => <option key={n}>{n}</option>)}
            </select>
          </Field>
        </div>
        <Check name="wants_children" label="محتاج طفل (ولي الأمر هو اللي هيقدّم)" />
      </Card>

      <Card className="space-y-5">
        <h2 className="text-lg font-bold">المكان والميزانية</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="مكان التصوير">
            <select name="location" required defaultValue="creator_home" className={inputClass}>
              {Object.entries(SHOOT_LOCATION).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="المحافظة">
            <select name="governorate" required defaultValue="" className={inputClass}>
              <option value="" disabled>اختار</option>
              {GOVERNORATES.map((g) => <option key={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="المنطقة">
            <input name="area" className={inputClass} />
          </Field>
        </div>
        <Field label="المواصلات">
          <select name="transport_by" defaultValue="" className={inputClass}>
            <option value="">حسب الاتفاق</option>
            {Object.entries(TRANSPORT).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="الميزانية من (جنيه)">
            <input name="budget_min" type="number" min={1} required className={inputClass} />
          </Field>
          <Field label="لحد (جنيه)">
            <input name="budget_max" type="number" min={1} required className={inputClass} />
          </Field>
          <Field label="آخر معاد للتسليم">
            <input name="deadline" type="date" min={today} required className={inputClass} />
          </Field>
        </div>
      </Card>

      <Card className="space-y-5">
        <h2 className="text-lg font-bold">حقوق الاستخدام</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="الفيديو هيتنشر إزاي؟" hint="الإعلانات الممولة سعرها أعلى.">
            <select name="usage" value={usage} onChange={(e) => setUsage(e.target.value)} className={inputClass}>
              {Object.entries(USAGE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          {usage === "paid_ads" && (
            <Field label="مدة الإعلانات (بالشهور)">
              <input name="usage_months" type="number" min={1} defaultValue={3} className={inputClass} />
            </Field>
          )}
        </div>
        <Check name="raw_files" label="محتاج الملفات الخام" />
        <Field label="ملاحظات">
          <textarea name="notes" rows={3} className={inputClass} />
        </Field>
      </Card>

      <ErrorNote message={state?.error} />
      <button disabled={pending} className={`${buttonClass} w-full sm:w-auto`}>
        {pending ? "جاري النشر..." : "انشر الطلب"}
      </button>
    </form>
  );
}
