"use server";

import { redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/supabase/server";

// Opens the chat with another account (creating it the first time) and goes there.
export async function startConversation(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const other = String(form.get("other_id") ?? "");
  const withOffer = form.get("offer") === "1";
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("start_conversation", { other });
  if (error || !id) redirect(`/u/${other}`);
  redirect(`/messages/${id}${withOffer ? "?offer=1" : ""}`);
}
