"use client";

import { useActionState, useEffect, useState } from "react";
import { saveProfile } from "@/app/profile/actions";
import {
  CONTENT_TYPES, CURRENCIES, DIALECT_GROUPS, LOCATIONS, LOOK_TAGS, NICHES, PHOTO_SERVICES, SPECIALISTS, TRANSPORT, isProviderRole, isSpecialist,
} from "@/lib/constants";
import { buttonClass, Card, ErrorNote, Field, inputClass } from "@/components/ui";
import { LocationOptions } from "@/components/location-options";
import { WorksInput } from "@/components/works-input";
import { PhotoUpload } from "@/components/photo-upload";
import { PLATFORMS, platformOfUrl } from "@/lib/social";
import { PlatformIcon } from "@/components/social-links";

const MAIN_PLATFORMS = ["facebook", "instagram", "tiktok", "youtube", "behance", "linkedin"];

export type ProfileInitial = {
  id: string;
  role: string;
  avatar_url: string | null;
  cover_url: string | null;
  cover_position?: number | null;
  starting_price: number | null;
  price_currency: string | null;
  full_name: string;
  bio: string | null;
  governorate: string | null;
  area: string | null;
  accepts_travel: boolean;
  travel_governorates: string[];
  travel_fee: number | null;
  transport: string | null;
  free_revisions: number;
  brand_name: string | null;
  industry: string | null;
  social_links: string[];
  phone: string | null;
  payout_method: string | null;
  payout_number: string | null;
  payout_name: string | null;
  portfolio: string[];
  creator: {
    birth_year: number | null;
    gender: string | null;
    dialects: string[];
    niches: string[];
    content_types: string[];
    look_tags: string[];
    self_shoots: boolean;
    device: string | null;
    intro_video_url: string | null;
  } | null;
  skills?: string[] | null;
  photographer: {
    years_experience: number | null;
    equipment: string | null;
    services: string[];
    has_studio: boolean;
  } | null;
};

function CheckGroup({ name, options, selected }: { name: string; options: readonly string[]; selected: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <label
          key={o}
          className="cursor-pointer rounded-full border border-line bg-card px-3 py-1.5 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-brand-ink"
        >
          <input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} className="sr-only" />
          {o}
        </label>
      ))}
    </div>
  );
}

function Toggle({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={checked} className="h-5 w-5 accent-brand" />
      <span>{label}</span>
    </label>
  );
}

// One box per platform (a link or just the username) plus a box for any other links.
function SocialFields({ links }: { links: string[] }) {
  const byPlatform: Record<string, string> = {};
  const other: string[] = [];
  for (const l of links) {
    const p = platformOfUrl(l);
    if (p && !byPlatform[p.key]) byPlatform[p.key] = l;
    else other.push(l);
  }
  const box = (key: string) => {
    const p = PLATFORMS.find((x) => x.key === key)!;
    return (
      <label key={p.key} className="flex items-center gap-3 rounded-xl border border-line bg-card px-3 focus-within:border-brand">
        <PlatformIcon p={p} className="h-5 w-5 shrink-0" />
        <span className="sr-only">{p.label}</span>
        <input
          name={`social_${p.key}`}
          defaultValue={byPlatform[p.key] ?? ""}
          placeholder={`${p.label}: لينك أو @اسم`}
          dir="ltr"
          className="min-w-0 flex-1 bg-transparent py-3 text-left outline-none placeholder:text-right"
        />
      </label>
    );
  };
  const extra = PLATFORMS.filter((p) => !MAIN_PLATFORMS.includes(p.key));
  return (
    <Card className="space-y-4">
      <div>
        <h2 className="text-lg font-bold">حساباتك على السوشيال</h2>
        <p className="mt-1 text-sm text-muted">بتظهر كأيقونات في بروفايلك. اكتب اللينك أو اسم المستخدم بس.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">{MAIN_PLATFORMS.map(box)}</div>
      <details open={extra.some((p) => byPlatform[p.key]) || other.length > 0}>
        <summary className="cursor-pointer text-sm font-bold text-brand">منصات تانية وموقعك</summary>
        <div className="mt-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">{extra.map((p) => box(p.key))}</div>
          <Field label="لينكات تانية" hint="موقعك أو أي لينك تاني، لينك في كل سطر يبدأ بـ https://">
            <textarea name="social_other" defaultValue={other.join("\n")} rows={2} dir="ltr" className={inputClass} />
          </Field>
        </div>
      </details>
    </Card>
  );
}

