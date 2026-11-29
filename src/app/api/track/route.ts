import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|telegrambot|headless|lighthouse/i;

// Where a visit came from: UTM first, then the in-app browser, then the referrer's host.
function sourceOf(ref: string | null, ua: string, utm: string | null) {
  if (utm) return utm.toLowerCase().slice(0, 60);
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "Facebook";
  if (/Instagram/i.test(ua)) return "Instagram";
  if (/musical_ly|TikTok|BytedanceWebview/i.test(ua)) return "TikTok";
  if (!ref) return "direct";
  const map: [RegExp, string][] = [
    [/(^|\.)(facebook|fb)\.(com|me)$/, "Facebook"],
    [/(^|\.)messenger\.com$/, "Messenger"],
    [/(^|\.)instagram\.com$/, "Instagram"],
    [/(^|\.)tiktok\.com$/, "TikTok"],
    [/(^|\.)(whatsapp\.com|wa\.me)$/, "WhatsApp"],
    [/(^|\.)(t\.me|telegram\.org)$/, "Telegram"],
    [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "X"],
    [/(^|\.)linkedin\.com$|^lnkd\.in$/, "LinkedIn"],
    [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
    [/(^|\.)google\./, "Google"],
    [/(^|\.)bing\.com$/, "Bing"],
  ];
  return map.find(([re]) => re.test(ref))?.[1] ?? "other";
}

function deviceOf(ua: string) {
  if (/iPad|Tablet|(Android(?!.*Mobile))/i.test(ua)) return "tablet";
  if (/Mobi|iPhone|Android/i.test(ua)) return "mobile";
  return "desktop";
}

function browserOf(ua: string) {
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "Facebook App";
  if (/Instagram/i.test(ua)) return "Instagram App";
  if (/SamsungBrowser/i.test(ua)) return "Samsung Internet";
  if (/Edg\//i.test(ua)) return "Edge";
  if (/OPR\/|Opera/i.test(ua)) return "Opera";
  if (/Firefox|FxiOS/i.test(ua)) return "Firefox";
  if (/Chrome|CriOS/i.test(ua)) return "Chrome";
  if (/Safari/i.test(ua)) return "Safari";
  return "تاني";
}

function osOf(ua: string) {
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Android/i.test(ua)) return "Android";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Mac OS X/i.test(ua)) return "macOS";
  if (/Linux/i.test(ua)) return "Linux";
  return "تاني";
}

const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const decode = (v: string | null) => {
  try {
    return v ? decodeURIComponent(v) : null;
  } catch {
    return v;
  }
};

export async function POST(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  if (BOT.test(ua)) return new NextResponse(null, { status: 204 });

  const body = await req.json().catch(() => null);
  const visitor = str(body?.visitor, 64);
  const session = str(body?.session, 64);
  const path = str(body?.path, 300);
  if (!visitor || !session || !path || visitor.length < 8 || session.length < 8 || !path.startsWith("/")) {
    return new NextResponse(null, { status: 204 });
  }

  // Only an outside referrer counts; navigation inside the site has none.
  let referrer: string | null = null;
  try {
    const host = new URL(String(body?.referrer)).hostname.replace(/^www\.|^m\.|^l\.|^lm\./, "");
    if (host && host !== req.nextUrl.hostname) referrer = host.slice(0, 200);
  } catch {}

  const utm = {
    utm_source: str(body?.utm_source, 100),
    utm_medium: str(body?.utm_medium, 100),
    utm_campaign: str(body?.utm_campaign, 100),
  };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  await supabase.from("page_views").insert({
    visitor,
    session,
    path,
    referrer,
    ...utm,
    source: sourceOf(referrer, ua, utm.utm_source),
    country: str(req.headers.get("x-vercel-ip-country"), 8),
    region: str(decode(req.headers.get("x-vercel-ip-country-region")), 60),
    city: str(decode(req.headers.get("x-vercel-ip-city")), 80),
    device: deviceOf(ua),
    browser: browserOf(ua),
    os: osOf(ua),
    user_id: user?.id ?? null,
  });

  return new NextResponse(null, { status: 204 });
}
