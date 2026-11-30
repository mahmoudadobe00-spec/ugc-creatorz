"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";

// Every admin action re-checks the role here; the database checks it again (is_admin()).
async function requireAdmin() {
  const supabase = await createClient();
  const user = await currentUser();
  if (!user) redirect("/login");
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "admin") redirect("/");
  return supabase;
}

const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function setVerification(form: FormData) {
  const supabase = await requireAdmin();
  const id = val(form, "profile_id");
  const decision = val(form, "decision");
  if (!id || (decision !== "verified" && decision !== "rejected")) return;
  await supabase.from("profiles").update({ verification: decision }).eq("id", id);
  await supabase.from("notifications").insert({ user_id: id, type: `verification_${decision}`, payload: {} });
  revalidatePath("/admin");
}

// Grants, refuses or removes the blue "trusted" badge.
export async function setTrusted(form: FormData) {
  const supabase = await requireAdmin();
  const id = val(form, "profile_id");
  const decision = val(form, "decision");
  if (!id || !decision || !["approved", "rejected", "none"].includes(decision)) return;
  await supabase
    .from("profiles")
    .update({ trusted: decision, trusted_at: decision === "approved" ? new Date().toISOString() : null })
    .eq("id", id);
  revalidatePath("/admin");
  revalidatePath(`/u/${id}`);
}

export async function verifyChild(form: FormData) {
  const supabase = await requireAdmin();
  const id = val(form, "child_id");
  const decision = val(form, "decision");
  if (!id) return;
  if (decision === "verified") {
    await supabase.from("children").update({ verified: true }).eq("id", id);
  } else {
    await supabase.from("children").update({ birth_cert_path: null, verified: false }).eq("id", id);
  }
  revalidatePath("/admin");
}

export async function setBan(form: FormData) {
  const supabase = await requireAdmin();
  const id = val(form, "profile_id");
  const ban = val(form, "ban") === "1";
  if (!id) return;
  await supabase.from("profiles").update({ is_banned: ban }).eq("id", id);
  revalidatePath("/admin");
}

export async function resolveReport(form: FormData) {
  const supabase = await requireAdmin();
  const id = val(form, "report_id");
  if (!id) return;
  await supabase.from("reports").update({ status: "resolved", admin_note: val(form, "note") || null }).eq("id", id);
  revalidatePath("/admin");
}
