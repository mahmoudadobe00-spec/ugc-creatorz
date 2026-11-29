// "Online now" means seen in the last 3 minutes; the page sends a heartbeat every minute.
const ONLINE_MS = 3 * 60 * 1000;

export const isOnline = (iso?: string | null) => !!iso && Date.now() - Date.parse(iso) < ONLINE_MS;

const plural = (n: number, one: string, two: string, few: string, many: string) =>
  n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`;

// "متصل الآن", "آخر ظهور من 5 دقايق", "آخر ظهور امبارح"…
export function lastSeenText(iso?: string | null) {
  if (!iso) return null;
  const mins = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  if (mins < 3) return "متصل الآن";
  if (mins < 60) return `آخر ظهور من ${plural(mins, "دقيقة", "دقيقتين", "دقايق", "دقيقة")}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `آخر ظهور من ${plural(hours, "ساعة", "ساعتين", "ساعات", "ساعة")}`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "آخر ظهور امبارح";
  if (days < 7) return `آخر ظهور من ${plural(days, "يوم", "يومين", "أيام", "يوم")}`;
  return `آخر ظهور ${new Date(iso).toLocaleDateString("ar-EG", { day: "numeric", month: "short" })}`;
}
