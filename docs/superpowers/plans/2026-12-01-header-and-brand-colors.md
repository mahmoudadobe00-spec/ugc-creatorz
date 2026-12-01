# Search Header and Logo Colors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the crowded header with a logo + big search header, and move the whole site to the logo's coral/yellow colors with light mode as the default.

**Architecture:** Colors stay as CSS variables in `globals.css` (the only palette source), so the switch is mostly token values plus a few hard-coded spots. The header becomes a server component (data) wrapping two small client pieces (dropdown menus). Search adds one function in `lib/people.ts` that resolves a query to profile ids, then reuses the existing card loader.

**Tech Stack:** Next.js 16 (App Router, read `node_modules/next/dist/docs/` before using an unfamiliar API), React 19, Tailwind 4, Supabase.

**Spec:** `docs/superpowers/specs/2026-12-01-header-and-brand-colors-design.md`

## Global Constraints

- No new fonts. The wordmark "UGC creatorz" uses the existing `font-display` / body fonts.
- Colors (both themes unless noted): brand `#E0294F`, brand-ink `#FFFFFF`, text in brand color `#FF4D63` (dark) / `#D41F48` (light), accent `#F3D32A`, accent-ink `#18181C`.
- Surfaces: dark `#18181C` / card `#222228` / line `#2E2E36`; light `#F4F2EE` / card `#FFFFFF` / line `#E6E2DC`.
- Logo gradient `#FF6B57 → #FF3D6E` (icon) and `#FF6B57 → #E0294F` (primary buttons, optional).
- Light is the default theme; dark only when `localStorage.theme === "dark"`.
- Keep the blue trusted badge `#0095F6`, WhatsApp `#25D366` and online green as they are.
- The project has no test runner: each task is verified with `npx tsc --noEmit`, `npx eslint src`, and the browser checks listed in the task.

## Review Focus

1. A long name or brand name in the avatar menu or header: must truncate, never push the search box off the row.
2. Search for a niche or skill with different spelling (`تجميل` vs `التجميل`, extra spaces): trimmed query, `ilike` substring matching, never a crash or empty page.
3. Search text with `%`, `,`, `(` or `)`: must not break the PostgREST `or()` filter (escape or strip them).
4. A visitor with `localStorage.theme === "light"` saved from the old version: must still see light; one with `"dark"` must still see dark.
5. Keyboard and screen-reader use of the two dropdowns: open with Enter/Space, close with Escape and outside click, `aria-expanded` set.

---

### Task 1: Logo colors, light default, removed copy

**Files:**
- Modify: `src/app/globals.css` (tokens, theme selectors, `.text-brand` overrides)
- Modify: `src/app/layout.tsx:42-44` (theme script)
- Modify: `src/components/theme-toggle.tsx` (toggle logic)
- Create: `src/app/icon.svg` (copy of `C:\Fekra\Fekra Groups\assets\ugc_icon.svg`); Delete: `src/app/favicon.ico`
- Modify: `src/app/opengraph-image.tsx`, `src/app/u/[id]/opengraph-image.tsx` (old hex values)
- Modify: `src/app/page.tsx:66-69` (remove the "فين الفخ" paragraph), `src/app/page.tsx:190-193` (hard-coded lime/cream)
- Modify: `src/app/admin/analytics/page.tsx` (`#7b61ff` → accent token class)

**Interfaces:**
- Produces: tokens `brand`, `brand-ink`, `accent`, `accent-ink`, `ink`, `muted`, `surface`, `card`, `line` (names unchanged); `:root` = light, `:root[data-theme="dark"]` = dark.

- [ ] **Step 1:** In `globals.css`, make `:root` the light palette and `:root[data-theme="dark"]` the dark palette with the Global Constraints values; `.text-brand` is `#D41F48` in light and `#FF4D63` in dark. Swap the theme-toggle icon selectors to key off `data-theme="dark"`.
- [ ] **Step 2:** Theme script in `layout.tsx` sets `data-theme="dark"` only when `localStorage.theme === "dark"`; `ThemeToggle` toggles between `"dark"` and `"light"` with the same storage key.
- [ ] **Step 3:** Add `src/app/icon.svg`, delete `favicon.ico`, recolor both OG images (background `#18181C`, brand pill `#E0294F` with white text, accent pill `#F3D32A` with `#18181C` text; the `CREATORZ` word becomes "creatorz" in `#FF4D63`).
- [ ] **Step 4:** Remove the "ببلاش؟ فين الفخ؟" paragraph from the home hero; keep the "0% عمولة · مجاني بالكامل" badge. Replace the hard-coded `#c6f432`/`#f5f5f0`/`#b9b9b0` in the "how it works" section with token classes, and `#7b61ff` in analytics with `bg-accent`.
- [ ] **Step 5: Verify:** `npx tsc --noEmit` and `npx eslint src` print nothing; `grep -rn "c6f432\|7b61ff\|456000" src` prints nothing. In the browser, `/`, `/people`, `/jobs`, `/login` in light and dark: no lime or violet left, coral buttons have white text.
- [ ] **Step 6: Commit** — "Switch the site to the logo's colors, light by default, without the 'any catch?' box".

### Task 2: Logo and search header

**Files:**
- Create: `src/components/logo.tsx`
- Create: `src/components/header-menus.tsx` (client: `BrowseMenu`, `AccountMenu`)
- Modify: `src/components/site-header.tsx` (full rewrite of the markup)
- Modify: `src/components/mobile-nav.tsx` (labels on one line)

