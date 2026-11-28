"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/app/auth/actions";
import { buttonClass, Card, ErrorNote, Field, inputClass } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);

  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-5 py-12">
      <Link href="/" className="font-display text-3xl">UGC <span className="text-brand">CREATORZ</span></Link>
      <h1 className="mb-6 mt-8 text-5xl">نسيت الباسورد؟</h1>
      <Card>
        {state?.sent ? (
          <p className="leading-8">
            لو الإيميل ده متسجّل عندنا، هيوصلك لينك تغيّر بيه الباسورد. بص في الـ Spam لو مش لاقيه.
          </p>
        ) : (
          <form action={action} className="space-y-5">
            <p className="leading-7 text-muted">اكتب إيميلك وهنبعتلك لينك تعمل بيه باسورد جديد.</p>
            <Field label="الإيميل">
              <input name="email" type="email" required dir="ltr" autoComplete="email" className={inputClass} />
            </Field>
            <ErrorNote message={state?.error} />
            <button disabled={pending} className={`${buttonClass} w-full`}>{pending ? "جاري الإرسال..." : "ابعتلي اللينك"}</button>
          </form>
        )}
        <Link href="/login" className="mt-5 inline-block text-sm text-brand">← رجوع للدخول</Link>
      </Card>
    </main>
  );
}
