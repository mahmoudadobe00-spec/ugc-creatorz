import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui";

export default function CheckEmailPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-lg flex-1 px-6 pb-16">
        <Card className="text-center">
          <h1 className="text-2xl font-bold">فاضل خطوة واحدة</h1>
          <p className="mt-3 leading-7 text-muted">
            بعتنالك رسالة على الإيميل. افتحها ودوس على لينك التأكيد، وبعدها هتدخل على طول تكمّل بياناتك.
          </p>
          <p className="mt-3 text-sm text-muted">لو الرسالة مش ظاهرة، بص في الـ Spam.</p>
        </Card>
      </main>
    </>
  );
}
