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

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { role, full_name: fullName },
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
  redirect("/profile/edit");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
