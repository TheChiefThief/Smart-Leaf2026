import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/security/session";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";

export default async function AppShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSessionUser();
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-[#F7FAF7] pb-20">
      <AppHeader username={session.username} />
      <main className="mx-auto max-w-2xl px-4 py-5">{children}</main>
      <BottomNav />
    </div>
  );
}
