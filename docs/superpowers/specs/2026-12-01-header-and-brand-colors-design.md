# Header, search and logo colors

## Why
UGC Creatorz competes with Mostaql, Khamsat, Fiverr and Upwork. The brand (the client who pays) is the
person who must trust the site first. Today the header has about 12 items in one row (labels wrap to two
lines, the logo wraps too, "خروج" is always visible), and the site's lime/violet colors don't match the
real logo (coral-pink gradient + yellow dot, in `C:\Fekra\Fekra Groups\`). The goal is a header and look
that feel as professional and calm as the big marketplaces, built around the real logo.

## Decided by the owner
- Brands come first.
- Header style: a big search box in the header, Fiverr-style (option ج).
- The whole site switches to the logo's colors.
- Remove the "ببلاش؟ فين الفخ؟" box and copy like it. No trust bar above the header.

## Approaches considered (for the header)
- **أ** Few links + one clear button, rarely used items in an avatar menu. Calm, fast to decide.
- **ب** Same as أ plus a thin trust bar for visitors. Answers "is there a catch?" up front; taller header.
- **ج (picked)** A prominent search box in the header. Feels like a real marketplace; the risk is empty
  results while there are few creators, handled below by never showing an empty page.

## Colors (my calls, from contrast checks)
| Token | Dark mode | Light mode | Why |
|---|---|---|---|
| brand (buttons, fills) | `#E0294F` | `#E0294F` | Deepest coral that still reads as the logo; white text on it passes (4.57:1). |
| brand-ink (text on brand) | `#FFFFFF` | `#FFFFFF` | |
| text in brand color | `#FF4D63` | `#D41F48` | Readable on dark (5.5:1) and on cream (4.6:1). |
| accent (badges, highlights) | `#F3D32A` | `#F3D32A` | The logo's yellow dot. |
| accent-ink | `#18181C` | `#18181C` | |
| surface / card / line | `#18181C` / `#222228` / `#2E2E36` | `#F4F2EE` / `#FFFFFF` / `#E6E2DC` | Taken from the logo board's dark and cream backgrounds. |

- Primary buttons may use the logo gradient (`#FF6B57 → #E0294F`) with bold white text.
- **Default theme becomes light** (my call): every competitor is light, and the owner uses light mode.
  Dark stays available from the avatar menu.
- Hard-coded old colors are replaced too: the "how it works" section on the home page, analytics charts,
  the favicon (logo icon), and the share images (`opengraph-image.tsx`).

## Header
Desktop, signed out:
```
[U] UGC creatorz   [ 🔍 دوّر على صانع محتوى، مصور، مونتير…        ]   تصفّح ▾   دخول   [انشر طلبك ببلاش]
```
Desktop, signed in:
```
[U] UGC creatorz   [ 🔍 دوّر على صانع محتوى، مصور، مونتير…        ]   تصفّح ▾   🔔  💬  [زرار رئيسي]  (صورتك ▾)
```
- Logo: the icon from `ugc_icon.svg` inline, plus "UGC creatorz" as text in the site's existing fonts
  (the owner chose not to add a new font), on one line, never wrapping. No "BY FEKRA GROUPS" in the header.
- **تصفّح ▾** opens the list of specialties (creators, photographers, script writers, copywriters,
  editors, voice over, designers) plus brands and open jobs.
- **Main button** depends on who is signed in: a brand sees "انشر طلب", a creator or other provider sees
  "دوّر على شغل", and a visitor sees "انشر طلبك ببلاش".
- **Avatar menu:** لوحتي، بروفايلي، تعديل البيانات، الإدارة (admins only)، الوضع الفاتح/الغامق، خروج.
- 💬 shows a dot when there are unread messages.

Mobile: row 1 is the logo, then 🔔 and the avatar (or "دخول"). Row 2 is the full-width search box.
The bottom tab bar stays, and its labels must stay on one line.

## Search
- Goes to `/people?q=…`. Matches names, specialty names (typing "مونتير" shows editors), niches and
  skills across all provider roles.
- **Never an empty page:** with no match, it says "مفيش نتايج لـ «…»" and shows all creators under it.
- No search-as-you-type for now.

## Copy removed
- The "ببلاش؟ فين الفخ؟" box on the home page.
- The small "0% عمولة · مجاني بالكامل" badge stays unless the owner says otherwise.

## Non-goals
- No changes to page layouts beyond the header and the colors (that's the next project).
- No admin redesign (the project after that).

## Done when
- The header fits on one line at 1280px and 1024px, and on two rows on a 375px phone, with no wrapped labels.
- Every page uses the new colors in light and dark mode, and text passes AA contrast.
- Searching a name, a specialty or a niche finds the right people, and a search with no match still shows creators.
- Typecheck, lint and build pass.
