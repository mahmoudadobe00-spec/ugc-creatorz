/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { Avatar } from "@/components/person";
import { COMPENSATION, JOB_NEED, PAID, USAGE, daysUntil, isUrgent, label, moneyRange } from "@/lib/constants";

// Columns a job card needs; select them where you query jobs.
export const JOB_CARD_SELECT =
  "id, title, currency, compensation, collab_type, need, governorate, budget_min, budget_max, deadline, usage, niche, wants_children, images, description, offers(count), profiles!jobs_client_id_fkey(full_name, brand_name, avatar_url, verification)";

// Small labels shared by the job card and the job page.
export function JobBadges({ j }: { j: any }) {
  const paid = PAID.includes(j.compensation ?? "cash");
  return (
    <>
      {isUrgent(j.deadline) && <span className="rounded-full bg-red-500 px-2.5 py-1 text-xs font-bold text-white">عاجل</span>}
      {!paid && (
        <span className="rounded-full border border-accent px-2.5 py-1 text-xs font-bold text-accent">
          {label(COMPENSATION, j.compensation)}
        </span>
      )}
      {j.compensation === "cash_gift" && <span className="rounded-full bg-brand/15 px-2.5 py-1 text-xs font-bold">فلوس + المنتج</span>}
      {j.collab_type === "monthly" && <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-ink">تعاون شهري</span>}
    </>
  );
}

export function JobCard({ j }: { j: any }) {
  const cover: string | undefined = (j.images ?? []).find((u: string) => u.startsWith("https://"));
  const left = daysUntil(j.deadline);
  const count = j.offers?.[0]?.count ?? 0;
  const brand = j.profiles?.brand_name || j.profiles?.full_name || "براند";
  const paid = PAID.includes(j.compensation ?? "cash");

  return (
    <Link
      href={`/jobs/${j.id}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-card transition hover:-translate-y-1 hover:border-brand"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-line">
        {cover ? (
          <img src={cover} alt="" className="h-full w-full object-cover transition group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-5xl text-brand">{label(JOB_NEED, j.need)}</div>
        )}
        <span className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${isUrgent(j.deadline) ? "bg-red-500 text-white" : "bg-accent text-accent-ink"}`}>
          {left > 0 ? `${isUrgent(j.deadline) ? "عاجل · " : ""}فاضل ${left} يوم` : "آخر يوم"}
        </span>
        {(j.images?.length ?? 0) > 1 && (
          <span className="absolute bottom-3 left-3 rounded-full bg-black/75 px-2.5 py-1 text-xs text-white">{j.images.length} صور</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center gap-3">
          <Avatar name={brand} url={j.profiles?.avatar_url} className="h-10 w-10 rounded-xl text-lg" />
          <div className="text-sm">
            <b className="block">{brand}</b>
            <span className="text-muted">{j.profiles?.verification === "verified" ? "براند موثّق" : "براند"} · {j.governorate}</span>
          </div>
        </div>
        <h3 className="text-lg font-bold leading-7">{j.title}</h3>
        {j.description && <p className="line-clamp-2 text-sm leading-6 text-muted">{j.description}</p>}
        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className="rounded-full bg-line px-2.5 py-1">{label(JOB_NEED, j.need)}</span>
          {j.niche && <span className="rounded-full bg-line px-2.5 py-1">{j.niche}</span>}
          <span className="rounded-full bg-line px-2.5 py-1">{label(USAGE, j.usage)}</span>
          {j.wants_children && <span className="rounded-full bg-line px-2.5 py-1">محتاج طفل</span>}
          {!paid && <span className="rounded-full border border-accent px-2.5 py-1 font-bold text-accent">{label(COMPENSATION, j.compensation)}</span>}
          {j.collab_type === "monthly" && <span className="rounded-full bg-accent px-2.5 py-1 font-bold text-accent-ink">تعاون شهري</span>}
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-line pt-4">
          <span className="font-display text-2xl text-brand">
            {paid ? moneyRange(j.budget_min, j.budget_max, j.currency) : `قيمة ~${moneyRange(j.budget_min, j.budget_max, j.currency)}`}
          </span>
          <span className="text-xs text-muted">{count === 0 ? "لسه مفيش عروض" : `${count} عرض`}</span>
        </div>
      </div>
    </Link>
  );
}
