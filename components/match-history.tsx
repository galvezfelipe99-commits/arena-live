"use client";

import { useCallback, useEffect, useState } from "react";
import { History, Trophy } from "lucide-react";
import { MATCH_SELECT, supabase } from "@/lib/supabase";
import { tallyVotes } from "@/lib/scoring";
import type { MatchWithRelations, Vote } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "./ui";

interface Row {
  match: MatchWithRelations;
  scoreA: number;
  scoreB: number;
}

/** Batallas finalizadas con su ganador según el puntaje de los jurados. */
export function MatchHistory() {
  const [rows, setRows] = useState<Row[]>([]);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("matches")
      .select(MATCH_SELECT)
      .eq("status", "finished")
      .order("updated_at", { ascending: false })
      .limit(8);
    const matches = (data ?? []) as MatchWithRelations[];
    if (matches.length === 0) return setRows([]);
    const { data: votes } = await supabase
      .from("votes")
      .select("*")
      .in(
        "match_id",
        matches.map((m) => m.id),
      );
    const all = (votes ?? []) as Vote[];
    setRows(
      matches.map((m) => {
        const t = tallyVotes(all.filter((v) => v.match_id === m.id)).totals;
        return {
          match: m,
          scoreA: m.competitor_a ? t[m.competitor_a.id] ?? 0 : 0,
          scoreB: m.competitor_b ? t[m.competitor_b.id] ?? 0 : 0,
        };
      }),
    );
  }, []);

  useEffect(() => {
    void load();
    const channel = supabase
      .channel(`history-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, () => void load())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load]);

  if (rows.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-4 w-4" /> Batallas finalizadas
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-zinc-100 overflow-hidden rounded-lg border border-zinc-200 bg-white">
          {rows.map(({ match: m, scoreA, scoreB }) => {
            const winner = scoreA === scoreB ? null : scoreA > scoreB ? m.competitor_a : m.competitor_b;
            return (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <div>
                  <p className="font-semibold">{m.round}</p>
                  <p className="text-zinc-500">
                    {m.competitor_a?.name ?? "?"} <span className="tabular-nums">{scoreA}</span> –{" "}
                    <span className="tabular-nums">{scoreB}</span> {m.competitor_b?.name ?? "?"}
                  </p>
                </div>
                {winner ? (
                  <span className="flex items-center gap-1.5 font-display font-bold">
                    <Trophy className="h-4 w-4" /> {winner.name}
                  </span>
                ) : (
                  <span className="text-zinc-500">Empate</span>
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
