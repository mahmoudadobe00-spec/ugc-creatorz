import { SiteHeader } from "@/components/site-header";
import { Card } from "@/components/ui";
import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error, next } = await searchParams;
  const notice = error === "confirm" ? "لينك التأكيد مش شغال أو انتهى. جرّب تدخل، أو سجّل تاني." : undefined;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-lg flex-1 px-6 pb-16">
        <h1 className="mb-6 text-3xl font-bold">دخول</h1>
        <Card>
          <LoginForm notice={notice} next={typeof next === "string" ? next : undefined} />
        </Card>
      </main>
    </>
  );
}
