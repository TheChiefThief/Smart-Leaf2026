import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/security/session";

export default async function HomePage() {
  const session = await getSessionUser();
  if (session) {
    redirect("/guia");
  }
  redirect("/login");
}
