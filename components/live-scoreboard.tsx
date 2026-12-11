"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Activity, Crown, Gavel, Heart, Swords, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useAudienceTally, type AudienceVote } from "@/lib/audience";
import { MATCH_SELECT, isSupabaseConfigured, supabase } from "@/lib/supabase";
import { disciplineLabel, normalizeConfig } from "@/lib/disciplines";
import { tallyVotes } from "@/lib/scoring";
import type { Competitor, MatchWithRelations, RealtimeState, Vote } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge, Card, CardContent, CardHeader, CardTitle, LiveBadge, StatusBadge } from "./ui";
import { SetupNotice } from "./setup-notice";
import { MatchHistory } from "./match-history";
import { Avatar, Flag } from "./competitor-id";
import { Hero } from "./hero";
import { CriteriaRadar } from "./criteria-radar";
import { motion } from "framer-motion";

export function LiveScoreboard() {
  const [match, setMatch] = useState<MatchWithRelations | null>(null);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rt, setRt] = useState<RealtimeState>("connecting");
  const matchIdRef = useRef<string | null>(null);
  const audience = useAudienceTally(match?.id ?? null);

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

  return (
    <div className="space-y-5">
      <Hero />
      {/* Franja superior estilo transmisión */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="-skew-x-12 bg-zinc-950 px-3 py-1 font-display text-xs font-extrabold uppercase tracking-widest text-white">
            <span className="inline-block skew-x-12">{match ? match.round : "En espera"}</span>
          </span>
          <p className="truncate font-display text-sm font-bold text-zinc-600">{match?.event?.name ?? "Marcador en vivo"}</p>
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
          <CardContent className="py-20 text-center text-sm text-zinc-500">Conectando con la transmisión…</CardContent>
        </Card>
      ) : !match ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-20 text-center">
            <Swords className="h-8 w-8 text-zinc-400" />
            <p className="font-display text-lg font-bold">No hay ninguna batalla en vivo</p>
            <p className="text-sm text-zinc-600">Activa una desde Admin y aparecerá aquí al instante.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-5">
            {/* Tarjeta VS */}
            <div className="relative overflow-hidden rounded-2xl border border-gold/30 border-t-gold/60 bg-[#0C0F14] text-zinc-950 shadow-[0_0_60px_rgba(229,184,75,0.12)]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400 sm:px-7">
                <span>HUD · {match.round}</span>
                <span className="flex items-center gap-1.5 text-brand">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" /> Live
                </span>
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr]">
                <FighterSide competitor={a} score={scoreA} leading={leader === a?.id} side="left" />
                <div className="relative flex w-12 items-center justify-center sm:w-20">
                  <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/10" />
                  <span className="relative -skew-x-12 bg-gradient-to-br from-[#F6D365] via-[#D4AF37] to-[#B8860B] px-2 py-1.5 font-display text-lg font-bold italic text-ink sm:px-3 sm:text-3xl">
                    <span className="inline-block skew-x-12">VS</span>
                  </span>
                </div>
                <FighterSide competitor={b} score={scoreB} leading={leader === b?.id} side="right" />
              </div>
              <TugOfWar a={a} b={b} scoreA={scoreA} scoreB={scoreB} />
            </div>

            <CriteriaRadar votes={votes} criteria={config.criteria} max={config.max_score} a={a} b={b} />

            <AudiencePanel a={a} b={b} counts={audience.counts} total={audience.total} />

            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-4 w-4" /> Tarjetas de los jurados
                </CardTitle>
                <span className="text-xs text-zinc-500">
                  {config.criteria.join(" · ")} (máx. {config.max_score})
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
                        {tally.judges.map((j) => {
                          const va = a ? tally.byJudge[j]?.[a.id] : undefined;
                          const vb = b ? tally.byJudge[j]?.[b.id] : undefined;
                          return (
                            <tr key={j} className="border-b border-zinc-100 last:border-0">
                              <td className="px-4 py-2.5 font-medium">{j}</td>
                              <td className={cn("px-4 py-2.5 text-right tabular-nums", (va ?? 0) > (vb ?? 0) && "font-bold")}>{va ?? "—"}</td>
                              <td className={cn("px-4 py-2.5 text-right tabular-nums", (vb ?? 0) > (va ?? 0) && "font-bold")}>{vb ?? "—"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <LiveFeed votes={votes} audience={audience.votes} a={a} b={b} />
        </div>
      )}

      {!loading && <MatchHistory />}
    </div>
  );
}

/* ---------------- Lado de cada competidor ---------------- */
function FighterSide({
  competitor,
  score,
  leading,
  side,
}: {
  competitor: Competitor | null;
  score: number;
  leading: boolean;
  side: "left" | "right";
}) {
  const prev = useRef<{ id: string | undefined; score: number }>({ id: competitor?.id, score });
  const [bump, setBump] = useState<{ key: number; delta: number } | null>(null);

  useEffect(() => {
    const p = prev.current;
    if (p.id === competitor?.id && score !== p.score) setBump({ key: Date.now(), delta: score - p.score });
    prev.current = { id: competitor?.id, score };
  }, [score, competitor?.id]);

  const right = side === "right";
  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-col gap-3 p-4 sm:p-7",
        right ? "items-end text-right" : "items-start text-left",
        leading && "bg-gradient-to-b from-brand/15 to-transparent",
      )}
    >
      {leading && <span className="absolute inset-x-0 top-0 h-1 bg-brand" />}
      <div className={cn("flex items-center gap-3", right && "flex-row-reverse")}>
        <Avatar competitor={competitor} size="xl" tone={leading ? "brand" : "light"} />
        {leading && (
          <Badge variant="live" className="hidden sm:inline-flex">
            <Crown className="h-3 w-3" /> Lidera
          </Badge>
        )}
      </div>
      <div className="min-w-0">
        <div
          className={cn(
            "flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400",
            right && "justify-end",
          )}
        >
          <Flag code={competitor?.country} />
          <span>{competitor?.country ?? "—"}</span>
        </div>
        <p className="truncate font-display text-2xl font-extrabold uppercase italic leading-none tracking-tight sm:text-5xl">
          {competitor?.name ?? "Por definir"}
        </p>
        {competitor?.alias && <p className="mt-1 truncate text-sm text-zinc-400">“{competitor.alias}”</p>}
      </div>
      <div className={cn("relative flex items-end gap-2", right && "flex-row-reverse")}>
        <p
          key={bump?.key ?? 0}
          className={cn(
            "font-mono text-6xl font-extrabold tabular-nums leading-none tracking-tighter sm:text-8xl",
            right ? "origin-right" : "origin-left",
            bump && "animate-pop",
          )}
        >
          {score}
        </p>
        {bump && (
          <span
            key={`d-${bump.key}`}
            className="mb-2 animate-floatUp rounded-full bg-brand px-2.5 py-0.5 font-display text-lg font-extrabold text-zinc-950"
          >
            {bump.delta > 0 ? `+${bump.delta}` : bump.delta}
          </span>
        )}
      </div>
    </div>
  );
}

