import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { extractProfile } from "@/lib/profile-assistant";

export const maxDuration = 60;

const MAX_FILE = 4 * 1024 * 1024;
const MAX_TEXT = 8000;
const FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

// A few tries per user per hour, so nobody runs up the bill.
const LIMIT = 10;
const tries = new Map<string, number[]>();
function allowed(userId: string) {
  const now = Date.now();
  const recent = (tries.get(userId) ?? []).filter((t) => now - t < 36e5);
  if (recent.length >= LIMIT) return false;
  tries.set(userId, [...recent, now]);
  return true;
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "سجّل دخول الأول." }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile) return NextResponse.json({ error: "البروفايل مش موجود." }, { status: 400 });

  const form = await req.formData().catch(() => null);
  const text = String(form?.get("text") ?? "").trim().slice(0, MAX_TEXT);
  const file = form?.get("file");
  const hasFile = file instanceof File && file.size > 0;

  if (!text && !hasFile) return NextResponse.json({ error: "ارفع ملف أو اكتب عن نفسك." }, { status: 400 });
  if (hasFile && file.size > MAX_FILE) return NextResponse.json({ error: "الملف أكبر من 4 ميجا." }, { status: 400 });
  if (hasFile && !FILE_TYPES.includes(file.type)) {
    return NextResponse.json({ error: "ارفع PDF أو صورة (JPG أو PNG)." }, { status: 400 });
  }
  if (!allowed(user.id)) return NextResponse.json({ error: "جربت كتير الساعة دي. استنى شوية وجرّب تاني." }, { status: 429 });

  try {
    const data = await extractProfile(
      profile.role,
      text,
      hasFile ? { data: new Uint8Array(await file.arrayBuffer()), type: file.type, name: file.name } : null,
    );
    return NextResponse.json({ data });
  } catch (e) {
    console.error("profile assistant failed", e);
    return NextResponse.json({ error: "المساعد مقدرش يقرا البيانات دلوقتي. جرّب تاني بعد شوية." }, { status: 502 });
  }
}
