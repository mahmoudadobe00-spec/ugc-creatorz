import { PLATFORMS, platformOfUrl, type Platform } from "@/lib/social";

export function PlatformIcon({ p, className = "h-5 w-5" }: { p: Platform; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={p.color} aria-hidden="true">
      <path d={p.path} />
    </svg>
  );
}

function GlobeIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
    </svg>
  );
}

// A row of round logo buttons for a profile's social accounts, in the platforms' usual order.
export function SocialLinks({ links }: { links: string[] }) {
  const safe = links.filter((l) => /^https:\/\//i.test(l));
  if (!safe.length) return null;
  const order = (l: string) => {
    const i = PLATFORMS.findIndex((p) => p === platformOfUrl(l));
    return i === -1 ? PLATFORMS.length : i;
  };
  return (
    <div className="flex flex-wrap gap-2">
      {[...safe].sort((a, b) => order(a) - order(b)).map((l) => {
        const p = platformOfUrl(l);
        return (
          <a
            key={l}
            href={l}
            target="_blank"
            rel="noopener noreferrer nofollow"
            title={p?.label ?? l}
            aria-label={p?.label ?? "موقع"}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-muted transition hover:-translate-y-0.5 hover:border-brand"
          >
            {p ? <PlatformIcon p={p} /> : <GlobeIcon />}
          </a>
        );
      })}
    </div>
  );
}
