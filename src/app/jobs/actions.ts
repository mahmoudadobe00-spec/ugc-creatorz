"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";
import { COLLAB_TYPE, LOCATIONS, COMPENSATION, CURRENCIES, JOB_NEED, PAID, PRODUCT_DELIVERY, SHOOT_LOCATION, TRANSPORT, USAGE } from "@/lib/constants";
import type { FormState } from "@/app/auth/actions";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;
const num = (f: FormData, k: string) => {
  const v = text(f, k);
  return v === null ? null : Number(v);
};
const oneOf = <T extends Record<string, string>>(map: T, v: string | null) => (v && v in map ? v : null);

async function requireUser() {
  const supabase = await createClient();
  const user = await currentUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

// Reads and checks the job form. `keepImages` are photos already on the job (allowed as they are).
function parseJob(form: FormData, userId: string, keepImages: string[] = []): { error: string } | { fields: Record<string, unknown> } {
  const title = text(form, "title");
  const product = text(form, "product");
  const deliverables = text(form, "deliverables");
  const need = oneOf(JOB_NEED, text(form, "need"));
  const location = oneOf(SHOOT_LOCATION, text(form, "location"));
  const governorate = text(form, "governorate");
  const budgetMin = num(form, "budget_min");
  const budgetMax = num(form, "budget_max");
  const deadline = text(form, "deadline");
  const compensation = oneOf(COMPENSATION, text(form, "compensation")) ?? "cash";
  const collabType = oneOf(COLLAB_TYPE, text(form, "collab_type")) ?? "one_time";
  // Gift or free-service jobs only get organic posting rights.
  const usage = PAID.includes(compensation) ? oneOf(USAGE, text(form, "usage")) ?? "organic" : "organic";

  if (!title || !product || !deliverables) return { error: "اكتب العنوان والمنتج والمطلوب تسليمه." };
  if (!need || !location) return { error: "اختار نوع المطلوب ومكان التصوير." };
  if (!governorate || !(LOCATIONS as readonly string[]).includes(governorate)) return { error: "اختار المحافظة أو الدولة." };
  if (budgetMin == null || budgetMax == null || budgetMin <= 0 || budgetMax < budgetMin) {
    return { error: "الميزانية لازم تكون أرقام، والحد الأقصى أكبر من أو يساوي الحد الأدنى." };
  }
  if (!deadline || deadline < new Date().toISOString().slice(0, 10)) return { error: "اختار معاد تسليم في المستقبل." };

  const ownPrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${userId}/`;
  const images = form.getAll("images").map(String).filter(Boolean).slice(0, 6);
  if (images.some((u) => !u.startsWith(ownPrefix) && !keepImages.includes(u))) return { error: "الصور لازم تترفع من هنا." };
  const referenceLinks = String(form.get("reference_links") ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  if (referenceLinks.some((l) => !/^https?:\/\/\S+$/i.test(l))) return { error: "كل لينك ريفرنس لازم يبدأ بـ https://" };

  return {
    fields: {
      title,
      need,
      product,
      product_delivery: oneOf(PRODUCT_DELIVERY, text(form, "product_delivery")),
      product_returned: form.get("product_returned") === "on",
      deliverables,
      script_by_client: form.get("script_by_client") === "on",
      age_min: num(form, "age_min"),
      age_max: num(form, "age_max"),
      gender: text(form, "gender"),
      dialect: text(form, "dialect"),
      niche: text(form, "niche"),
      wants_children: form.get("wants_children") === "on",
      location,
      governorate,
      area: text(form, "area"),
      transport_by: oneOf(TRANSPORT, text(form, "transport_by")),
      budget_min: budgetMin,
      budget_max: budgetMax,
      deadline,
      usage,
      usage_months: usage === "paid_ads" ? num(form, "usage_months") : null,
      raw_files: form.get("raw_files") === "on",
      notes: text(form, "notes"),
      images,
      description: text(form, "description"),
      reference_links: referenceLinks,
      compensation,
      collab_type: collabType,
      currency: (() => {
        const c = text(form, "currency");
        return c && c in CURRENCIES ? c : "EGP";
      })(),
    },
  };
}

export async function createJob(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const parsed = parseJob(form, user.id);
  if ("error" in parsed) return parsed;

  const { data, error } = await supabase
    .from("jobs")
    .insert({ ...parsed.fields, client_id: user.id })
    .select("id")
    .single();

  if (error || !data) {
    console.error("createJob failed:", error?.message);
    return { error: "حصلت مشكلة في نشر الطلب. اتأكد إن حسابك حساب عميل." };
  }
  redirect(`/jobs/${data.id}`);
}

export async function updateJob(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const jobId = text(form, "job_id");
  const { data: job } = await supabase.from("jobs").select("id, client_id, images").eq("id", jobId).maybeSingle();
  if (!job || job.client_id !== user.id) return { error: "الطلب ده مش بتاعك." };

  const parsed = parseJob(form, user.id, job.images ?? []);
  if ("error" in parsed) return parsed;
  const { error } = await supabase.from("jobs").update(parsed.fields).eq("id", job.id).eq("client_id", user.id);
  if (error) {
    console.error("updateJob failed:", error.message);
    return { error: "مقدرناش نحفظ التعديلات." };
  }
  revalidatePath(`/jobs/${job.id}`);
  redirect(`/jobs/${job.id}`);
}

export async function deleteJob(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const jobId = text(form, "job_id");
  if (!jobId) return { error: "الطلب مش موجود." };
  const { count } = await supabase.from("deals").select("id", { count: "exact", head: true }).eq("job_id", jobId);
  // A job with a deal can only be closed (the database enforces this too).
  if (count) return { error: "الطلب ده عليه صفقة، فمينفعش يتمسح. تقدر تقفله بدل كده." };
  const { error } = await supabase.from("jobs").delete().eq("id", jobId).eq("client_id", user.id);
  if (error) {
    console.error("deleteJob failed:", error.message);
    return { error: "مقدرناش نمسح الطلب. جرّب تاني." };
  }
  redirect("/dashboard");
}

export async function inviteToJob(form: FormData) {
  const { supabase, user } = await requireUser();
  const jobId = text(form, "job_id");
  const invitee = text(form, "invitee_id");
  if (!jobId || !invitee) return;
  const { data: job } = await supabase.from("jobs").select("client_id").eq("id", jobId).maybeSingle();
  if (job?.client_id !== user.id) return;
  const { error } = await supabase.from("job_invites").insert({ job_id: jobId, invitee_id: invitee });
  if (error && error.code !== "23505") console.error("invite failed:", error.message);
  revalidatePath(`/u/${invitee}`);
}

export async function submitOffer(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const jobId = text(form, "job_id");
  const offerId = text(form, "offer_id");
  const basePrice = num(form, "base_price");
  const deliveryDate = text(form, "delivery_date");

  if (!jobId) return { error: "الطلب مش موجود." };
  if (!basePrice || basePrice <= 0) return { error: "اكتب السعر الأساسي." };
  if (!deliveryDate) return { error: "اختار معاد التسليم." };

  const fields = {
    base_price: basePrice,
    transport_fee: num(form, "transport_fee") ?? 0,
    travel_fee: num(form, "travel_fee") ?? 0,
    usage_fee: num(form, "usage_fee") ?? 0,
    deposit_percent: Math.min(100, Math.max(0, num(form, "deposit_percent") ?? 0)),
    delivery_date: deliveryDate,
    free_revisions: num(form, "free_revisions") ?? 1,
    message: text(form, "message"),
  };

  const { error } = offerId
    ? await supabase.from("offers").update({ ...fields, status: "pending" }).eq("id", offerId).eq("applicant_id", user.id)
    : await supabase.from("offers").insert({ ...fields, job_id: jobId, applicant_id: user.id, child_id: text(form, "child_id") });

  if (error) {
    console.error("submitOffer failed:", error.message);
    if (error.code === "23505") return { error: "إنت مقدّم عرض على الطلب ده قبل كده." };
    return { error: "مقدرناش نحفظ العرض. ممكن الطلب اتقفل أو العرض اتقبل خلاص." };
  }
  revalidatePath(`/jobs/${jobId}`);
  return undefined;
}

export async function withdrawOffer(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const offerId = text(form, "offer_id");
  const jobId = text(form, "job_id");
  const { error } = await supabase.from("offers").update({ status: "withdrawn" }).eq("id", offerId).eq("applicant_id", user.id);
  if (error) {
    console.error("withdrawOffer failed:", error.message);
    return { error: "مقدرناش نسحب العرض. ممكن يكون اتقبل خلاص." };
  }
  revalidatePath(`/jobs/${jobId}`);
  return undefined;
}

export async function decideOffer(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const offerId = text(form, "offer_id");
  const decision = text(form, "decision");
  const note = text(form, "note");
  if (!offerId || !decision || !["accepted", "rejected", "countered"].includes(decision)) return { error: "اختار قرارك على العرض." };
  if (decision === "countered" && !note) return { error: "اكتب التعديل اللي محتاجه في العرض، عشان صاحب العرض يعرف يعدّل إيه." };

  const { data: offer } = await supabase
    .from("offers")
    .select("id, job_id, applicant_id, total, status, jobs!inner(client_id)")
    .eq("id", offerId)
    .single();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (!offer || (offer as any).jobs.client_id !== user.id) return { error: "العرض ده مش على طلب بتاعك." };
  if (offer.status !== "pending") return { error: "العرض ده اتردّ عليه قبل كده." };

  const { error } = await supabase.from("offers").update({ status: decision }).eq("id", offerId);
  if (error) {
    console.error("decideOffer failed:", error.message);
    return { error: "مقدرناش نحفظ قرارك. جرّب تاني." };
  }

  // The requested change goes into the offer's chat thread, where the applicant sees it.
  if (decision === "countered" && note) {
    await supabase.from("messages").insert({ offer_id: offer.id, sender_id: user.id, body: `✏️ مطلوب تعديل في العرض:\n${note}` });
  }

  if (decision === "accepted") {
    const { error: dealError } = await supabase.from("deals").insert({
      offer_id: offer.id,
      job_id: offer.job_id,
      client_id: user.id,
      provider_id: offer.applicant_id,
      agreed_total: offer.total,
    });
    if (dealError) {
      console.error("deal insert failed:", dealError.message);
      return { error: "العرض اتقبل بس الصفقة ماتعملتش. كلّم الإدارة." };
    }
  }
  revalidatePath(`/jobs/${offer.job_id}`);
  return undefined;
}

export async function setJobStatus(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const jobId = text(form, "job_id");
  const status = text(form, "status");
  if (!jobId || (status !== "open" && status !== "closed")) return { error: "حصلت مشكلة. جرّب تاني." };
  const { error } = await supabase.from("jobs").update({ status }).eq("id", jobId).eq("client_id", user.id);
  if (error) {
    console.error("setJobStatus failed:", error.message);
    return { error: "مقدرناش نغيّر حالة الطلب. جرّب تاني." };
  }
  revalidatePath(`/jobs/${jobId}`);
  return undefined;
}
