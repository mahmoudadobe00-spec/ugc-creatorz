import { redirect } from "next/navigation";

// The launch-phase message is gone; old links land on the home page.
export default function LaunchPage() {
  redirect("/");
}
