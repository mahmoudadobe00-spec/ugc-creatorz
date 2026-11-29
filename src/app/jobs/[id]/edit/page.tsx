import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { JobForm } from "@/app/jobs/new/job-form";
import { priceGuide } from "@/lib/price-guide";

export default async function EditJobPage({ params }: PageProps<"/jobs/[id]/edit">) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: job } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle();
  if (!job) notFound();
  if (job.client_id !== user.id) redirect(`/jobs/${id}`);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16">
        <h1 className="mb-6 text-5xl">عدّل الطلب</h1>
        <JobForm userId={user.id} job={job} priceGuide={await priceGuide(supabase)} />
      </main>
    </>
  );
}
