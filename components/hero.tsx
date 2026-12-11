"use client";

import { useState } from "react";
import { Bot, Dumbbell, Gamepad2, LayoutGrid, Palette, Rocket, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["Elige disciplina", "Votación Live", "Llaves Auto", "Ranking Global"];
const DISCIPLINES = [
  { label: "Todos", icon: LayoutGrid },
  { label: "Esports", icon: Gamepad2 },
  { label: "Deportes", icon: Dumbbell },
  { label: "Startups", icon: Rocket },
  { label: "Danza", icon: Sparkles },
  { label: "Robótica", icon: Bot },
  { label: "Creativo", icon: Palette },
];

export function Hero() {
  const [pick, setPick] = useState("Todos");
  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#ffffff1a] border-t-[#ffffff33] bg-[#0C0F14]/80 px-5 py-6 backdrop-blur-xl sm:px-8">
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#E5B84B]/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-[#3ECF8E]/20 blur-3xl" />
      <div className="relative space-y-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-brand">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand" />
          </span>
          En vivo • Supabase Realtime
        </span>
        <h1 className="font-display text-3xl font-bold uppercase leading-[0.95] tracking-tight sm:text-5xl">
          Organiza cualquier competencia.{" "}
          <span className="bg-gradient-to-r from-[#F6D365] via-[#D4AF37] to-[#B8860B] bg-clip-text text-transparent">En vivo.</span>
        </h1>
        <ol className="flex flex-wrap items-center gap-2">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className="flex items-center gap-2 rounded-full border border-[#ffffff1a] bg-[#131822] px-3 py-1.5">
                <span className={cn("font-mono text-[11px] font-bold", i === 3 ? "text-gold" : "text-brand")}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-xs font-semibold uppercase tracking-wide">{s}</span>
              </span>
              {i < STEPS.length - 1 && <span className="text-zinc-500">→</span>}
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-1.5 border-t border-[#ffffff14] pt-4">
          {DISCIPLINES.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => setPick(label)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                pick === label
                  ? "border-gold bg-gold/15 text-gold"
                  : "border-[#ffffff1a] text-zinc-500 hover:border-[#ffffff33] hover:text-zinc-950",
              )}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
