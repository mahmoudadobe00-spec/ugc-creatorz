// The UGC Creatorz logo: the coral "U" app icon with the yellow dot, then the name on one line.
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap ${className}`} dir="ltr">
      <svg viewBox="0 0 64 64" className="h-9 w-9" aria-hidden="true">
        <defs>
          <linearGradient id="ugc-logo-gradient" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FF6B57" />
            <stop offset="1" stopColor="#FF3D6E" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#ugc-logo-gradient)" />
        <path d="M21 21v12.5a11 11 0 0 0 22 0V21" fill="none" stroke="#fff" strokeWidth="7.5" strokeLinecap="round" />
        <circle cx="43" cy="11.5" r="4.6" fill="#F3D32A" />
      </svg>
      <span className="text-xl font-bold leading-none tracking-tight">
        UGC <span className="font-medium text-muted">creatorz</span>
      </span>
    </span>
  );
}