**Interfaces:**
- Produces: `Logo({ className?: string }): JSX` — inline icon SVG (`viewBox 0 0 64 64`, gradient `#FF6B57→#FF3D6E`, white U path, yellow dot `#F3D32A`) + "UGC creatorz" text, `whitespace-nowrap`.
- Produces: `BrowseMenu(): JSX` — links: `/people` (صناع المحتوى), `/people?role=photographer`, one per `SPECIALISTS` key with its `title`, `/people?role=client` (البراندات), `/jobs` (الطلبات المفتوحة).
- Produces: `AccountMenu({ userId: string; name: string; avatarUrl: string | null; isAdmin: boolean }): JSX` — لوحتي `/dashboard`، بروفايلي `/u/{userId}`، تعديل البيانات `/profile/edit`، الإدارة `/admin` (admins only)، the theme toggle، خروج (form with the existing `logout` action).
- Produces: search form `GET /people` with input `name="q"`, placeholder `دوّر على صانع محتوى، مصور، مونتير…`.

- [ ] **Step 1:** `SiteHeader` fetches, in one `Promise.all`: profile (`role, full_name, brand_name, avatar_url`), unread notifications count (as today), and conversations (`user_a, user_b, a_read_at, b_read_at, last_message_at`, limit 100) to compute `hasUnreadMessages` (my read time earlier than `last_message_at`).
- [ ] **Step 2:** Desktop row (md+): `Logo` · search form (`flex-1`, max ~560px) · `BrowseMenu` · signed out: `دخول` + `انشر طلبك ببلاش` (`/signup?role=client`); signed in: `Bell`, messages icon link with a brand-colored dot when `hasUnreadMessages`, main button (client/admin → `انشر طلب` `/jobs/new`; provider/guardian → `دوّر على شغل` `/jobs`), `AccountMenu`.
- [ ] **Step 3:** Mobile (<md): row 1 `Logo` + `Bell` + `AccountMenu` (or `دخول`); row 2 the search form full width. The bottom tab bar labels get `whitespace-nowrap` and a size that fits five tabs at 375px.
- [ ] **Step 4:** Both menus: button with `aria-expanded`, closes on Escape, outside click and link click; long names truncate.
- [ ] **Step 5: Verify:** tsc and eslint clean. In the browser at 1280×800, 1024×768 and 375×812, signed out and signed in (client and creator if a test account is available): header is one row on desktop and two rows on phone, no label wraps, menus open and close by mouse and keyboard.
- [ ] **Step 6: Commit** — "Header with the logo, a search box, and browse and account menus".

### Task 3: Search across people

**Files:**
- Modify: `src/lib/people.ts`
- Modify: `src/app/people/page.tsx`

**Interfaces:**
- Consumes: the `q` field from Task 2's search form.
- Produces: `PeopleFilters.ids?: string[]` (restricts `loadPeopleCards` with `.in("id", ids)`).
- Produces: `searchPeople(supabase: SupabaseClient, q: string): Promise<CardPerson[]>`.

- [ ] **Step 1:** Add `ROLE_WORDS: Record<string, string[]>` in `people.ts`: creator `["صانع","صناع","محتوى","ugc","كريتور"]`, photographer `["مصور","تصوير","فوتو"]`, scriptwriter `["سكريبت","كاتب","كتاب","هوك"]`, copywriter `["كوبي","كابشن","إعلان"]`, editor `["مونتير","مونتاج","ايديت","إيديت","موشن"]`, voiceover `["فويس","صوت","تعليق","دوبلاج"]`, designer `["مصمم","تصميم","جرافيك"]`.
- [ ] **Step 2:** `searchPeople`: trim the query and strip `%,()` characters; empty means `[]`. In parallel: profiles of provider roles with `full_name` or `brand_name` `ilike %q%`; profiles whose role's word list contains a word that appears in `q` (or vice versa); `creator_details` rows whose `niches` contain a niche that includes `q`; profiles whose `skills` contain a skill that includes `q` (match against the `NICHES` and `SPECIALISTS[*].skills` constants in JS, then filter by the exact values). Merge ids, group by role, call `loadPeopleCards(supabase, { role, ids })` per role, return verified/trusted first.
- [ ] **Step 3:** `/people` page: with `q`, the title is `نتايج «q»`, the role tabs stay, and results come from `searchPeople`. With no results it shows `مفيش نتايج لـ «q»` and the normal creator list under it. The search input in the header keeps `q` as its value.
- [ ] **Step 4: Verify:** tsc and eslint clean. In the browser: `/people?q=تقي` finds تقي اسامة; `/people?q=مونتير` shows editors (or the empty message plus creators if there are none); `/people?q=تجميل` finds creators with that niche; `/people?q=%28%25` and `/people?q=zzzz` show the empty message plus creators, no error.
- [ ] **Step 5: Commit** — "Search for people by name, specialty, niche or skill, never an empty page".

### Task 4: Final check

- [ ] **Step 1:** `npx next build` succeeds.
- [ ] **Step 2:** Walk `/`, `/people`, `/jobs`, `/u/<id>`, `/login`, `/signup`, `/dashboard` in light and dark at 1280 and 375: contrast readable, no old colors, no wrapped header labels.
- [ ] **Step 3:** Ask the owner before pushing (a push deploys to ugccreatorz.com).
