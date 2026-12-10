"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Crown, Swords, Users } from "lucide-react";
import { MATCH_SELECT, isSupabaseConfigured, supabase } from "@/lib/supabase";
import { disciplineLabel, normalizeConfig } from "@/lib/disciplines";
import { tallyVotes } from "@/lib/scoring";
import type { Competitor, MatchWithRelations, RealtimeState, Vote } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge, Card, CardContent, CardHeader, CardTitle, LiveBadge, StatusBadge } from "./ui";
import { SetupNotice } from "./setup-notice";

export function LiveScoreboard() {
  const [match, setMatch] = useState<MatchWithRelations | null>(null);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rt, setRt] = useState<RealtimeState>("connecting");
  const matchIdRef = useRef<string | null>(null);

  const loadVotes = useCallback(async (matchId: string | null) => {
    if (!matchId) return setVotes([]);
    const { data, error } = await supabase.from("votes").select("*").eq("match_id", matchId);
    if (error) return setError(error.message);
    setVotes((data ?? []) as Vote[]);
  }, []);

  const loadActive = useCallback(async () => {
    const { data, error } = await supabase
      .from("matches")
      .select(MATCH_SELECT)
      .eq("status", "live")
      .order("updated_at", { ascending: false })
      .limit(1);
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    const active = ((data ?? [])[0] ?? null) as MatchWithRelations | null;
    setMatch(active);
    matchIdRef.current = active?.id ?? null;
    await loadVotes(active?.id ?? null);
    setLoading(false);
  }, [loadVotes]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void loadActive();
    let active = true;

    const channel = supabase
      .channel(`scoreboard-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, () => {
        void loadActive();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "votes" }, (payload) => {
        const row = (payload.new ?? payload.old) as Partial<Vote>;
        if (row?.match_id && row.match_id === matchIdRef.current) void loadVotes(row.match_id);
      })
      .subscribe((status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") setRt("live");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setRt("offline");
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [loadActive, loadVotes]);

  const tally = useMemo(() => tallyVotes(votes), [votes]);

  if (!isSupabaseConfigured) return <SetupNotice />;

  const config = normalizeConfig(match?.event?.config);
  const a = match?.competitor_a ?? null;
  const b = match?.competitor_b ?? null;
  const scoreA = a ? tally.totals[a.id] ?? 0 : 0;
  const scoreB = b ? tally.totals[b.id] ?? 0 : 0;
  const leader = scoreA === scoreB ? null : scoreA > scoreB ? a?.id : b?.id;
  const maxPossible = Math.max(1, tally.judges.length * config.criteria.length * config.max_score);

  return (
    <div className="space-y-6">
      <p className="rounded-lg border border-zinc-200 bg-surface px-4 py-2.5 text-sm text-zinc-700">
        <span className="font-semibold text-zinc-950">Arena Live:</span> los jurados votan desde su celular en{" "}
        <a href="/judge" className="font-semibold underline underline-offset-2">/judge</a> y este marcador se actualiza al
        instante con Supabase Realtime. Sirve para freestyle, debates, hackathons o deportes.
      </p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-medium text-zinc-500">{match?.event?.name ?? "Marcador en vivo"}</p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {match ? match.round : "Esperando batalla"}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {match?.event && <Badge variant="outline">{disciplineLabel(match.event.discipline)}</Badge>}
          {match && <StatusBadge status={match.status} />}
          <LiveBadge state={rt} />
        </div>
      </div>

      {error && (
        <Card className="border-red-300 bg-red-50">
          <CardContent className="pt-5 text-sm text-red-800">{error}</CardContent>
        </Card>
      )}

      {loading ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-zinc-500">Cargando marcador…</CardContent>
        </Card>
      ) : !match ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <Swords className="h-8 w-8 text-zinc-400" />
            <p className="font-display text-lg font-bold">No hay ninguna batalla en vivo</p>
            <p className="text-sm text-zinc-600">Activa una desde el panel Admin y aparecerá aquí al instante.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
            <CompetitorScore competitor={a} score={scoreA} pct={scoreA / maxPossible} leading={leader === a?.id} />
            <div className="flex items-center justify-center">
              <span className="font-display text-2xl font-extrabold text-zinc-300">VS</span>
            </div>
            <CompetitorScore competitor={b} score={scoreB} pct={scoreB / maxPossible} leading={leader === b?.id} />
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4" /> Votos por jurado
              </CardTitle>
              <span className="text-xs text-zinc-500">
                Criterios: {config.criteria.join(" · ")} (máx. {config.max_score})
              </span>
            </CardHeader>
            <CardContent>
              {tally.judges.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-500">Aún no hay votos para esta batalla.</p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
                  <table className="w-full text-sm">
                    <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-600">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Jurado</th>
                        <th className="px-4 py-2.5 text-right font-semibold">{a?.name ?? "A"}</th>
                        <th className="px-4 py-2.5 text-right font-semibold">{b?.name ?? "B"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tally.judges.map((j) => (
                        <tr key={j} className="border-b border-zinc-100 last:border-0">
                          <td className="px-4 py-2.5 font-medium">{j}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{a ? tally.byJudge[j]?.[a.id] ?? "—" : "—"}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{b ? tally.byJudge[j]?.[b.id] ?? "—" : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function CompetitorScore({
  competitor,
  score,
  pct,
  leading,
}: {
  competitor: Competitor | null;
  score: number;
  pct: number;
  leading: boolean;
}) {
  const prev = useRef<{ id: string | undefined; score: number }>({ id: competitor?.id, score });
  const [bump, setBump] = useState<{ key: number; delta: number } | null>(null);

  useEffect(() => {
    const p = prev.current;
    if (p.id === competitor?.id && score !== p.score) {
      setBump({ key: Date.now(), delta: score - p.score });
    }
    prev.current = { id: competitor?.id, score };
  }, [score, competitor?.id]);

  return (
    <Card className={cn("relative overflow-hidden", leading && "border-brand ring-1 ring-brand")}>
      <CardContent className="flex flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {competitor?.name ?? "Por definir"}
            </p>
            {competitor?.alias && <p className="text-sm text-zinc-500">“{competitor.alias}”</p>}
          </div>
          {leading && (
            <Badge variant="live">
              <Crown className="h-3 w-3" /> Lidera
            </Badge>
          )}
        </div>
        <div className="relative flex items-end gap-3">
          <p
            key={bump?.key ?? 0}
            className={cn(
              "origin-left font-display text-6xl font-extrabold tabular-nums tracking-tight sm:text-7xl",
              bump && "animate-pop",
            )}
          >
            {score}
          </p>
          {bump && (
            <span
              key={`d-${bump.key}`}
              className="mb-3 animate-floatUp rounded-full bg-brand px-2.5 py-0.5 font-display text-lg font-extrabold text-zinc-950"
            >
              {bump.delta > 0 ? `+${bump.delta}` : bump.delta}
            </span>
          )}
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
          <div
            className={cn("h-full rounded-full transition-all duration-500", leading ? "bg-brand" : "bg-zinc-950")}
            style={{ width: `${Math.min(100, Math.round(pct * 100))}%` }}
          />
        </div>
      </CardContent>
    </Card>
  );
}
