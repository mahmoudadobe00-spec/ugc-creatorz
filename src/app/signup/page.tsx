import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui";
import { ROLES } from "@/lib/constants";
import { SignupForm } from "./signup-form";

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { role } = await searchParams;
  const defaultRole = typeof role === "string" && role in ROLES ? role : "";

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-lg flex-1 px-6 pb-16">
        <h1 className="mb-6 text-3xl font-bold">حساب جديد</h1>
        <Card>
          <SignupForm defaultRole={defaultRole} />
        </Card>
      </main>
    </>
  );
}
