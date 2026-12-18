"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Camera, Compass, Sprout, Users } from "lucide-react";

const NAV_ITEMS = [
  { href: "/guia", label: "Guía", icon: Compass },
  { href: "/hoy", label: "Hoy", icon: CalendarCheck },
  { href: "/huerta", label: "Huerta", icon: Sprout },
  { href: "/escanear", label: "Cámara", icon: Camera },
  { href: "/amigos", label: "Amigos", icon: Users },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-green-100 bg-white/95 backdrop-blur"
    >
      <div className="mx-auto flex h-16 max-w-2xl items-center justify-around px-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
                active
                  ? "bg-[#E8F5E9] text-[#1B5E20] font-semibold"
                  : "text-gray-500 hover:text-[#2E7D32]"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