/* ---------------- Barra Tug-of-War ---------------- */
function TugOfWar({ a, b, scoreA, scoreB }: { a: Competitor | null; b: Competitor | null; scoreA: number; scoreB: number }) {
  const total = scoreA + scoreB;
  const pctA = total ? Math.round((scoreA / total) * 1000) / 10 : 50;
  const pctB = Math.round((100 - pctA) * 10) / 10;
  return (
    <div className="border-t border-white/10 bg-white/[0.03] px-4 py-4 sm:px-7">
      <div className="mb-2 flex items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-[0.15em]">
        <span className="truncate">
          {a?.name ?? "A"} <span className="tabular-nums text-zinc-400">{pctA.toFixed(1)}%</span>
        </span>
        <span className="hidden text-[10px] tracking-[0.2em] text-zinc-500 sm:inline">Dominio · Tug-of-War</span>
        <span className="truncate text-right">
          <span className="tabular-nums text-zinc-400">{pctB.toFixed(1)}%</span> {b?.name ?? "B"}
        </span>
      </div>
      <div className="relative h-4 w-full overflow-hidden rounded-full bg-gradient-to-r from-[#F6D365] via-[#D4AF37] to-[#B8860B]">
        <motion.div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#10B981] to-[#3ECF8E]"
          initial={false}
          animate={{ width: `${pctA}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 14 }}
        />
        <div className="absolute inset-y-0 left-1/2 w-px bg-zinc-950/40" />
      </div>
    </div>
  );
}

/* ---------------- Live Feed ---------------- */
interface FeedItem {
  id: string;
  at: string;
  kind: "judge" | "audience";
  who: string;
  target: string;
  value?: number;
  detail?: string;
}

function LiveFeed({
  votes,
  audience,
  a,
  b,
}: {
  votes: Vote[];
  audience: AudienceVote[];
  a: Competitor | null;
  b: Competitor | null;
}) {
  const nameOf = (id: string) => (id === a?.id ? a?.name : id === b?.id ? b?.name : "?") ?? "?";
  const items: FeedItem[] = [
    ...votes.map((v) => ({
      id: `j-${v.id}-${v.updated_at}`,
      at: v.updated_at ?? v.created_at,
      kind: "judge" as const,
      who: v.judge_name,
      target: nameOf(v.competitor_id),
      value: Number(v.total),
      detail: Object.entries(v.scores ?? {})
        .map(([k, n]) => `${k.slice(0, 5)}:${n}`)
        .join(" · "),
    })),
    ...audience.map((v) => ({
      id: `a-${v.id}`,
      at: v.created_at,
      kind: "audience" as const,
      who: "Público",
      target: nameOf(v.competitor_id),
    })),
  ]
    .sort((x, y) => (x.at < y.at ? 1 : -1))
    .slice(0, 14);

  return (
    <Card className="h-fit lg:sticky lg:top-20">
      <CardHeader className="flex-row items-center justify-between border-b border-zinc-200 pb-3">
        <CardTitle className="flex items-center gap-2 text-sm uppercase tracking-wider">
          <Activity className="h-4 w-4" /> <span className="font-mono text-[11px] tracking-[0.2em]">Stream de telemetría</span>
        </CardTitle>
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
        </span>
      </CardHeader>
      <CardContent className="p-0">
        {items.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-zinc-500">Esperando los primeros votos…</p>
        ) : (
          <ul className="max-h-[520px] divide-y divide-zinc-100 overflow-y-auto">
            {items.map((it) => (
              <li key={it.id} className="flex animate-slideIn items-center gap-3 px-4 py-2.5 text-sm">
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                    it.kind === "judge" ? "bg-zinc-950 text-white" : "bg-brand text-zinc-950",
                  )}
                >
                  {it.kind === "judge" ? <Gavel className="h-3.5 w-3.5" /> : <Heart className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0 flex-1 font-mono text-xs">
                  <p className="truncate">
                    <span className="font-semibold">{it.who}</span> <span className="text-zinc-400">→</span>{" "}
                    <span className="font-semibold">{it.target}</span>
                  </p>
                  {it.detail && <p className="truncate text-[10px] text-zinc-500">{it.detail}</p>}
                  <p className="font-mono text-[10px] tracking-wider text-zinc-400">
                    {new Date(it.at).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </p>
                </div>
                {it.value !== undefined && (
                  <span className="font-display text-base font-extrabold tabular-nums">{it.value}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------------- Voto del público + QR ---------------- */
function AudiencePanel({
  a,
  b,
  counts,
  total,
}: {
  a: Competitor | null;
  b: Competitor | null;
  counts: Record<string, number>;
  total: number;
}) {
  const [voteUrl, setVoteUrl] = useState("");
  useEffect(() => setVoteUrl(`${window.location.origin}/vote`), []);

  const nA = a ? counts[a.id] ?? 0 : 0;
  const nB = b ? counts[b.id] ?? 0 : 0;
  const pctA = total ? Math.round((nA / total) * 100) : 50;
  const pctB = total ? 100 - pctA : 50;

  return (
    <Card>
      <CardContent className="grid items-center gap-5 p-5 sm:grid-cols-[1fr_auto]">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-4 w-4" /> Voto del público
            </CardTitle>
            <span className="text-xs font-semibold tabular-nums text-zinc-500">
              {total} {total === 1 ? "voto" : "votos"}
            </span>
          </div>
          <div className="flex h-10 w-full overflow-hidden rounded-lg border border-zinc-200 bg-white text-sm font-bold">
            <div
              className="flex items-center bg-zinc-950 px-3 text-white transition-all duration-500"
              style={{ width: `${Math.max(pctA, 12)}%` }}
            >
              <span className="truncate">
                {a?.name} {pctA}%
              </span>
            </div>
            <div
              className="flex items-center justify-end bg-brand px-3 text-zinc-950 transition-all duration-500"
              style={{ width: `${Math.max(pctB, 12)}%` }}
            >
              <span className="truncate">
                {pctB}% {b?.name}
              </span>
            </div>
          </div>
          <p className="text-xs text-zinc-500">No suma al puntaje de los jurados: es el termómetro de la sala, en tiempo real.</p>
        </div>
        {voteUrl && (
          <div className="flex items-center gap-3 sm:flex-col sm:gap-1.5">
            <div className="rounded-lg border border-zinc-200 bg-white p-2">
              <QRCodeSVG value={voteUrl} size={104} fgColor="#09090b" bgColor="#ffffff" />
            </div>
            <span className="text-xs font-semibold text-zinc-700">Escanea y vota</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
