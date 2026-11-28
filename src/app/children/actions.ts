"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/app/auth/actions";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;

async function requireGuardian() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "guardian") redirect("/dashboard");
  return { supabase, user };
}

export async function saveChild(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireGuardian();
  const childId = text(form, "child_id");
  const name = text(form, "display_name");
  const birthYear = Number(text(form, "birth_year"));
  const year = new Date().getFullYear();

  if (!name) return { error: "اكتب اسم الطفل الأول بس." };
  if (name.trim().split(/\s+/).length > 2) return { error: "اكتب الاسم الأول بس، من غير اسم العيلة." };
  if (!birthYear || birthYear <= year - 18 || birthYear > year) return { error: "سنة الميلاد لازم تكون لطفل تحت 18 سنة." };

  let existing: { avatar_url: string | null; birth_cert_path: string | null } | null = null;
  if (childId) {
    const { data } = await supabase.from("children").select("avatar_url, birth_cert_path, guardian_id").eq("id", childId).maybeSingle();
    if (!data || data.guardian_id !== user.id) return { error: "الطفل ده مش في حسابك." };
    existing = data;
  }

  // Child photos live in the private child-media bucket; we store the path inside the guardian's folder.
  const avatar = text(form, "avatar_url");
  if (avatar && avatar !== existing?.avatar_url && !/^[0-9a-f-]{36}\/[A-Za-z0-9._-]+$/.test(avatar)) return { error: "الصورة لازم تترفع من هنا." };
  if (avatar && !avatar.startsWith(`${user.id}/`)) return { error: "الصورة لازم تترفع من هنا." };
  const cert = text(form, "birth_cert_path");
  if (cert && cert !== existing?.birth_cert_path && !cert.startsWith(`${user.id}/`)) return { error: "شهادة الميلاد لازم تترفع من هنا." };

  const links = String(form.get("portfolio") ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  if (links.some((l) => !/^https?:\/\/\S+$/i.test(l))) return { error: "كل لينك لازم يبدأ بـ https://" };

  const fields = {
    display_name: name,
    birth_year: birthYear,
    gender: text(form, "gender"),
    look_tags: form.getAll("look_tags").map(String),
    bio: text(form, "bio"),
    avatar_url: avatar,
    birth_cert_path: cert,
  };

  const { data: saved, error } = childId
    ? await supabase.from("children").update(fields).eq("id", childId).select("id").single()
    : await supabase.from("children").insert({ ...fields, guardian_id: user.id }).select("id").single();
  if (error || !saved) {
    console.error("saveChild failed:", error?.message);
    return { error: "مقدرناش نحفظ بيانات الطفل." };
  }

  // Remove the replaced photo so it doesn't linger in storage.
  if (existing?.avatar_url && existing.avatar_url !== avatar) {
    await supabase.storage.from("child-media").remove([existing.avatar_url]);
  }

  await supabase.from("portfolio_items").delete().eq("owner_id", user.id).eq("child_id", saved.id);
  if (links.length) {
    await supabase.from("portfolio_items").insert(links.map((url) => ({ owner_id: user.id, child_id: saved.id, url })));
  }

  revalidatePath("/children");
  redirect("/children");
}

export async function deleteChild(form: FormData) {
  const { supabase, user } = await requireGuardian();
  const childId = text(form, "child_id");
  if (!childId) return;
  const { data: child } = await supabase.from("children").select("avatar_url").eq("id", childId).eq("guardian_id", user.id).maybeSingle();
  const { error } = await supabase.from("children").delete().eq("id", childId).eq("guardian_id", user.id);
  if (error) {
    console.error("deleteChild failed:", error.message);
    return;
  }
  if (child?.avatar_url) await supabase.storage.from("child-media").remove([child.avatar_url]);
  revalidatePath("/children");
}
