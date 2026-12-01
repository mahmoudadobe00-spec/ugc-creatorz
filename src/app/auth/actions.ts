"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ROLES } from "@/lib/constants";

export type FormState = { error?: string } | undefined;

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const fullName = String(form.get("full_name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const role = String(form.get("role") ?? "");

  if (!fullName) return { error: "اكتب اسمك." };
  if (!(role in ROLES)) return { error: "اختار نوع الحساب." };
  if (password.length < 8) return { error: "الباسورد لازم يكون 8 حروف أو أكتر." };
  if (form.get("accept_terms") !== "on") return { error: "لازم توافق على الشروط والخصوصية." };
  // An Egyptian number (01…) or any international number with its country code (+971…).
  const raw = String(form.get("phone") ?? "").replace(/[\s()-]/g, "").replace(/^00/, "+");
  const phone = /^\+?20(1[0125][0-9]{8})$/.test(raw) ? raw.replace(/^\+?20/, "0") : raw;
  if (!/^01[0125][0-9]{8}$/.test(phone) && !/^\+[1-9][0-9]{7,14}$/.test(phone))
    return { error: "اكتب رقم موبايل صحيح: مصري يبدأ بـ 01، أو دولي بكود الدولة زي +971…" };

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { role, full_name: fullName, phone },
      emailRedirectTo: `${origin}/auth/callback?next=/profile/edit`,
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already")) return { error: "الإيميل ده متسجّل قبل كده. جرّب تدخل." };
    return { error: "حصلت مشكلة في التسجيل. جرّب تاني." };
  }

  if (data.session) redirect("/profile/edit");
  redirect("/signup/check-email");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });

  if (error) {
    console.error("login failed:", error.code, error.message);
    if (error.code === "email_not_confirmed") return { error: "أكّد إيميلك الأول من الرسالة اللي وصلتلك." };
    return { error: "الإيميل أو الباسورد غلط." };
  }
  // Back to the page that asked for the login; only paths on this site.
  const next = String(form.get("next") ?? "");
  let dest = "/dashboard";
  // No control characters or backslashes (browsers drop or rewrite them, turning "/\t/x" into "//x").
  if (/^\/[^/\\]/.test(next) && !/[\x00-\x1f\x7f\\]/.test(next)) {
    try {
      const u = new URL(next, "http://site.invalid");
      const out = u.pathname + u.search + u.hash;
      // Checked again after parsing: "/.//evil.com" normalizes to "//evil.com".
      if (u.origin === "http://site.invalid" && /^\/[^/\\]/.test(out)) dest = out;
    } catch {}
  }
  redirect(dest);
}

// Sends a reset link. Always answers the same way, so nobody can test which emails exist.
export async function requestPasswordReset(
  _: { error?: string; sent?: boolean } | undefined,
  form: FormData,
): Promise<{ error?: string; sent?: boolean } | undefined> {
  const email = String(form.get("email") ?? "").trim();
  if (!email) return { error: "اكتب إيميلك." };
  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });
  if (error) console.error("reset request failed:", error.code, error.message);
  return { sent: true };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 8) return { error: "الباسورد لازم يكون 8 حروف أو أكتر." };
  if (password !== confirm) return { error: "الباسوردين مش زي بعض." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "اللينك انتهى أو مش شغال. اطلب لينك جديد." };
  redirect("/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
