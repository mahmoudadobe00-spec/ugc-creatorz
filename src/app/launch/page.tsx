import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { LaunchMessage } from "@/components/launch-message";

export const metadata: Metadata = { title: "رسالة مهمة | UGC Creatorz" };

export default function LaunchPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16">
        <LaunchMessage />
      </main>
    </>
  );
}
