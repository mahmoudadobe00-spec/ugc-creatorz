// Resizes an image in the browser and re-encodes it, to keep uploads small.
// WebP where the browser can make it; iPhone Safari can't, so it gets JPEG (never a huge PNG).

class ImageUploadError extends Error {}

async function decode(file: File): Promise<CanvasImageSource & { width: number; height: number }> {
  try {
    return await createImageBitmap(file);
  } catch {
    // Some browsers read formats (like HEIC on iPhone) only through an <img>.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } catch {
      throw new ImageUploadError("الصورة دي بصيغة الموبايل مش بيقدر يقراها (زي HEIC). صوّرها سكرين شوت أو حوّلها JPG وارفعها تاني.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

const LIMIT = 1.8 * 1024 * 1024;

export async function shrinkImage(file: File, maxSide: number): Promise<Blob> {
  if (file.type && !file.type.startsWith("image/")) throw new ImageUploadError("الملف ده مش صورة. اختار صورة.");
  const image = await decode(file);
  let side = maxSide;
  for (let attempt = 0; attempt < 4; attempt++) {
    const scale = Math.min(1, side / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    let blob = await encode(canvas, "image/webp", 0.82);
    if (!blob || blob.type !== "image/webp") blob = await encode(canvas, "image/jpeg", 0.85);
    if (blob && blob.size <= LIMIT) return blob;
    side = Math.round(side * 0.75);
  }
  throw new ImageUploadError("الصورة كبيرة أوي. جرّب صورة تانية أو قصّها.");
}

// A message that tells people what actually went wrong with an upload.
export function uploadErrorMessage(e: unknown): string {
  if (e instanceof ImageUploadError) return e.message;
  const msg = String((e as { message?: string })?.message ?? e ?? "").toLowerCase();
  if (!navigator.onLine || msg.includes("failed to fetch") || msg.includes("network")) return "النت فصل أثناء الرفع. اتأكد من النت وجرّب تاني.";
  if (msg.includes("jwt") || msg.includes("unauthorized") || msg.includes("row-level security") || msg.includes("403"))
    return "الجلسة انتهت. اعمل تسجيل خروج ودخول تاني وجرّب.";
  if (msg.includes("size") || msg.includes("too large") || msg.includes("413")) return "الصورة كبيرة أوي. جرّب صورة تانية أو قصّها.";
  if (msg.includes("mime") || msg.includes("type")) return "نوع الصورة مش مدعوم. استخدم JPG أو PNG.";
  return "مقدرناش نرفع الصورة. جرّب تاني، ولو المشكلة فضلت كلّمنا على 01015008841.";
}
