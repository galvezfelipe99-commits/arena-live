"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gavel, Heart, LayoutDashboard, Radio, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Marcador", icon: Radio },
  { href: "/vote", label: "Votar", icon: Heart },
  { href: "/judge", label: "Jurado", icon: Gavel },
  { href: "/admin", label: "Admin", icon: LayoutDashboard },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white">
            <Trophy className="h-4 w-4" />
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight">Arena Live</span>
        </Link>
        <nav className="flex items-center gap-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
                  active ? "bg-brand-soft text-zinc-950 ring-1 ring-brand" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950",
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
