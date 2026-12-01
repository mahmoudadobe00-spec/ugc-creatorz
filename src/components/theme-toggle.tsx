"use client";

// Switches between light (default) and dark; the choice is remembered on this device.
// The label follows the theme through CSS, so no React state is needed.
export function ThemeMenuItem({ className = "" }: { className?: string }) {
  function toggle() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    if (next === "dark") document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    localStorage.setItem("theme", next);
  }

  return (
    <button type="button" role="menuitem" onClick={toggle} className={className}>
      <span className="theme-light-only">🌙 الوضع الغامق</span>
      <span className="theme-dark-only">☀️ الوضع الفاتح</span>
    </button>
  );
}
