// Turns a stored notification into a line of text and a link.

import { money } from "@/lib/constants";

type Payload = { conversation_id?: string; kind?: string; job_id?: string; deal_id?: string; title?: string; total?: number; amount?: number; status?: string; rating?: number; currency?: string };

const DEAL_STATUS_TEXT: Record<string, string> = {
  in_progress: "بدأ الشغل في الصفقة",
  delivered: "الشغل اتسلم، راجعه",
  revisions: "العميل طلب تعديلات",
  completed: "الصفقة اكتملت، قيّم التجربة",
  cancelled: "الصفقة اتلغت",
  disputed: "اتفتح بلاغ على الصفقة",
};

export function describe(type: string, p: Payload): { text: string; href: string } {
  const job = p.job_id ? `/jobs/${p.job_id}` : "/dashboard";
  const deal = p.deal_id ? `/deals/${p.deal_id}` : "/dashboard";
  switch (type) {
    case "new_offer":
      return { text: `جالك عرض جديد بـ ${money(p.total, p.currency)} على "${p.title}"`, href: job };
    case "offer_updated":
      return { text: `عرض اتعدّل على "${p.title}"`, href: job };
    case "offer_accepted":
      return { text: `عرضك على "${p.title}" اتقبل! افتح الصفقة`, href: job };
    case "offer_rejected":
      return { text: `عرضك على "${p.title}" اترفض`, href: job };
    case "offer_countered":
      return { text: `العميل طلب تعديل عرضك على "${p.title}"`, href: job };
    case "deal_created":
      return { text: "صفقة جديدة اتعملت معاك", href: deal };
    case "deal_status":
      return { text: DEAL_STATUS_TEXT[p.status ?? ""] ?? "الصفقة اتحدّثت", href: deal };
    case "payment_logged":
      return { text: `العميل سجّل دفعة ${money(p.amount, p.currency)}، أكّد استلامها`, href: deal };
    case "payment_confirmed":
      return { text: `الدفعة ${money(p.amount, p.currency)} اتأكد استلامها`, href: deal };
    case "payment_not_received":
      return { text: `الطرف التاني بيقول إن دفعة ${money(p.amount, p.currency)} موصلتش`, href: deal };
    case "message":
      return { text: "عندك رسايل جديدة", href: p.deal_id ? deal : job };
    case "invite":
      return { text: `اتدعيت تقدّم على طلب "${p.title}"`, href: job };
    case "review":
      return { text: `اتقيّمت ${p.rating} من 5`, href: "/dashboard" };
    case "verification_verified":
      return { text: "هويتك اتوثّقت!", href: "/profile/edit" };
    case "dm": {
      const href = `/messages/${p.conversation_id}`;
      if (p.kind === "offer") return { text: "جالك عرض جديد في الرسايل", href };
      if (p.kind === "accepted") return { text: "عرضك اتقبل واتعملت صفقة!", href };
      if (p.kind === "declined") return { text: "عرضك في الرسايل اترفض", href };
      return { text: "عندك رسالة جديدة", href };
    }
    case "trusted_approved":
      return { text: "مبروك! حسابك خد العلامة الزرقاء 🔵", href: "/profile/edit" };
    case "trusted_rejected":
      return { text: "طلب العلامة الزرقاء ماتقبلش المرة دي", href: "/profile/edit" };
    case "profile_incomplete":
      return { text: "بروفايلك ناقصه حاجات بسيطة: كمّله في دقيقتين عشان البراندات تلاقيك", href: "/profile/edit" };
    case "trusted_request":
      return { text: "طلب جديد للعلامة الزرقاء", href: "/admin" };
    case "verification_rejected":
      return { text: "طلب التوثيق اترفض، ارفع صورة أوضح", href: "/profile/edit" };
    default:
      return { text: "تحديث جديد", href: "/dashboard" };
  }
}
