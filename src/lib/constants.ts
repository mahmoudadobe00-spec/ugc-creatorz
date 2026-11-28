export const ROLES = {
  client: "عميل أو براند",
  creator: "صانع محتوى UGC",
  photographer: "مصور",
  guardian: "ولي أمر (لطفل صانع محتوى)",
} as const;

export type Role = keyof typeof ROLES | "admin";

export const GOVERNORATES = [
  "القاهرة", "الجيزة", "الإسكندرية", "القليوبية", "الشرقية", "الدقهلية", "الغربية", "المنوفية",
  "البحيرة", "كفر الشيخ", "دمياط", "بورسعيد", "الإسماعيلية", "السويس", "الفيوم", "بني سويف",
  "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر", "أسوان", "البحر الأحمر", "الوادي الجديد",
  "مطروح", "شمال سيناء", "جنوب سيناء",
] as const;

export const NICHES = ["تجميل", "عناية بالبشرة", "أكل ومطاعم", "ملابس وموضة", "تطبيقات وتكنولوجيا", "رياضة", "منتجات منزلية", "أطفال", "سفر"];
export const CONTENT_TYPES = ["Unboxing", "ريفيو", "تمثيل إعلان", "فويس أوفر", "Before / After", "شرح استخدام"];
export const DIALECTS = ["مصري قاهري", "صعيدي", "سكندري", "عربي فصحى", "إنجليزي"];
export const LOOK_TAGS = ["محجبة", "غير محجبة", "ملتحي", "كاجوال", "رسمي", "رياضي", "شعر طويل", "شعر قصير"];
export const PHOTO_SERVICES = ["تصوير فيديو", "تصوير منتجات", "مونتاج", "تلوين", "تصوير بالموبايل"];

export const JOB_NEED = { creator: "صانع محتوى", photographer: "مصور", both: "صانع محتوى ومصور" } as const;
export const PRODUCT_DELIVERY = { shipped: "هيتشحن", by_hand: "استلام باليد", at_client: "التصوير عند العميل" } as const;
export const SHOOT_LOCATION = {
  creator_home: "بيت صانع المحتوى",
  client_place: "مكان العميل",
  studio: "استوديو",
  outdoor: "برا (لوكيشن خارجي)",
} as const;
export const USAGE = { organic: "نشر عادي على الصفحات", paid_ads: "إعلانات ممولة" } as const;
export const OFFER_STATUS = {
  pending: "في انتظار رد العميل",
  accepted: "اتقبل",
  rejected: "اترفض",
  countered: "العميل طلب تعديل",
  withdrawn: "اتسحب",
} as const;
export const DEAL_STATUS = {
  agreed: "متفق عليه",
  in_progress: "في الشغل",
  delivered: "اتسلم",
  revisions: "تعديلات",
  completed: "مكتمل",
  cancelled: "ملغي",
  disputed: "فيه بلاغ",
} as const;

export const label = <T extends Record<string, string>>(map: T, key: string | null | undefined) =>
  key && key in map ? map[key as keyof T] : "—";

export const TRANSPORT = {
  included: "مضافة في السعر",
  separate: "بتتحسب لوحدها",
  client: "على العميل",
} as const;
