import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { Avatar } from "@/components/person";
import { OnlineDot, Presence } from "@/components/presence";
import { PROVIDER_ROLES, ROLES, label } from "@/lib/constants";
import { Conversation, type DirectOffer, type DmMessage } from "./conversation";

const PROVIDERS = PROVIDER_ROLES;

export default async function ConversationPage({ params, searchParams }: PageProps<"/messages/[id]">) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect(`/login?next=/messages/${id}`);
  const { offer } = await searchParams;
  const supabase = await createClient();

  const { data: conv } = await supabase.from("conversations").select("id, user_a, user_b").eq("id", id).maybeSingle();
  if (!conv || (conv.user_a !== user.id && conv.user_b !== user.id)) notFound();
  const otherId = conv.user_a === user.id ? conv.user_b : conv.user_a;

  const [{ data: people }, { data: messages }, { data: offers }] = await Promise.all([
    supabase.from("profiles").select("id, role, full_name, brand_name, avatar_url, last_seen_at, price_currency").in("id", [user.id, otherId]),
    supabase
      .from("conversation_messages")
      .select("id, sender_id, kind, body, offer_id, created_at")
      .eq("conversation_id", id)
      // The newest 300, put back in order below, so long chats still show the latest messages.
      .order("created_at", { ascending: false })
      .limit(300),
    supabase.from("direct_offers").select("*").eq("conversation_id", id),
    supabase.rpc("read_conversation", { conv: id }),
  ]);

  const me = people?.find((p) => p.id === user.id);
  const other = people?.find((p) => p.id === otherId);
  const otherName = other?.brand_name || other?.full_name || "حساب";
  // Offers are between a client and a creator or photographer.
  const canOffer =
    (me?.role === "client" && PROVIDERS.includes(other?.role ?? "")) || (other?.role === "client" && PROVIDERS.includes(me?.role ?? ""));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-5 pb-16">
        <Link href="/messages" className="text-sm text-brand">→ كل الرسايل</Link>
        <Link href={`/u/${otherId}`} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3 hover:border-brand">
          <span className="relative">
            <Avatar name={otherName} url={other?.avatar_url} className="h-12 w-12 text-xl" />
            <OnlineDot lastSeen={other?.last_seen_at} className="absolute -bottom-0.5 -left-0.5" />
          </span>
          <span className="flex-1">
            <b className="block text-lg">{otherName}</b>
            <span className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
              {label(ROLES, other?.role)}
              <Presence lastSeen={other?.last_seen_at} />
            </span>
          </span>
          <span className="text-sm text-brand">البروفايل ←</span>
        </Link>
        <Conversation
          conversationId={id}
          meId={user.id}
          names={{ [user.id]: "إنت", [otherId]: otherName }}
          initialMessages={((messages ?? []) as DmMessage[]).reverse()}
          initialOffers={(offers ?? []) as DirectOffer[]}
          canOffer={canOffer}
          openOfferForm={offer === "1" && canOffer}
          defaultCurrency={(me?.role === "client" ? other?.price_currency : me?.price_currency) ?? "EGP"}
        />
      </main>
    </>
  );
}
