import Link from "next/link";
import { Bot, Leaf, User } from "lucide-react";

interface AppHeaderProps {
  username: string;
}

export function AppHeader({ username }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-green-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
        <Link href="/guia" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8F5E9] text-[#2E7D32]">
            <Leaf className="h-5 w-5" />
          </span>
          <span className="text-base font-bold tracking-tight text-gray-900">
            Smart-Leaf
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/plantie"
            className="flex items-center gap-1.5 rounded-full bg-[#2E7D32] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1B5E20]"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Plantie</span>
          </Link>

          <Link
            href="/perfil"
            className="flex items-center gap-1.5 rounded-full border border-green-100 bg-[#F7FAF7] px-3 py-1.5 text-xs font-medium text-[#1B5E20] transition hover:bg-[#E8F5E9]"
          >
            <User className="h-3.5 w-3.5" />
            <span>@{username}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