// A short suggestion at the top of each step: what makes this part work for brands.
function Tip({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm leading-7">{children}</p>;
}

export function ProfileForm({ initial }: { initial: ProfileInitial }) {
  const [state, action, pending] = useActionState(saveProfile, undefined);
  const isCreator = initial.role === "creator";
  const isPhotographer = initial.role === "photographer";
  const specialist = isSpecialist(initial.role) ? SPECIALISTS[initial.role] : null;
  const isProvider = isProviderRole(initial.role);
  const c = initial.creator;
  const p = initial.photographer;

  // Short steps instead of one long page. Every step is saved before the next one opens,
  // so nothing is lost if someone leaves half way.
  const steps = [
    { key: "basic", title: "الأساسيات" },
    ...(isProvider ? [{ key: "details", title: isCreator ? "مجالك" : isPhotographer ? "خدماتك" : "مهاراتك" }, { key: "work", title: "شغلك وأسعارك" }] : []),
    { key: "contact", title: "التواصل" },
  ];
  const [step, setStep] = useState(0);
  const last = step === steps.length - 1;
  const show = (key: string) => (steps[step].key === key ? "space-y-6" : "hidden");

  // Move on after a step is saved, or back to the first step when the error is there.
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state?.saved) setStep(Math.min(step + 1, steps.length - 1));
    else if (state?.basic) setStep(0);
  }
  useEffect(() => window.scrollTo({ top: 0, behavior: "smooth" }), [step]);

  return (
    <form action={action} className="space-y-6">
      <ol className="flex gap-2" aria-label="خطوات البروفايل">
        {steps.map((s, i) => (
          <li key={s.key} className="flex-1">
            <button
              type="button"
              onClick={() => setStep(i)}
              aria-current={i === step ? "step" : undefined}
              className={`w-full border-t-4 pt-2 text-right text-xs font-bold sm:text-sm ${i <= step ? "border-brand text-ink" : "border-line text-muted"}`}
            >
              {i + 1}. {s.title}
            </button>
          </li>
        ))}
      </ol>

      <div className={show("basic")}>
      <Tip>
        <b>اقتراح:</b> صورة واضحة لوشك في إضاءة حلوة، ونبذة من سطرين: بتعمل إيه، ولمين، وإيه اللي يميزك. مش فاكر تكتب إيه؟ استخدم المساعد الذكي فوق.
      </Tip>
      <Card className="space-y-5">
        <h2 className="text-lg font-bold">البيانات الأساسية</h2>
        <PhotoUpload userId={initial.id} kind="avatar" name="avatar_url" initialUrl={initial.avatar_url} label="صورة البروفايل" />
        <PhotoUpload userId={initial.id} kind="cover" name="cover_url" initialUrl={initial.cover_url} initialPosition={initial.cover_position ?? 50} label="صورة الغلاف" />
        <Field label="الاسم">
          <input name="full_name" defaultValue={initial.full_name} className={inputClass} />
        </Field>
        <Field label="نبذة عنك" hint="سطرين عن نفسك وشغلك.">
          <textarea name="bio" defaultValue={initial.bio ?? ""} rows={3} className={inputClass} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="المحافظة أو الدولة" hint="لو برّه مصر، اختار دولتك واكتب مدينتك في المنطقة.">
            <select name="governorate" defaultValue={initial.governorate ?? ""} className={inputClass}>
              <option value="" disabled>اختار</option>
              <LocationOptions />
            </select>
          </Field>
          <Field label="المنطقة أو المدينة">
            <input name="area" defaultValue={initial.area ?? ""} className={inputClass} placeholder="مثلًا: مدينة نصر" />
          </Field>
        </div>
      </Card>

      {initial.role === "client" && (
        <Card className="space-y-5">
          <h2 className="text-lg font-bold">البراند</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="اسم البراند">
              <input name="brand_name" defaultValue={initial.brand_name ?? ""} className={inputClass} />
            </Field>
            <Field label="المجال">
              <input name="industry" defaultValue={initial.industry ?? ""} className={inputClass} placeholder="مثلًا: مستحضرات تجميل" />
            </Field>
          </div>
        </Card>
      )}
      </div>

      <div className={show("details")}>
      <Tip>
        <b>اقتراح:</b> اختار {isCreator ? "2 لـ 4 مجالات" : isPhotographer ? "الخدمات" : "المهارات"} انت أقوى فيها بس، مش كله. البراند بيثق في اللي متخصص، وبيدوّر بالمجال واللهجة.
      </Tip>
      {isCreator && (
        <Card className="space-y-5">
          <h2 className="text-lg font-bold">تفاصيل صانع المحتوى</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="سنة الميلاد" hint="اختياري، بيساعد البراندات تدوّر بالسن.">
              <input name="birth_year" type="number" defaultValue={c?.birth_year ?? ""} className={inputClass} />
            </Field>
            <Field label="النوع" hint="اختياري.">
              <select name="gender" defaultValue={c?.gender ?? ""} className={inputClass}>
                <option value="" disabled>اختار</option>
                <option value="female">أنثى</option>
                <option value="male">ذكر</option>
              </select>
            </Field>
          </div>
          <div className="space-y-3">
            <span className="block text-sm font-medium">اللهجات واللغات اللي بتتكلمها كويس</span>
            <span className="block text-xs text-muted">اختار كل اللي تقدر تعمل بيه فيديو بثقة. البراندات بتدوّر بيها.</span>
            {DIALECT_GROUPS.map((g) => (
              <div key={g.label} className="space-y-2 rounded-2xl border border-line p-3">
                <span className="block text-xs font-bold text-muted">{g.label}</span>
                <CheckGroup name="dialects" options={g.items} selected={c?.dialects ?? []} />
              </div>
            ))}
          </div>
          <Field label="المجالات"><CheckGroup name="niches" options={NICHES} selected={c?.niches ?? []} /></Field>
          <Field label="نوع المحتوى"><CheckGroup name="content_types" options={CONTENT_TYPES} selected={c?.content_types ?? []} /></Field>
          <Field label="الشكل والستايل" hint="اختار اللي يوصفك، عشان العملاء يلاقوك بسهولة.">
            <CheckGroup name="look_tags" options={LOOK_TAGS} selected={c?.look_tags ?? []} />
          </Field>
          <Toggle name="self_shoots" label="بصوّر نفسي" checked={c?.self_shoots ?? true} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="بتصوّر بأنهي جهاز؟">
              <input name="device" defaultValue={c?.device ?? ""} className={inputClass} placeholder="مثلًا: iPhone 15 Pro" />
            </Field>
          </div>
        </Card>
      )}

      {isPhotographer && (
        <Card className="space-y-5">
          <h2 className="text-lg font-bold">تفاصيل المصور</h2>
          <Field label="سنين الخبرة">
            <input name="years_experience" type="number" min={0} defaultValue={p?.years_experience ?? ""} className={inputClass} />
          </Field>
          <Field label="المعدات" hint="الكاميرات والعدسات والإضاءة والصوت.">
            <textarea name="equipment" defaultValue={p?.equipment ?? ""} rows={3} className={inputClass} />
          </Field>
          <Field label="الخدمات"><CheckGroup name="services" options={PHOTO_SERVICES} selected={p?.services ?? []} /></Field>
          <Toggle name="has_studio" label="عندي استوديو" checked={p?.has_studio ?? false} />
        </Card>
      )}

      {specialist && (
        <Card className="space-y-5">
          <h2 className="text-lg font-bold">مهاراتك</h2>
          <CheckGroup name="skills" options={specialist.skills} selected={initial.skills ?? []} />
        </Card>
      )}
      </div>

      <div className={show("work")}>
      <Tip>
        <b>اقتراح:</b> حط من 3 لـ 6 من أحسن شغلك، مش كل حاجة. عندك فولدر Drive؟ حط لينكه في المساعد الذكي فوق وهو يختار الأعمال ويكتبلها عناوين.
        وحط سعر «يبدأ من» حتى لو تقريبي: بيوضح للبراند من أول نظرة إنك في ميزانيته.
      </Tip>
      {isProvider && (
        <Card className="space-y-5">
          <h2 className="text-lg font-bold">الأعمال والسفر</h2>
          {isCreator && (
            <div className="space-y-2 rounded-2xl border-2 border-accent bg-accent/10 p-4">
              <span className="block font-bold">الفيديو التعريفي</span>
              <span className="block text-sm leading-6 text-muted">
                فيديو 15–30 ثانية بتعرّف فيه نفسك بصوتك. بيظهر كأول حاجة في بروفايلك، وهو أكتر حاجة بتخلي البراند يكلمك.
              </span>
              <input name="intro_video_url" type="url" defaultValue={c?.intro_video_url ?? ""} dir="ltr" placeholder="لينك الفيديو: تيك توك، إنستا، يوتيوب أو Drive" className={inputClass} />
            </div>
          )}
          <WorksInput userId={initial.id} initial={initial.portfolio} />
          <div className="grid gap-5 sm:grid-cols-[1fr_200px]">
            <Field label="أسعارك تبدأ من" hint="بيظهر على كارتك في صفحة التصفح.">
              <input name="starting_price" type="number" min={0} defaultValue={initial.starting_price ?? ""} className={inputClass} />
            </Field>
            <Field label="العملة" hint="لأسعارك وزيادة السفر.">
              <select name="price_currency" defaultValue={initial.price_currency ?? "EGP"} className={inputClass}>
                {Object.entries(CURRENCIES).map(([code, c]) => (
                  <option key={code} value={code}>{c.name} ({c.short})</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="المواصلات">
              <select name="transport" defaultValue={initial.transport ?? ""} className={inputClass}>
                <option value="">مش محدد</option>
                {Object.entries(TRANSPORT).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <Field label="عدد التعديلات المجانية">
              <input name="free_revisions" type="number" min={0} defaultValue={initial.free_revisions} className={inputClass} />
            </Field>
          </div>
          <Toggle name="accepts_travel" label="بقبل السفر لمحافظة أو دولة تانية" checked={initial.accepts_travel} />
          <Field label="الأماكن اللي بتقبل تسافر لها">
            <CheckGroup name="travel_governorates" options={LOCATIONS} selected={initial.travel_governorates} />
          </Field>
          <Field label="زيادة السفر (بنفس العملة)">
            <input name="travel_fee" type="number" min={0} defaultValue={initial.travel_fee ?? ""} className={inputClass} />
          </Field>
        </Card>
      )}
      </div>

      <div className={show("contact")}>
      <Tip>
        <b>اقتراح:</b> حط حسابات السوشيال اللي عليها شغلك، دي بتظهر كأيقونات في بروفايلك. رقمك وبيانات التحويل مش بتظهر لحد غير بعد الاتفاق.
      </Tip>
      <SocialFields links={initial.social_links} />

      <Card className="space-y-5">
        <h2 className="text-lg font-bold">التواصل والتحويل</h2>
        <p className="text-sm text-muted">
          البيانات دي مش بتظهر لحد غير الطرف التاني بعد ما الاتفاق يتم.
        </p>
        <Field label="رقم التليفون">
          <input name="phone" type="tel" defaultValue={initial.phone ?? ""} dir="ltr" className={inputClass} />
        </Field>
        {initial.role !== "client" && (
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="وسيلة التحويل">
              <input name="payout_method" defaultValue={initial.payout_method ?? ""} className={inputClass} placeholder="فودافون كاش أو إنستاباي" />
            </Field>
            <Field label="رقم التحويل">
              <input name="payout_number" defaultValue={initial.payout_number ?? ""} dir="ltr" className={inputClass} />
            </Field>
            <Field label="الاسم على الحساب" hint="لازم يطابق البطاقة.">
              <input name="payout_name" defaultValue={initial.payout_name ?? ""} className={inputClass} />
            </Field>
          </div>
        )}
      </Card>

      </div>

      <input type="hidden" name="continue" value={last ? "0" : "1"} />
      <div className="sticky bottom-20 z-20 space-y-2 rounded-2xl border border-line bg-surface/95 p-3 shadow-lg backdrop-blur md:bottom-4">
        <ErrorNote message={state?.error} />
        <div className="flex items-center gap-3">
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className="rounded-full border border-line px-5 py-3 font-bold hover:border-brand">
              رجوع
            </button>
          )}
          <button disabled={pending} className={`${buttonClass} flex-1 sm:flex-none`}>
            {pending ? "جاري الحفظ..." : last ? "احفظ وشوف بروفايلك" : "احفظ وكمّل"}
          </button>
          <span className="mr-auto text-sm text-muted">
            {step + 1} من {steps.length}
          </span>
        </div>
      </div>
    </form>
  );
}
