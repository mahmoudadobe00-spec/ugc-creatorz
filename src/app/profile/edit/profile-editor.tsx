"use client";

import { useState } from "react";
import { Card, ErrorNote, inputClass } from "@/components/ui";
import type { ProfileSuggestion } from "@/lib/profile-assistant";
import { platformOfUrl } from "@/lib/social";
import { ProfileForm, type ProfileInitial } from "./profile-form";

const has = <T,>(v: T | null | undefined): v is T => v !== null && v !== undefined && v !== "";
const merge = (current: string[], found: string[]) => [...new Set([...current, ...found])];

// Puts what the assistant found into the form. Empty answers keep what is already there.
function apply(p: ProfileInitial, s: ProfileSuggestion): ProfileInitial {
  const next: ProfileInitial = { ...p };
  if (has(s.full_name)) next.full_name = s.full_name;
  if (has(s.bio)) next.bio = s.bio;
  if (has(s.governorate)) next.governorate = s.governorate;
  if (has(s.area)) next.area = s.area;
  if (has(s.phone)) next.phone = s.phone;
  if (has(s.starting_price)) next.starting_price = s.starting_price;
  if (has(s.price_currency)) next.price_currency = s.price_currency;
  if (has(s.accepts_travel)) next.accepts_travel = s.accepts_travel;
  next.travel_governorates = merge(p.travel_governorates, s.travel_governorates);
  // Account links (Instagram, TikTok…) go to the social boxes; other links are work samples (or, for brands, extra links).
  const links = s.portfolio.filter((l) => /^https?:\/\//i.test(l));
  const social = links.filter((l) => platformOfUrl(l));
  const rest = links.filter((l) => !platformOfUrl(l));
  if (p.role === "client") next.social_links = merge(p.social_links, links);
  else {
    next.social_links = merge(p.social_links, social);
    const seen = new Set(p.portfolio.map((l) => l.split("|")[0].trim()));
    next.portfolio = [...p.portfolio, ...rest.filter((l) => !seen.has(l.split("|")[0].trim()))];
  }
  if (has(s.brand_name)) next.brand_name = s.brand_name;
  if (has(s.industry)) next.industry = s.industry;

  if (p.role === "creator") {
    const c = p.creator ?? {
      birth_year: null, gender: null, dialects: [], niches: [], content_types: [], look_tags: [],
      self_shoots: true, device: null, intro_video_url: null,
    };
    next.creator = {
      ...c,
      birth_year: s.birth_year ?? c.birth_year,
      gender: s.gender ?? c.gender,
      dialects: merge(c.dialects, s.dialects),
      niches: merge(c.niches, s.niches),
      content_types: merge(c.content_types, s.content_types),
      look_tags: merge(c.look_tags, s.look_tags),
      self_shoots: s.self_shoots ?? c.self_shoots,
      device: s.device || c.device,
    };
  }
  if (s.skills?.length) next.skills = merge(p.skills ?? [], s.skills);
  if (p.role === "photographer") {
    const ph = p.photographer ?? { years_experience: null, equipment: null, services: [], has_studio: false };
    next.photographer = {
      years_experience: s.years_experience ?? ph.years_experience,
      equipment: s.equipment || ph.equipment,
      services: merge(ph.services, s.services),
      has_studio: s.has_studio ?? ph.has_studio,
    };
  }
  return next;
}

function Assistant({ onResult }: { onResult: (s: ProfileSuggestion) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [summary, setSummary] = useState<string>();

  async function run(form: FormData) {
    setBusy(true);
    setError(undefined);
    setSummary(undefined);
    try {
      const res = await fetch("/api/assistant/profile", { method: "POST", body: form });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.data) throw new Error(json.error ?? "حصلت مشكلة. جرّب تاني.");
      onResult(json.data);
      setSummary(json.data.summary);
    } catch (e) {
      setError(e instanceof Error ? e.message : "حصلت مشكلة. جرّب تاني.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mb-6 space-y-4 border-accent/60">
      <div>
        <h2 className="text-lg font-bold">المساعد الذكي يملالك بياناتك</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          حط لينك فولدر Drive فيه شغلك، أو ارفع الـ CV، أو اكتب عن نفسك. المساعد بيفهم شغلك، ويختار مجالاتك، ويكتب نبذة، ويضيف أعمالك بعناوين.
          راجع البيانات بعدها واضغط حفظ.
        </p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(new FormData(e.currentTarget));
        }}
        className="space-y-3"
      >
        <input
          name="drive"
          type="url"
          dir="ltr"
          className={inputClass}
          placeholder="لينك فولدر Drive لشغلك: https://drive.google.com/drive/folders/…"
        />
        <input
          name="file"
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="block w-full text-sm file:ml-3 file:rounded-full file:border-0 file:bg-line file:px-4 file:py-2 file:font-bold file:text-ink"
        />
        <textarea
          name="text"
          rows={4}
          maxLength={8000}
          className={inputClass}
          placeholder="مثلًا: أنا سارة، 24 سنة من المعادي، بعمل فيديوهات ريفيو وUnboxing للميكب والعناية بالبشرة، بصوّر بآيفون 15، وبتكلم مصري وإنجليزي. سعري يبدأ من 1500 جنيه."
        />
        <button disabled={busy} className="rounded-full bg-accent px-6 py-3 font-bold text-accent-ink disabled:opacity-60">
          {busy ? "المساعد بيقرا شغلك..." : "املأ بياناتي"}
        </button>
      </form>
      <ErrorNote message={error} />
      {summary && (
        <p role="status" className="rounded-xl border border-brand/40 bg-brand/10 px-4 py-3 text-sm leading-6">
          {summary} <b>متنساش تراجع البيانات وتضغط احفظ.</b>
        </p>
      )}
      <p className="text-xs text-muted">الملف بيتقرا عشان يملا بياناتك بس، ومش بيتحفظ عندنا.</p>
    </Card>
  );
}

export function ProfileEditor({ initial }: { initial: ProfileInitial }) {
  const [data, setData] = useState(initial);
  const [version, setVersion] = useState(0);

  return (
    <>
      <Assistant
        onResult={(s) => {
          setData((d) => apply(d, s));
          setVersion((v) => v + 1);
        }}
      />
      <ProfileForm key={version} initial={data} />
    </>
  );
}
