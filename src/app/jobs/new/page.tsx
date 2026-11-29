import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui";
import { JobForm } from "./job-form";
import { priceGuide } from "@/lib/price-guide";

export default async function NewJobPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 pb-16">
        <h1 className="mb-6 text-3xl font-bold">انشر طلب جديد</h1>
        {me?.role === "client" || me?.role === "admin" ? (
          <JobForm userId={user.id} priceGuide={await priceGuide(supabase)} />
        ) : (
          <Card>
            <p className="leading-7 text-muted">نشر الطلبات متاح لحسابات العملاء بس. حسابك دلوقتي مش حساب عميل.</p>
          </Card>
        )}
      </main>
    </>
  );
}
