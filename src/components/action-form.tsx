"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/auth/actions";

// A form for a server action that shows the action's error message under its buttons.
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className}>
      {children}
      {state?.error && (
        <p role="alert" className="w-full text-sm text-red-300">
          {state.error}
        </p>
      )}
    </form>
  );
}

// Submit button that asks "متأكد؟" first when `confirm` is set, and shows it's working while the action runs.
export function SubmitButton({
  children,
  className,
  name,
  value,
  confirm: question,
  pendingText = "جاري...",
}: {
  children: ReactNode;
  className?: string;
  name?: string;
  value?: string;
  confirm?: string;
  pendingText?: string;
}) {
  const { pending, data } = useFormStatus();
  // In a form with several buttons, only the pressed one says it's working.
  const pressed = pending && (!name || data?.get(name) === value);
  return (
    <button
      name={name}
      value={value}
      disabled={pending}
      aria-busy={pressed}
      onClick={(e) => {
        if (question && !window.confirm(question)) e.preventDefault();
      }}
      className={`${className ?? ""} disabled:opacity-60`}
    >
      {pressed ? pendingText : children}
    </button>
  );
}
