"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signup } from "@/app/auth/actions";
import { ROLES } from "@/lib/constants";
import { buttonClass, ErrorNote, Field, inputClass } from "@/components/ui";

export function SignupForm({ defaultRole }: { defaultRole: string }) {
  const [state, action, pending] = useActionState(signup, undefined);

  return (
    <form action={action} className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">نوع الحساب</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(ROLES).map(([value, label]) => (
            <label
              key={value}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-card px-4 py-3 has-[:checked]:border-brand has-[:checked]:bg-brand/5"
            >
              <input type="radio" name="role" value={value} defaultChecked={value === defaultRole} required className="accent-brand" />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="الاسم" hint="لو براند، اكتب اسمك واسم البراند هتضيفه بعدين.">
        <input name="full_name" required className={inputClass} autoComplete="name" />
      </Field>
      <Field label="رقم الموبايل" hint="مصري يبدأ بـ 01، أو بكود دولتك زي +971. مش بيظهر لحد غير الطرف التاني بعد الاتفاق.">
        <input
          name="phone"
          type="tel"
          required
          dir="ltr"
          pattern="(01[0125][0-9]{8}|\+[1-9][0-9]{7,14})"
          maxLength={16}
          placeholder="01XXXXXXXXX أو +9715XXXXXXXX"
          className={inputClass}
          autoComplete="tel"
        />
      </Field>
      <Field label="الإيميل">
        <input name="email" type="email" required dir="ltr" className={inputClass} autoComplete="email" />
      </Field>
      <Field label="الباسورد" hint="8 حروف أو أكتر.">
        <input name="password" type="password" minLength={8} required dir="ltr" className={inputClass} autoComplete="new-password" />
      </Field>

      <label className="flex cursor-pointer items-start gap-3 text-sm leading-6">
        <input type="checkbox" name="accept_terms" required className="mt-1 h-5 w-5 accent-brand" />
        <span>
          موافق على <Link href="/terms" target="_blank" className="text-brand underline">الشروط والأحكام</Link> و
          <Link href="/privacy" target="_blank" className="text-brand underline">سياسة الخصوصية</Link>، وسني 18 سنة أو أكتر.
        </span>
      </label>

      <ErrorNote message={state?.error} />

      <button disabled={pending} className={`${buttonClass} w-full`}>
        {pending ? "جاري التسجيل..." : "اعمل الحساب"}
      </button>
      <p className="text-center text-sm text-muted">
        عندك حساب؟{" "}
        <Link href="/login" className="font-medium text-brand">
          ادخل
        </Link>
      </p>
    </form>
  );
}
