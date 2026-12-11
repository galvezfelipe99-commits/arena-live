"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Trophy } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { disciplineLabel } from "@/lib/disciplines";
import { tallyVotes } from "@/lib/scoring";
import type { Competitor, EventRow, Match, Vote } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge, Card, CardContent } from "./ui";
import { SetupNotice } from "./setup-notice";
import { Avatar, Flag } from "./competitor-id";

interface Standing {
  competitor: Competitor;
  discipline: string;
  wins: number;
  losses: number;
  points: number;
}

const MEDALS = [
  { label: "1°", ring: "ring-gold", bg: "bg-gradient-to-b from-gold/25 to-gold/5 shadow-[0_0_40px_rgba(229,184,75,0.25)]", bar: "bg-gold", text: "text-gold", h: "h-36 sm:h-44" },
  { label: "2°", ring: "ring-slate-300", bg: "bg-gradient-to-b from-slate-300/15 to-transparent", bar: "bg-slate-300", text: "text-slate-200", h: "h-28 sm:h-32" },
  { label: "3°", ring: "ring-orange-400", bg: "bg-gradient-to-b from-orange-500/20 to-transparent", bar: "bg-orange-400", text: "text-orange-400", h: "h-20 sm:h-24" },
];

export function WorldRanking() {
  const [standings, setStandings] = useState<Standing[]>([]);
  const [disciplines, setDisciplines] = useState<string[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [ev, comp, mt] = await Promise.all([
      supabase.from("events").select("*"),
      supabase.from("competitors").select("*"),
      supabase.from("matches").select("*").eq("status", "finished"),
    ]);
    const events = (ev.data ?? []) as EventRow[];
    const competitors = (comp.data ?? []) as Competitor[];
    const matches = (mt.data ?? []) as Match[];
    const votes: Vote[] = [];
    if (matches.length) {
      const { data } = await supabase.from("votes").select("*").in(
        "match_id",
        matches.map((m) => m.id),
      );
      votes.push(...((data ?? []) as Vote[]));
    }

    const discOf = new Map(events.map((e) => [e.id, e.discipline]));
    const table = new Map<string, Standing>();
    for (const c of competitors) {
      table.set(c.id, { competitor: c, discipline: discOf.get(c.event_id) ?? "otra", wins: 0, losses: 0, points: 0 });
    }
    for (const m of matches) {
      if (!m.competitor_a_id || !m.competitor_b_id) continue;
      const t = tallyVotes(votes.filter((v) => v.match_id === m.id)).totals;
      const sa = t[m.competitor_a_id] ?? 0;
      const sb = t[m.competitor_b_id] ?? 0;
      const A = table.get(m.competitor_a_id);
      const B = table.get(m.competitor_b_id);
      if (A) A.points += sa;
      if (B) B.points += sb;
      if (sa === sb) continue;
      if (A) sa > sb ? A.wins++ : A.losses++;
      if (B) sb > sa ? B.wins++ : B.losses++;
    }
    setStandings([...table.values()].filter((s) => s.wins + s.losses > 0));
    setDisciplines([...new Set(events.map((e) => e.discipline))]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void load();
    const channel = supabase
      .channel(`ranking-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, () => void load())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load]);

  const rows = useMemo(() => {
    return standings
      .filter((s) => filter === "all" || s.discipline === filter)
      .map((s) => ({ ...s, rate: s.wins + s.losses ? s.wins / (s.wins + s.losses) : 0 }))
      .sort((x, y) => y.wins - x.wins || y.rate - x.rate || y.points - x.points);
  }, [standings, filter]);

  if (!isSupabaseConfigured) return <SetupNotice />;

  const podium = rows.slice(0, 3);
  const order = [1, 0, 2].filter((i) => podium[i]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="-skew-x-12 inline-block bg-zinc-950 px-3 py-1 font-display text-xs font-extrabold uppercase tracking-widest text-white">
            <span className="inline-block skew-x-12">Temporada 2026</span>
          </span>
          <h1 className="mt-2 font-display text-3xl font-extrabold uppercase italic tracking-tight sm:text-4xl">Ranking Mundial</h1>
          <p className="text-sm text-zinc-600">Un solo ranking para todas las disciplinas, calculado en vivo desde Supabase.</p>
        </div>
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-zinc-200 bg-surface p-1">
          {["all", ...disciplines].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setFilter(d)}
              className={cn(
                "rounded-lg px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wide transition",
                filter === d ? "bg-brand text-zinc-950" : "text-zinc-600 hover:bg-white hover:text-zinc-950",
              )}
            >
              {d === "all" ? "Todas" : disciplineLabel(d)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-zinc-500">Calculando ranking…</CardContent>
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <Trophy className="h-8 w-8 text-zinc-400" />
            <p className="font-display text-lg font-bold">Aún no hay resultados en esta disciplina</p>
            <p className="text-sm text-zinc-600">Finaliza batallas desde Admin y el ranking se llenará solo.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Podio */}
          <div className="grid grid-cols-3 items-end gap-2 sm:gap-4">
            {order.map((i) => {
              const s = podium[i];
              const m = MEDALS[i];
              return (
                <div key={s.competitor.id} className="flex flex-col items-center gap-2 text-center">
                  <div className={cn("rounded-full p-1 ring-4", m.ring)}>
                    <Avatar competitor={s.competitor} size={i === 0 ? "xl" : "lg"} tone={i === 0 ? "brand" : "dark"} />
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center justify-center gap-1.5 truncate font-display text-sm font-extrabold uppercase sm:text-lg">
                      <Flag code={s.competitor.country} /> <span className="truncate">{s.competitor.name}</span>
                    </p>
                    <p className="text-xs text-zinc-500">
                      {disciplineLabel(s.discipline)} · {s.wins}V-{s.losses}D
                    </p>
                  </div>
                  <div
                    className={cn(
                      "flex w-full flex-col items-center justify-start rounded-t-xl border border-b-0 border-zinc-200 pt-3",
                      m.bg,
                      m.h,
                    )}
                  >
                    <span className={cn("font-display text-3xl font-extrabold italic sm:text-5xl", m.text)}>{m.label}</span>
                    <span className="font-display text-sm font-bold tabular-nums text-zinc-700">{s.points} pts</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tabla */}
          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-600">
                <tr>
                  <th className="w-14 px-4 py-3 font-semibold">Pos</th>
                  <th className="px-4 py-3 font-semibold">Competidor</th>
                  <th className="px-4 py-3 font-semibold">Disciplina</th>
                  <th className="px-4 py-3 text-center font-semibold">V / D</th>
                  <th className="px-4 py-3 font-semibold">Win rate</th>
                  <th className="px-4 py-3 text-right font-semibold">Puntos</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s, i) => (
                  <tr key={s.competitor.id} className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex h-7 w-7 items-center justify-center rounded-md font-display text-sm font-extrabold",
                          i === 0 && "bg-gold/20 text-gold",
                          i === 1 && "bg-slate-300/15 text-slate-200",
                          i === 2 && "bg-orange-500/20 text-orange-400",
                          i > 2 && "text-zinc-500",
                        )}
                      >
                        {i + 1}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar competitor={s.competitor} size="sm" />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 font-semibold">
                            <Flag code={s.competitor.country} /> {s.competitor.name}
                          </p>
                          {s.competitor.alias && <p className="text-xs text-zinc-500">{s.competitor.alias}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{disciplineLabel(s.discipline)}</Badge>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold tabular-nums">
                      <span className="text-zinc-950">{s.wins}</span>
                      <span className="text-zinc-400"> / </span>
                      <span className="text-zinc-500">{s.losses}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-zinc-200">
                          <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round(s.rate * 100)}%` }} />
                        </div>
                        <span className="tabular-nums text-zinc-700">{Math.round(s.rate * 100)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-display font-extrabold tabular-nums">{s.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
