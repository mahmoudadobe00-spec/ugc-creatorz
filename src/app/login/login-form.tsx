"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login } from "@/app/auth/actions";
import { buttonClass, ErrorNote, Field, inputClass } from "@/components/ui";

export function LoginForm({ notice, next }: { notice?: string; next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form action={action} className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}
      <Field label="الإيميل">
        <input name="email" type="email" required dir="ltr" className={inputClass} autoComplete="email" />
      </Field>
      <Field label="الباسورد">
        <input name="password" type="password" required dir="ltr" className={inputClass} autoComplete="current-password" />
      </Field>

      <Link href="/forgot-password" className="block text-sm text-muted hover:text-ink">نسيت الباسورد؟</Link>
      <ErrorNote message={state?.error ?? notice} />

      <button disabled={pending} className={`${buttonClass} w-full`}>
        {pending ? "جاري الدخول..." : "دخول"}
      </button>
      <p className="text-center text-sm text-muted">
        معندكش حساب؟{" "}
        <Link href="/signup" className="font-medium text-brand">
          اعمل حساب
        </Link>
      </p>
    </form>
  );
}
