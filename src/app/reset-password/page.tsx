"use client";

import { useActionState } from "react";
import { updatePassword } from "@/app/auth/actions";
import { buttonClass, Card, ErrorNote, Field, inputClass } from "@/components/ui";

// Reached from the reset email (the callback signs the user in first).
export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState(updatePassword, undefined);
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-5 py-12">
      <h1 className="mb-6 text-5xl">باسورد جديد</h1>
      <Card>
        <form action={action} className="space-y-5">
          <Field label="الباسورد الجديد" hint="8 حروف أو أكتر.">
            <input name="password" type="password" minLength={8} required dir="ltr" autoComplete="new-password" className={inputClass} />
          </Field>
          <Field label="اكتبه تاني">
            <input name="confirm" type="password" minLength={8} required dir="ltr" autoComplete="new-password" className={inputClass} />
          </Field>
          <ErrorNote message={state?.error} />
          <button disabled={pending} className={`${buttonClass} w-full`}>{pending ? "جاري الحفظ..." : "احفظ الباسورد"}</button>
        </form>
      </Card>
    </main>
  );
}
