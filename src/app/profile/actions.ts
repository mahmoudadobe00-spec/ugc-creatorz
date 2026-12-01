"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";
import { CURRENCIES, LOCATIONS, SPECIALISTS, TRANSPORT, isProviderRole, isSpecialist } from "@/lib/constants";
import { platformOf, thumbnailOf } from "@/lib/media";
import { PLATFORMS, toPlatformUrl } from "@/lib/social";

const oneCurrency = (v: string | null) => (v && v in CURRENCIES ? v : "EGP");
import type { FormState } from "@/app/auth/actions";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;
const num = (f: FormData, k: string) => {
  const v = text(f, k);
  return v === null ? null : Number(v);
};
const list = (f: FormData, k: string) => f.getAll(k).map(String).filter(Boolean);
const lines = (f: FormData, k: string) =>
  String(f.get(k) ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

export async function requestVerification(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const user = await currentUser();
  if (!user) redirect("/login");
  const path = String(form.get("id_path") ?? "");
  if (!path.startsWith(`${user.id}/`)) return { error: "ارفع صورة البطاقة الأول." };

  const { error: privErr } = await supabase.from("profile_private").upsert({ id: user.id, id_document_path: path });
  if (privErr) return { error: "مقدرناش نحفظ الصورة. جرّب تاني." };
  const { error } = await supabase.from("profiles").update({ verification: "pending" }).eq("id", user.id);
  if (error) return { error: "مقدرناش نبعت الطلب. جرّب تاني." };
  revalidatePath("/profile/edit");
  return undefined;
}

// Asks the admins for the blue "trusted" badge (only after the ID is verified).
export async function requestTrusted(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const { data: me } = await supabase.from("profiles").select("verification, trusted").eq("id", user.id).single();
  if (me?.verification !== "verified") return { error: "وثّق هويتك الأول." };
  if (me.trusted !== "none" && me.trusted !== "rejected") return { error: "طلبك موجود بالفعل." };
  const note = String(form.get("note") ?? "").trim().slice(0, 500) || null;
  const { error } = await supabase.from("profiles").update({ trusted: "pending", trust_note: note }).eq("id", user.id);
  if (error) return { error: "مقدرناش نبعت الطلب. جرّب تاني." };
  revalidatePath("/profile/edit");
  return undefined;
}

// Saves a new profile or cover photo the moment it's uploaded, so it isn't lost if the form is never submitted.
export async function savePhoto(kind: "avatar" | "cover", url: string): Promise<{ error?: string }> {
  const user = await currentUser();
  if (!user) return { error: "الجلسة انتهت. سجّل دخول تاني." };
  const ownPrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${user.id}/`;
  if (!url.startsWith(ownPrefix) || (kind !== "avatar" && kind !== "cover")) return { error: "الصورة لازم تترفع من هنا." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update(kind === "avatar" ? { avatar_url: url } : { cover_url: url, cover_position: 50 })
    .eq("id", user.id);
  if (error) return { error: "الصورة اترفعت بس مقدرناش نحفظها. دوس احفظ البيانات تحت." };
  revalidatePath(`/u/${user.id}`);
  return {};
}

const previewTries = new Map<string, number[]>();

// The preview of a work link while it's being added: platform name and thumbnail.
export async function previewWork(url: string): Promise<{ platform: string; thumb: string | null }> {
  const user = await currentUser();
  if (!user || !/^https:\/\/\S+$/i.test(url) || url.length > 500) return { platform: "لينك", thumb: null };
  // At most 40 previews per user every 10 minutes.
  const now = Date.now();
  const recent = (previewTries.get(user.id) ?? []).filter((t) => now - t < 6e5);
  if (recent.length >= 40) return { platform: platformOf(url), thumb: null };
  previewTries.set(user.id, [...recent, now]);
  return { platform: platformOf(url), thumb: await thumbnailOf(url).catch(() => null) };
}

// saved: a middle step was stored and the form moves on; basic: the error is in the first step.
export type ProfileSaveState = { error?: string; saved?: number; basic?: boolean } | undefined;

export async function saveProfile(_: ProfileSaveState, form: FormData): Promise<ProfileSaveState> {
  const supabase = await createClient();
  const user = await currentUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role, avatar_url, cover_url").eq("id", user.id).single();
  if (!profile) return { error: "البروفايل مش موجود. جرّب تخرج وتدخل تاني." };
  const role = profile.role as string;
  const isProvider = isProviderRole(role);

  const fullName = text(form, "full_name");
  const governorate = text(form, "governorate");
  if (!fullName) return { error: "اكتب اسمك في الخطوة الأولى.", basic: true };
  if (!governorate || !(LOCATIONS as readonly string[]).includes(governorate)) return { error: "اختار المحافظة أو الدولة في الخطوة الأولى.", basic: true };

  // Each line is a link, optionally followed by " | a short title".
  const works = (isProvider ? lines(form, "portfolio") : []).map((l) => {
    const [url, ...title] = l.split("|");
    return { url: url.trim(), title: title.join("|").trim().slice(0, 120) || null };
  });
  const links = works.map((w) => w.url);
  if (links.some((l) => !/^https?:\/\//i.test(l))) return { error: "كل لينك لازم يبدأ بـ https://" };

  // Social accounts: one box per platform (link or username) plus any other links.
  const otherLinks = lines(form, "social_other");
  if (otherLinks.some((l) => !/^https?:\/\//i.test(l))) return { error: "اللينكات التانية لازم تبدأ بـ https://" };
  const socialLinks = [
    ...PLATFORMS.map((p) => toPlatformUrl(p, String(form.get(`social_${p.key}`) ?? ""))).filter((l): l is string => !!l),
    ...otherLinks,
  ].filter((l) => l.length <= 300 && !/\s/.test(l)).slice(0, 20);

  // Photos must be our own uploads inside this user's folder (or the photo already saved).
  const ownPrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${user.id}/`;
  const avatarUrl = text(form, "avatar_url");
  const coverUrl = text(form, "cover_url");
  const allowed = (u: string | null, current: string | null) => !u || u === current || u.startsWith(ownPrefix);
  if (!allowed(avatarUrl, profile.avatar_url) || !allowed(coverUrl, profile.cover_url)) {
    return { error: "الصورة لازم تترفع من هنا." };
  }

  const transport = text(form, "transport");
  const update: Record<string, unknown> = {
    avatar_url: avatarUrl,
    cover_url: coverUrl,
    cover_position: Math.min(100, Math.max(0, Math.round(Number(form.get("cover_position") ?? 50)) || 0)),
    full_name: fullName,
    bio: text(form, "bio"),
    governorate,
    area: text(form, "area"),
    social_links: socialLinks,
  };

  if (isProvider) {
    Object.assign(update, {
      accepts_travel: form.get("accepts_travel") === "on",
      travel_governorates: list(form, "travel_governorates"),
      travel_fee: num(form, "travel_fee"),
      transport: transport && transport in TRANSPORT ? transport : null,
      free_revisions: num(form, "free_revisions") ?? 1,
      starting_price: num(form, "starting_price"),
      price_currency: oneCurrency(text(form, "price_currency")),
    });
  }
  if (isSpecialist(role)) {
    const allowed: readonly string[] = SPECIALISTS[role].skills;
    update.skills = list(form, "skills").filter((s) => allowed.includes(s));
  }
  if (role === "client") {
    Object.assign(update, {
      brand_name: text(form, "brand_name"),
      industry: text(form, "industry"),
    });
  }

  const { error: profileError } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (profileError) return { error: "حصلت مشكلة في الحفظ. جرّب تاني." };

  const { error: privateError } = await supabase.from("profile_private").upsert({
    id: user.id,
    phone: text(form, "phone"),
    payout_method: text(form, "payout_method"),
    payout_number: text(form, "payout_number"),
    payout_name: text(form, "payout_name"),
  });
  if (privateError) return { error: "حصلت مشكلة في حفظ بيانات التواصل." };

  if (role === "creator") {
    const birthYear = num(form, "birth_year");
    const maxYear = new Date().getFullYear() - 18;
    if (birthYear !== null && (!birthYear || birthYear < 1940 || birthYear > maxYear)) {
      return { error: `سنة الميلاد لازم تكون ${maxYear} أو قبلها. الأطفال بيتسجلوا من حساب ولي الأمر.` };
    }
    const intro = text(form, "intro_video_url");
    if (intro && !/^https?:\/\//i.test(intro)) return { error: "لينك الفيديو التعريفي لازم يبدأ بـ https://" };
    const { error } = await supabase.from("creator_details").upsert({
      profile_id: user.id,
      birth_year: birthYear,
      gender: text(form, "gender"),
      dialects: list(form, "dialects"),
      niches: list(form, "niches"),
      content_types: list(form, "content_types"),
      look_tags: list(form, "look_tags"),
      self_shoots: form.get("self_shoots") === "on",
      device: text(form, "device"),
      intro_video_url: intro,
    });
    if (error) return { error: "حصلت مشكلة في حفظ تفاصيل صانع المحتوى." };
  }

  if (role === "photographer") {
    const { error } = await supabase.from("photographer_details").upsert({
      profile_id: user.id,
      years_experience: num(form, "years_experience"),
      equipment: text(form, "equipment"),
      services: list(form, "services"),
      has_studio: form.get("has_studio") === "on",
    });
    if (error) return { error: "حصلت مشكلة في حفظ تفاصيل المصور." };
  }

  if (isProvider) {
    await supabase.from("portfolio_items").delete().eq("owner_id", user.id).is("child_id", null);
    if (links.length) {
      const { error } = await supabase
        .from("portfolio_items")
        .insert(works.map((w) => ({ owner_id: user.id, url: w.url, title: w.title })));
      if (error) return { error: "حصلت مشكلة في حفظ الأعمال." };
    }
  }

  revalidatePath(`/u/${user.id}`);
  if (form.get("continue") === "1") return { saved: Date.now() };
  redirect(`/u/${user.id}`);
}
