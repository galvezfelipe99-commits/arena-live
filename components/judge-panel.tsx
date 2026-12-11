"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Minus, Plus, Send } from "lucide-react";
import { toast } from "sonner";
import { MATCH_SELECT, isSupabaseConfigured, supabase } from "@/lib/supabase";
import { disciplineLabel, normalizeConfig } from "@/lib/disciplines";
import { sumScores } from "@/lib/scoring";
import type { Competitor, MatchWithRelations, RealtimeState, Vote } from "@/lib/types";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, Input, LiveBadge, Select, StatusBadge } from "./ui";
import { SetupNotice } from "./setup-notice";

type ScoreState = Record<string, Record<string, number>>; // competitorId -> criterion -> score

const JUDGE_KEY = "arena-live:judge-name";

export function JudgePanel() {
  const [judgeName, setJudgeName] = useState("");
  const [matches, setMatches] = useState<MatchWithRelations[]>([]);
  const [matchId, setMatchId] = useState<string>("");
  const [scores, setScores] = useState<ScoreState>({});
  const [rt, setRt] = useState<RealtimeState>("connecting");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(JUDGE_KEY);
      if (saved) setJudgeName(saved);
    } catch {
      /* storage no disponible */
    }
  }, []);

  const loadMatches = useCallback(async () => {
    const { data, error } = await supabase
      .from("matches")
      .select(MATCH_SELECT)
      .in("status", ["live", "pending"])
      .order("created_at", { ascending: true });
    if (error) return setMessage({ kind: "error", text: error.message });
    const list = (data ?? []) as MatchWithRelations[];
    setMatches(list);
    setMatchId((current) => {
      if (current && list.some((m) => m.id === current)) return current;
      return (list.find((m) => m.status === "live") ?? list[0])?.id ?? "";
    });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void loadMatches();
    let active = true;
    const channel = supabase
      .channel(`judge-matches-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, () => void loadMatches())
      .subscribe((status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") setRt("live");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setRt("offline");
      });
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [loadMatches]);

  const match = useMemo(() => matches.find((m) => m.id === matchId) ?? null, [matches, matchId]);
  const config = normalizeConfig(match?.event?.config);
  const competitors = [match?.competitor_a, match?.competitor_b].filter((c): c is Competitor => Boolean(c));

  // Al cambiar de batalla: reiniciar la planilla en 0.
  useEffect(() => {
    if (!match) {
      setScores({});
      return;
    }
    const base: ScoreState = {};
    for (const c of [match.competitor_a, match.competitor_b]) {
      if (!c) continue;
      base[c.id] = Object.fromEntries(config.criteria.map((k) => [k, 0]));
    }
    setScores(base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match?.id]);

  // Precargar votos previos de este jurado (con debounce mientras escribe su nombre).
  useEffect(() => {
    const name = judgeName.trim();
    if (!isSupabaseConfigured || !match || !name) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void supabase
        .from("votes")
        .select("*")
        .eq("match_id", match.id)
        .eq("judge_name", name)
        .then(({ data }) => {
          if (cancelled || !data || data.length === 0) return;
          setScores((prev) => {
            const next = { ...prev };
            for (const v of data as Vote[]) next[v.competitor_id] = { ...next[v.competitor_id], ...v.scores };
            return next;
          });
        });
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match?.id, judgeName]);

  function setScore(competitorId: string, criterion: string, value: number) {
    const v = Math.max(0, Math.min(config.max_score, value));
    setScores((prev) => ({ ...prev, [competitorId]: { ...prev[competitorId], [criterion]: v } }));
    setMessage(null);
  }

  async function submit() {
    const name = judgeName.trim();
    if (!match || !name) return;
    setSending(true);
    setMessage(null);
    try {
      window.localStorage.setItem(JUDGE_KEY, name);
    } catch {
      /* ignore */
    }
    const rows = competitors.map((c) => {
      const s = scores[c.id] ?? {};
      return { match_id: match.id, competitor_id: c.id, judge_name: name, scores: s, total: sumScores(s) };
    });
    const { error } = await supabase.from("votes").upsert(rows, { onConflict: "match_id,competitor_id,judge_name" });
    setSending(false);
    setMessage(error ? { kind: "error", text: error.message } : { kind: "ok", text: "Votos enviados. El marcador ya se actualizó." });
    if (error) toast.error("No se pudo enviar", { description: error.message });
    else toast.success("Voto registrado en vivo", { description: "El HUD ya refleja tu tarjeta." });
  }

  if (!isSupabaseConfigured) return <SetupNotice />;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Panel de Jurado</h1>
          <p className="text-sm text-zinc-600">Puntúa cada criterio y envía. Puedes corregir tu voto cuando quieras.</p>
        </div>
        <LiveBadge state={rt} />
      </div>

      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Field label="Tu nombre de jurado">
            <Input
              value={judgeName}
              onChange={(e) => setJudgeName(e.target.value)}
              placeholder="Ej. Jurado 3"
              autoComplete="off"
            />
          </Field>
          <Field label="Batalla">
            <Select value={matchId} onChange={(e) => setMatchId(e.target.value)}>
              {matches.length === 0 && <option value="">No hay batallas disponibles</option>}
              {matches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.status === "live" ? "● " : ""}
                  {m.round} — {m.competitor_a?.name ?? "?"} vs {m.competitor_b?.name ?? "?"}
                </option>
              ))}
            </Select>
          </Field>
        </CardContent>
      </Card>

      {match && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={match.status} />
            {match.event && <Badge variant="outline">{disciplineLabel(match.event.discipline)}</Badge>}
            <span className="text-sm text-zinc-500">{match.event?.name}</span>
          </div>

          {competitors.map((c) => {
            const s = scores[c.id] ?? {};
            return (
              <Card key={c.id}>
                <CardHeader className="flex-row items-start justify-between">
                  <div>
                    <CardTitle className="text-xl">{c.name}</CardTitle>
                    {c.alias && <CardDescription>“{c.alias}”</CardDescription>}
                  </div>
                  <div className="text-right">
                    <p className="font-display text-3xl font-extrabold tabular-nums">{sumScores(s)}</p>
                    <p className="text-xs text-zinc-500">de {config.criteria.length * config.max_score}</p>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {config.criteria.map((crit) => {
                    const value = s[crit] ?? 0;
                    return (
                      <div key={crit} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">{crit}</span>
                          <span className="font-display text-base font-bold tabular-nums">{value}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-10 w-10 shrink-0 p-0"
                            aria-label={`Restar ${crit}`}
                            onClick={() => setScore(c.id, crit, value - 1)}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <input
                            type="range"
                            min={0}
                            max={config.max_score}
                            step={1}
                            value={value}
                            onChange={(e) => setScore(c.id, crit, Number(e.target.value))}
                            className="h-2 w-full cursor-pointer"
                            aria-label={`${crit} para ${c.name}`}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-10 w-10 shrink-0 p-0"
                            aria-label={`Sumar ${crit}`}
                            onClick={() => setScore(c.id, crit, value + 1)}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}

          <div className="sticky bottom-4 space-y-2">
            {message && (
              <div
                className={
                  message.kind === "ok"
                    ? "flex items-center gap-2 rounded-lg border border-brand bg-brand-soft px-3 py-2 text-sm font-medium"
                    : "rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
                }
              >
                {message.kind === "ok" && <CheckCircle2 className="h-4 w-4" />}
                {message.text}
              </div>
            )}
            <Button
              size="lg"
              className="w-full shadow-sm"
              onClick={submit}
              disabled={sending || !judgeName.trim() || competitors.length === 0 || match.status === "finished"}
            >
              <Send className="h-4 w-4" />
              {sending ? "Enviando…" : !judgeName.trim() ? "Escribe tu nombre para votar" : "Enviar votos"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
