export const ROLES = {
  client: "عميل أو براند",
  creator: "صانع محتوى UGC",
  photographer: "مصور",
  scriptwriter: "كاتب سكريبت",
  copywriter: "كوبي رايتر",
  editor: "مونتير / فيديو إديتور",
  voiceover: "فويس أوفر",
  designer: "مصمم جرافيك",
  guardian: "ولي أمر (لطفل صانع محتوى)",
} as const;

// The newer specialties: each one is its own section on the site, with its own skills to pick from.
export const SPECIALISTS = {
  scriptwriter: {
    title: "كتّاب السكريبت",
    subtitle: "سكريبتات وهوكس لإعلانات UGC والريلز",
    skills: ["سكريبت إعلان UGC", "سكريبت ريلز وتيك توك", "هوكس", "ستوري بورد", "أفكار حملات", "سكريبت يوتيوب"],
  },
  copywriter: {
    title: "الكوبي رايترز",
    subtitle: "كلام بيبيع: إعلانات وكابشنز وصفحات",
    skills: ["كابشنز سوشيال", "إعلانات ممولة", "صفحات هبوط", "إيميلات تسويقية", "وصف منتجات", "سلوجانز وأسماء"],
  },
  editor: {
    title: "المونتيرين",
    subtitle: "مونتاج ريلز وإعلانات وموشن",
    skills: ["مونتاج ريلز وتيك توك", "مونتاج إعلانات", "موشن جرافيك", "تلوين", "ساوند ديزاين", "ترجمة وسبتايتل"],
  },
  voiceover: {
    title: "الفويس أوفر",
    subtitle: "أصوات لإعلانك بلهجات ولغات مختلفة",
    skills: ["فويس أوفر إعلاني", "تعليق صوتي", "دوبلاج", "بودكاست", "صوت شخصيات", "IVR ورسائل صوتية"],
  },
  designer: {
    title: "المصممين",
    subtitle: "تصميم سوشيال وهوية وثامبنيلز",
    skills: ["تصميم سوشيال ميديا", "هوية بصرية", "ثامبنيلز", "تصميم إعلانات", "باكدجنج", "UI للتطبيقات"],
  },
} as const;
export type Specialist = keyof typeof SPECIALISTS;
export const isSpecialist = (role: string | null | undefined): role is Specialist => !!role && role in SPECIALISTS;
export const ALL_SKILLS = [...new Set(Object.values(SPECIALISTS).flatMap((s) => s.skills))];

// Everyone who offers a service and can receive offers from brands.
export const PROVIDER_ROLES = ["creator", "photographer", ...Object.keys(SPECIALISTS)] as string[];
export const isProviderRole = (role: string | null | undefined) => !!role && PROVIDER_ROLES.includes(role);

export type Role = keyof typeof ROLES | "admin";

export const GOVERNORATES = [
  "القاهرة", "الجيزة", "الإسكندرية", "القليوبية", "الشرقية", "الدقهلية", "الغربية", "المنوفية",
  "البحيرة", "كفر الشيخ", "دمياط", "بورسعيد", "الإسماعيلية", "السويس", "الفيوم", "بني سويف",
  "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر", "أسوان", "البحر الأحمر", "الوادي الجديد",
  "مطروح", "شمال سيناء", "جنوب سيناء",
] as const;

// Outside Egypt the location is the country; the city goes in the area field.
export const COUNTRIES = [
  "السعودية", "الإمارات", "الكويت", "قطر", "البحرين", "عُمان", "الأردن", "لبنان", "سوريا", "فلسطين", "العراق", "اليمن",
  "ليبيا", "تونس", "الجزائر", "المغرب", "السودان", "تركيا", "المملكة المتحدة", "ألمانيا", "فرنسا", "إيطاليا", "إسبانيا",
  "هولندا", "الولايات المتحدة", "كندا", "أستراليا", "دولة تانية",
] as const;

export const LOCATIONS = [...GOVERNORATES, ...COUNTRIES] as const;

