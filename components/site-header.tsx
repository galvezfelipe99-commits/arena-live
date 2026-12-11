"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gavel, GitFork, LayoutDashboard, Radio, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "En Vivo", icon: Radio, live: true },
  { href: "/bracket", label: "Llaves (Auto)", icon: GitFork },
  { href: "/ranking", label: "Ranking Oficial", icon: Trophy },
  { href: "/judge", label: "Panel Jurado", icon: Gavel },
  { href: "/admin", label: "Configurar Liga", icon: LayoutDashboard },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="flex h-8 w-8 -skew-x-6 items-center justify-center rounded-md bg-zinc-950 text-brand">
            <Trophy className="h-4 w-4 skew-x-6" />
          </span>
          <span className="font-display text-lg font-extrabold uppercase italic tracking-tight">
            Arena<span className="text-brand">Live</span>
          </span>
        </Link>
        <nav className="-mb-px flex h-full items-stretch overflow-x-auto">
          {links.map(({ href, label, icon: Icon, live }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-1.5 whitespace-nowrap border-b-[3px] px-2.5 font-display text-xs font-bold uppercase tracking-wide transition-colors sm:px-3 sm:text-[13px]",
                  active ? "border-brand text-zinc-950" : "border-transparent text-zinc-500 hover:text-zinc-950",
                )}
              >
                {live ? (
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
                  </span>
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
                <span className={cn(!active && "hidden md:inline")}>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="h-[3px] w-full bg-[linear-gradient(90deg,#09090b_0%,#09090b_60%,#3ECF8E_60%,#3ECF8E_80%,#09090b_80%)]" />
    </header>
  );
}
