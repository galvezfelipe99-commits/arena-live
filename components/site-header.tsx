"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gavel, GitFork, Plus, Radio, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "En Vivo", icon: Radio, live: true },
  { href: "/bracket", label: "Llaves", icon: GitFork },
  { href: "/ranking", label: "Ranking Mundial", icon: Trophy },
  { href: "/judge", label: "Panel Jurado", icon: Gavel },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-50 border-b border-[#ffffff1a] bg-[#050608]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 -skew-x-6 items-center justify-center rounded-md bg-gradient-to-br from-[#F6D365] via-[#D4AF37] to-[#B8860B] text-ink">
            <Trophy className="h-4 w-4 skew-x-6" />
          </span>
          <span className="leading-none">
            <span className="block font-display text-xl font-bold uppercase tracking-tight">
              Arena<span className="text-gold"> OS</span>
            </span>
            <span className="hidden font-mono text-[9px] uppercase tracking-[0.25em] text-zinc-500 sm:block">
              Torneos en vivo · cualquier disciplina
            </span>
          </span>
        </Link>
        <nav className="flex h-full items-center gap-1 overflow-x-auto">
          {links.map(({ href, label, icon: Icon, live }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex h-full items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 font-display text-xs font-semibold uppercase tracking-wide transition-colors sm:text-[13px]",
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
                <span className={cn(!active && "hidden lg:inline")}>{label}</span>
              </Link>
            );
          })}
          <Link
            href="/admin"
            className="ml-1 flex shrink-0 items-center gap-1 rounded-lg bg-gradient-to-r from-[#3ECF8E] via-[#D4AF37] to-[#E5B84B] px-3 py-2 font-display text-xs font-bold uppercase tracking-wide text-ink shadow-[0_0_24px_rgba(229,184,75,0.25)]"
          >
            <Plus className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Crear Torneo</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
