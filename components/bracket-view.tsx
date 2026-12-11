"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { GitFork } from "lucide-react";
import { toast } from "sonner";
import { MATCH_SELECT, isSupabaseConfigured, supabase } from "@/lib/supabase";
import { disciplineLabel } from "@/lib/disciplines";
import { tallyVotes } from "@/lib/scoring";
import type { Competitor, EventRow, MatchWithRelations, Vote } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge, Card, CardContent, Select, StatusBadge } from "./ui";
import { SetupNotice } from "./setup-notice";
import { Flag } from "./competitor-id";

/** "Semifinal 2" -> "Semifinal": agrupa batallas de la misma ronda. */
const stageOf = (round: string) => round.replace(/\s*\d+$/, "").trim() || round;

export function BracketView() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [eventId, setEventId] = useState("");
  const [matches, setMatches] = useState<MatchWithRelations[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);

  const loadEvents = useCallback(async () => {
    const [{ data: ev }, { data: live }] = await Promise.all([
      supabase.from("events").select("*").order("created_at"),
      supabase.from("matches").select("event_id").eq("status", "live").limit(1),
    ]);
    const list = (ev ?? []) as EventRow[];
    setEvents(list);
    const liveEvent = (live as { event_id: string }[] | null)?.[0]?.event_id;
    setEventId((cur) => cur || liveEvent || list[0]?.id || "");
  }, []);

  const loadMatches = useCallback(async (id: string) => {
    if (!id) return;
    const { data } = await supabase.from("matches").select(MATCH_SELECT).eq("event_id", id).order("created_at");
    const list = (data ?? []) as MatchWithRelations[];
    setMatches(list);
    if (list.length) {
      const { data: v } = await supabase.from("votes").select("*").in(
        "match_id",
        list.map((m) => m.id),
      );
      setVotes((v ?? []) as Vote[]);
    } else setVotes([]);
  }, []);

  useEffect(() => {
    if (isSupabaseConfigured) void loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (!isSupabaseConfigured || !eventId) return;
    void loadMatches(eventId);
    const channel = supabase
      .channel(`bracket-${eventId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, () => void loadMatches(eventId))
      .on("postgres_changes", { event: "*", schema: "public", table: "votes" }, () => void loadMatches(eventId))
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [eventId, loadMatches]);

  const stages = useMemo(() => {
    const map = new Map<string, MatchWithRelations[]>();
    for (const m of matches) {
      const k = stageOf(m.round);
      map.set(k, [...(map.get(k) ?? []), m]);
    }
    return [...map.entries()].map(
      ([k, list]) =>
        [k, [...list].sort((x, y) => x.round.localeCompare(y.round, "es", { numeric: true }))] as const,
    );
  }, [matches]);

  async function closeAndAdvance(m: MatchWithRelations, col: number, idx: number) {
    const t = tallyVotes(votes.filter((v) => v.match_id === m.id)).totals;
    const sa = m.competitor_a ? t[m.competitor_a.id] ?? 0 : 0;
    const sb = m.competitor_b ? t[m.competitor_b.id] ?? 0 : 0;
    if (sa === sb) {
      toast.error("Empate: no se puede cerrar todavía", { description: "Falta al menos un voto que desempate." });
      return;
    }
    const winner = sa > sb ? m.competitor_a : m.competitor_b;
    const { error } = await supabase.from("matches").update({ status: "finished" }).eq("id", m.id);
    if (error) return void toast.error(error.message);
    const next = stages[col + 1]?.[1]?.[Math.floor(idx / 2)];
    if (next && winner) {
      const slot = idx % 2 === 0 ? "competitor_a_id" : "competitor_b_id";
      await supabase.from("matches").update({ [slot]: winner.id }).eq("id", next.id);
      toast.success(`${winner.name} avanza a ${next.round}`, { description: "Llaves y ranking actualizados en vivo." });
    } else {
      toast.success(`🏆 ${winner?.name} gana ${m.round}`, { description: "Ranking oficial actualizado." });
    }
    void loadMatches(eventId);
  }

  if (!isSupabaseConfigured) return <SetupNotice />;
  const event = events.find((e) => e.id === eventId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="-skew-x-12 inline-block bg-zinc-950 px-3 py-1 font-display text-xs font-extrabold uppercase tracking-widest text-white">
            <span className="inline-block skew-x-12">Cuadro del torneo</span>
          </span>
          <h1 className="mt-2 font-display text-3xl font-extrabold uppercase italic tracking-tight sm:text-4xl">Llaves</h1>
          <p className="text-sm text-zinc-600">
            {event ? (
              <>
                {event.name} · <Badge variant="outline">{disciplineLabel(event.discipline)}</Badge>
              </>
            ) : (
              "Selecciona un evento"
            )}
          </p>
        </div>
        <Select value={eventId} onChange={(e) => setEventId(e.target.value)} className="w-full sm:w-72">
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </Select>
      </div>

      {stages.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <GitFork className="h-8 w-8 text-zinc-400" />
            <p className="font-display text-lg font-bold">Este evento aún no tiene batallas</p>
            <p className="text-sm text-zinc-600">Créalas desde Admin y el cuadro se arma solo.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-max gap-6">
            {stages.map(([stage, list], col) => (
              <div key={stage} className="flex w-64 flex-col">
                <p className="mb-3 flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-zinc-500">
                  <span className="h-3 w-1 bg-brand" /> {stage}
                </p>
                <div className="flex flex-1 flex-col justify-around gap-4">
                  {list.map((m, idx) => (
                    <div key={m.id} className="relative">
                      <MatchCard match={m} votes={votes} />
                      {m.status === "live" && (
                        <button
                          type="button"
                          onClick={() => closeAndAdvance(m, col, idx)}
                          className="mt-2 w-full rounded-lg bg-brand px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-zinc-950 transition hover:bg-brand-hover"
                        >
                          Cerrar batalla y avanzar ganador →
                        </button>
                      )}
                      {col < stages.length - 1 && (
                        <span className="absolute -right-6 top-1/2 h-px w-6 bg-zinc-300" aria-hidden />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MatchCard({ match: m, votes }: { match: MatchWithRelations; votes: Vote[] }) {
  const t = tallyVotes(votes.filter((v) => v.match_id === m.id)).totals;
  const sa = m.competitor_a ? t[m.competitor_a.id] ?? 0 : 0;
  const sb = m.competitor_b ? t[m.competitor_b.id] ?? 0 : 0;
  const decided = m.status === "finished" && sa !== sb;
  const live = m.status === "live";
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-white",
        live ? "border-brand ring-2 ring-brand" : "border-zinc-200",
      )}
    >
      <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50 px-3 py-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{m.round}</span>
        <StatusBadge status={m.status} />
      </div>
      <Row c={m.competitor_a} score={sa} win={decided && sa > sb} lose={decided && sa < sb} show={m.status !== "pending"} />
      <Row c={m.competitor_b} score={sb} win={decided && sb > sa} lose={decided && sb < sa} show={m.status !== "pending"} />
    </div>
  );
}

function Row({ c, score, win, lose, show }: { c: Competitor | null; score: number; win: boolean; lose: boolean; show: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 border-b border-zinc-100 px-3 py-2 text-sm last:border-0",
        win && "bg-brand-soft",
        lose && "text-zinc-400",
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        {win && <span className="h-4 w-1 rounded-full bg-brand" />}
        <Flag code={c?.country} />
        <span className={cn("truncate", win ? "font-extrabold" : "font-semibold", !c && "italic text-zinc-400")}>
          {c?.name ?? "Por definir"}
        </span>
      </span>
      <span className="font-display font-extrabold tabular-nums">{show && c ? score : "–"}</span>
    </div>
  );
}
