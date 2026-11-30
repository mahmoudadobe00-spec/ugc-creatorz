"use client";

import { useActionState } from "react";
import { requestTrusted } from "@/app/profile/actions";
import { TrustedBadge } from "@/components/person";
import { buttonClass, Card, ErrorNote, inputClass } from "@/components/ui";

const STATUS: Record<string, string> = {
  pending: "طلبك وصل والإدارة بتراجع شغلك وتقييماتك. هنبلّغك أول ما تخلص.",
  approved: "مبروك! حسابك عليه العلامة الزرقاء، وبتظهر جنب اسمك في كل مكان.",
  rejected: "الطلب ماتقبلش المرة دي. كمّل شغل وجمّع تقييمات وقدّم تاني.",
};

// Ask for the blue "trusted" badge. It comes after ID verification and is decided by the admins.
export function TrustedBox({ trusted, idVerified }: { trusted: string; idVerified: boolean }) {
  const [state, action, pending] = useActionState(requestTrusted, undefined);
  const canRequest = idVerified && (trusted === "none" || trusted === "rejected");

  return (
    <Card className="space-y-4">
      <h2 className="flex items-center gap-2 text-2xl">
        العلامة الزرقاء <TrustedBadge className="h-7 w-7" />
      </h2>
      <p className="text-sm leading-7 text-muted">
        دي غير توثيق الهوية: بتتدّى للحسابات اللي شغلها احترافي وتقييماتها عالية، وبتظهر جنب اسمك زي إنستجرام. الإدارة بتراجع أعمالك
        وتقييماتك وصفقاتك المكتملة قبل ما توافق.
      </p>
      {STATUS[trusted] && <p className="leading-7">{STATUS[trusted]}</p>}
      {!idVerified && trusted !== "approved" && (
        <p className="rounded-xl border border-line px-4 py-3 text-sm">وثّق هويتك الأول من فوق، وبعدها تقدر تطلب العلامة الزرقاء.</p>
      )}
      {canRequest && (
        <form action={action} className="space-y-3">
          <textarea
            name="note"
            rows={3}
            maxLength={500}
            className={inputClass}
            placeholder="قول للإدارة ليه تستاهلها: براندات اشتغلت معاها، لينكات لأحسن شغلك… (اختياري)"
          />
          <ErrorNote message={state?.error} />
          <button disabled={pending} className={buttonClass}>{pending ? "جاري الإرسال..." : "اطلب العلامة الزرقاء"}</button>
        </form>
      )}
    </Card>
  );
}