export const NICHES = ["تجميل", "عناية بالبشرة", "أكل ومطاعم", "ملابس وموضة", "تطبيقات وتكنولوجيا", "رياضة", "منتجات منزلية", "أطفال", "سفر"];
export const CONTENT_TYPES = ["Unboxing", "ريفيو", "تمثيل إعلان", "فويس أوفر", "Before / After", "شرح استخدام"];
// Dialects and languages a creator can speak, grouped for the pickers.
export const DIALECT_GROUPS: { label: string; items: string[] }[] = [
  {
    label: "لهجات مصرية",
    items: ["مصري قاهري", "سكندري", "صعيدي", "فلاحي (ريفي)", "بورسعيدي (قناة)", "بدوي / سيناوي", "نوبي", "مطروحي"],
  },
  {
    label: "لهجات عربية",
    items: [
      "عربي فصحى", "سعودي", "خليجي", "إماراتي", "كويتي", "شامي سوري", "لبناني", "فلسطيني", "أردني",
      "عراقي", "يمني", "سوداني", "ليبي", "تونسي", "جزائري", "مغربي",
    ],
  },
  {
    label: "لغات",
    items: [
      "إنجليزي", "إنجليزي أمريكي", "إنجليزي بريطاني", "فرنسي", "ألماني", "إيطالي", "إسباني", "برتغالي",
      "روسي", "تركي", "يوناني", "صيني", "ياباني", "كوري", "هندي", "أردو", "فارسي", "عبري",
    ],
  },
  { label: "أخرى", items: ["لغة الإشارة"] },
];
export const DIALECTS = DIALECT_GROUPS.flatMap((g) => g.items);
export const LOOK_TAGS = ["محجبة", "مختمرة", "منتقبة", "غير محجبة", "ملتحي", "كاجوال", "رسمي", "رياضي", "شعر طويل", "شعر قصير"];
export const PHOTO_SERVICES = ["تصوير فيديو", "تصوير منتجات", "مونتاج", "تلوين", "تصوير بالموبايل"];

export const JOB_NEED = {
  creator: "صانع محتوى",
  photographer: "مصور",
  both: "صانع محتوى ومصور",
  scriptwriter: "كاتب سكريبت",
  copywriter: "كوبي رايتر",
  editor: "مونتير",
  voiceover: "فويس أوفر",
  designer: "مصمم جرافيك",
} as const;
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

// What the creator gets for the job.
export const COMPENSATION = {
  cash: "فلوس",
  cash_gift: "فلوس + المنتج",
  gift: "جيفت (المنتج بس)",
  service: "خدمة مجانية",
} as const;
export const PAID = ["cash", "cash_gift"];

export const COLLAB_TYPE = { one_time: "مرة واحدة", monthly: "تعاون شهري مستمر" } as const;

// A job is urgent when its deadline is 3 days away or less.
export const daysUntil = (date: string) => Math.ceil((Date.parse(date) - Date.now()) / 864e5);
export const isUrgent = (date: string) => daysUntil(date) <= 3;
// The latest deadline that still counts as urgent, as YYYY-MM-DD.
export const urgentCutoff = () => new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);

// Currencies a price can be set in. EGP is the default everywhere.
export const CURRENCIES = {
  EGP: { name: "جنيه مصري", short: "ج.م" },
  USD: { name: "دولار أمريكي", short: "$" },
  EUR: { name: "يورو", short: "€" },
  GBP: { name: "جنيه إسترليني", short: "£" },
  SAR: { name: "ريال سعودي", short: "ر.س" },
  AED: { name: "درهم إماراتي", short: "د.إ" },
  KWD: { name: "دينار كويتي", short: "د.ك" },
  QAR: { name: "ريال قطري", short: "ر.ق" },
  BHD: { name: "دينار بحريني", short: "د.ب" },
  OMR: { name: "ريال عماني", short: "ر.ع" },
  JOD: { name: "دينار أردني", short: "د.أ" },
} as const;
export type Currency = keyof typeof CURRENCIES;

const cur = (code?: string | null) => CURRENCIES[(code && code in CURRENCIES ? code : "EGP") as Currency];

// "1,500 ج.م" — a number with its currency.
export const money = (amount: number | string | null | undefined, code?: string | null) =>
  `${Number(amount ?? 0).toLocaleString("en-US")} ${cur(code).short}`;

// "1,500 – 3,000 ج.م" — a range with its currency.
export const moneyRange = (min: number | string, max: number | string, code?: string | null) =>
  `${Number(min).toLocaleString("en-US")} – ${Number(max).toLocaleString("en-US")} ${cur(code).short}`;

export const currencyName = (code?: string | null) => cur(code).name;

export const label =<T extends Record<string, string>>(map: T, key: string | null | undefined) =>
  key && key in map ? map[key as keyof T] : "—";

export const TRANSPORT = {
  included: "مضافة في السعر",
  separate: "بتتحسب لوحدها",
  client: "على العميل",
} as const;
