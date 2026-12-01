"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";
import type { FormState } from "@/app/auth/actions";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;

async function requireUser() {
  const supabase = await createClient();
  const user = await currentUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

async function loadDeal(supabase: Awaited<ReturnType<typeof createClient>>, dealId: string) {
  const { data } = await supabase
    .from("deals")
    .select("id, offer_id, client_id, provider_id, agreed_total, status")
    .eq("id", dealId)
    .maybeSingle();
  return data;
}

// Client logs a transfer they made outside the platform, with the receipt already uploaded.
export async function logPayment(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const dealId = text(form, "deal_id");
  const kind = text(form, "kind");
  const amount = Number(text(form, "amount"));
  const method = text(form, "method");
  const receiptPath = text(form, "receipt_path");

  if (!dealId || !kind || !["deposit", "balance", "full"].includes(kind)) return { error: "اختار نوع الدفعة." };
  if (!amount || amount <= 0) return { error: "اكتب المبلغ." };
  if (!method) return { error: "اكتب وسيلة التحويل." };
  if (!receiptPath) return { error: "ارفع صورة الوصل الأول." };

  const deal = await loadDeal(supabase, dealId);
  if (!deal || deal.client_id !== user.id) return { error: "الصفقة دي مش بتاعتك." };

  const { data: paid } = await supabase.from("payments").select("amount, status").eq("deal_id", dealId).neq("status", "not_received");
  const already = (paid ?? []).reduce((s, p) => s + Number(p.amount), 0);
  if (already + amount > Number(deal.agreed_total)) {
    return { error: `المبلغ أكبر من الباقي. الباقي ${Number(deal.agreed_total) - already}.` };
  }

  const { error } = await supabase.from("payments").insert({
    deal_id: dealId, kind, amount, method, receipt_path: receiptPath, receipt_hash: "pending", created_by: user.id,
  });
  if (error) {
    console.error("logPayment failed:", error.message);
    if (error.code === "23505") return { error: "صورة الوصل دي اتسجلت قبل كده." };
    return { error: "مقدرناش نسجّل الدفعة. جرّب تاني." };
  }
  revalidatePath(`/deals/${dealId}`);
  return undefined;
}

// Provider answers whether the money arrived.
export async function answerPayment(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const paymentId = text(form, "payment_id");
  const answer = text(form, "answer");
  if (!paymentId || (answer !== "confirmed" && answer !== "not_received")) return { error: "اختار: استلمت ولا مستلمتش." };

  // Also enforced in the database (provider-only policy + pending-only trigger); checked here too.
  const { data: pay } = await supabase.from("payments").select("id, status, deal_id, deals(provider_id)").eq("id", paymentId).maybeSingle();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (!pay || (pay as any).deals?.provider_id !== user.id) return { error: "الدفعة دي مش ليك." };
  if (pay.status !== "pending") return { error: "الدفعة دي اتردّ عليها قبل كده." };

  const { error } = await supabase.from("payments").update({ status: answer }).eq("id", paymentId).eq("status", "pending");
  if (error) {
    console.error("answerPayment failed:", error.message);
    return { error: "مقدرناش نحفظ ردّك. جرّب تاني." };
  }
  revalidatePath(`/deals/${pay.deal_id}`);
  return undefined;
}

// Status moves (the database guard decides who may do which move).
export async function setDealStatus(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const dealId = text(form, "deal_id");
  const status = text(form, "status");
  if (!dealId || !status) return { error: "حصلت مشكلة. جرّب تاني." };

  const deal = await loadDeal(supabase, dealId);
  if (!deal) return { error: "الصفقة مش موجودة." };

  const { error } = await supabase.from("deals").update({ status }).eq("id", dealId);
  if (error) {
    console.error("setDealStatus failed:", error.message);
    return { error: "مقدرناش نحدّث الصفقة. ممكن تكون حالتها اتغيرت، اعمل ريفرش للصفحة." };
  }

  // Delivery and revision notes go into the chat so both sides keep the history.
  const note = text(form, "note");
  const link = text(form, "link");
  const safeLink = link && /^https?:\/\/\S+$/i.test(link) ? link : null;
  const body =
    status === "delivered"
      ? `📦 تم التسليم${safeLink ? `\n${safeLink}` : ""}${note ? `\n${note}` : ""}`
      : status === "revisions"
        ? `✏️ مطلوب تعديلات${note ? `:\n${note}` : ""}`
        : status === "completed"
          ? "✅ العميل وافق على التسليم، والصفقة اكتملت."
          : status === "in_progress"
            ? "🎬 بدأ الشغل."
            : status === "cancelled"
              ? `❌ الصفقة اتلغت${note ? `: ${note}` : ""}`
              : null;
  if (body) await supabase.from("messages").insert({ offer_id: deal.offer_id, sender_id: user.id, body });

  revalidatePath(`/deals/${dealId}`);
  return undefined;
}

export async function leaveReview(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const dealId = text(form, "deal_id");
  const rating = Number(text(form, "rating"));
  if (!dealId || !(rating >= 1 && rating <= 5)) return { error: "اختار عدد النجوم." };

  const deal = await loadDeal(supabase, dealId);
  if (!deal || (deal.client_id !== user.id && deal.provider_id !== user.id)) return { error: "الصفقة دي مش بتاعتك." };
  if (deal.status !== "completed") return { error: "التقييم بيتفتح بعد ما الصفقة تكتمل." };
  const reviewee = deal.client_id === user.id ? deal.provider_id : deal.client_id;

  const { error } = await supabase.from("reviews").insert({
    deal_id: dealId, reviewer_id: user.id, reviewee_id: reviewee, rating, comment: text(form, "comment"),
  });
  if (error) return { error: error.code === "23505" ? "إنت قيّمت الصفقة دي قبل كده." : "مقدرناش نحفظ التقييم." };
  revalidatePath(`/deals/${dealId}`);
  return undefined;
}

export async function openDispute(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const dealId = text(form, "deal_id");
  const reason = text(form, "reason");
  if (!dealId || !reason) return { error: "اختار سبب البلاغ." };

  const deal = await loadDeal(supabase, dealId);
  if (!deal || (deal.client_id !== user.id && deal.provider_id !== user.id)) return { error: "الصفقة دي مش بتاعتك." };
  const other = deal.client_id === user.id ? deal.provider_id : deal.client_id;

  const { error } = await supabase.from("reports").insert({
    deal_id: dealId, reporter_id: user.id, reported_id: other, reason, details: text(form, "details"),
  });
  if (error) return { error: "مقدرناش نبعت البلاغ." };
  await supabase.from("deals").update({ status: "disputed" }).eq("id", dealId);
  await supabase.from("messages").insert({ offer_id: deal.offer_id, sender_id: user.id, body: `🚩 اتفتح بلاغ: ${reason}. الإدارة هتراجع.` });
  revalidatePath(`/deals/${dealId}`);
  return undefined;
}
