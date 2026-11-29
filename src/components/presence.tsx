import { isOnline, lastSeenText } from "@/lib/presence";

// Green dot with "متصل الآن", or a muted "آخر ظهور …". Nothing when the person was never seen.
export function Presence({ lastSeen, className = "" }: { lastSeen?: string | null; className?: string }) {
  const text = lastSeenText(lastSeen);
  if (!text) return null;
  const online = isOnline(lastSeen);
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm ${online ? "font-bold text-green-500" : "text-muted"} ${className}`}>
      <span className={`h-2.5 w-2.5 rounded-full ${online ? "bg-green-500" : "bg-muted/50"}`} aria-hidden />
      {text}
    </span>
  );
}

// Just the dot, for cards and avatars.
export function OnlineDot({ lastSeen, className = "" }: { lastSeen?: string | null; className?: string }) {
  if (!isOnline(lastSeen)) return null;
  return <span title="متصل الآن" aria-label="متصل الآن" className={`h-3.5 w-3.5 rounded-full border-2 border-card bg-green-500 ${className}`} />;
}
