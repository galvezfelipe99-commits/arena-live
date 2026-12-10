"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Heart, Swords } from "lucide-react";
import { MATCH_SELECT, isSupabaseConfigured, supabase } from "@/lib/supabase";
import { getVoterId, useAudienceTally } from "@/lib/audience";
import type { Competitor, MatchWithRelations } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge, Card, CardContent } from "./ui";
import { SetupNotice } from "./setup-notice";

export function AudienceVote() {
  const [match, setMatch] = useState<MatchWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [myPick, setMyPick] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { counts, total } = useAudienceTally(match?.id ?? null);

  const loadActive = useCallback(async () => {
    const { data } = await supabase
      .from("matches")
      .select(MATCH_SELECT)
      .eq("status", "live")
      .order("updated_at", { ascending: false })
      .limit(1);
    setMatch(((data ?? [])[0] ?? null) as MatchWithRelations | null);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void loadActive();
    const channel = supabase
      .channel(`vote-matches-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, () => void loadActive())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadActive]);

  // Recuperar mi voto previo en esta batalla.
  useEffect(() => {
    setMyPick(null);
    if (!match) return;
    void supabase
      .from("audience_votes")
      .select("competitor_id")
      .eq("match_id", match.id)
      .eq("voter_id", getVoterId())
      .maybeSingle()
      .then(({ data }) => setMyPick((data as { competitor_id: string } | null)?.competitor_id ?? null));
  }, [match?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function vote(c: Competitor) {
    if (!match || sending) return;
    setSending(true);
    setError(null);
    const { error } = await supabase
      .from("audience_votes")
      .upsert({ match_id: match.id, competitor_id: c.id, voter_id: getVoterId() }, { onConflict: "match_id,voter_id" });
    setSending(false);
    if (error) setError(error.message);
    else setMyPick(c.id);
  }

  if (!isSupabaseConfigured) return <SetupNotice />;

  const competitors = [match?.competitor_a, match?.competitor_b].filter((c): c is Competitor => Boolean(c));

  return (
    <div className="mx-auto max-w-md space-y-5">
      <div className="space-y-1 text-center">
        <Badge variant="live" className="mx-auto">
          <Heart className="h-3 w-3" /> Voto del público
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">¿Quién ganó esta batalla?</h1>
        <p className="text-sm text-zinc-600">Un toque y tu voto aparece en la pantalla grande. Puedes cambiarlo.</p>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-zinc-500">Cargando…</CardContent>
        </Card>
      ) : !match ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Swords className="h-8 w-8 text-zinc-400" />
            <p className="font-display text-lg font-bold">No hay batalla en vivo ahora</p>
            <p className="text-sm text-zinc-600">Deja esta página abierta: aparecerá sola cuando empiece.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <p className="text-center text-sm font-semibold text-zinc-500">{match.round}</p>
          <div className="grid gap-3">
            {competitors.map((c) => {
              const n = counts[c.id] ?? 0;
              const pct = total ? Math.round((n / total) * 100) : 0;
              const mine = myPick === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => vote(c)}
                  disabled={sending}
                  className={cn(
                    "relative overflow-hidden rounded-xl border bg-surface p-5 text-left transition active:scale-[0.98]",
                    mine ? "border-brand ring-2 ring-brand" : "border-zinc-200 hover:border-zinc-400",
                  )}
                >
                  <span
                    className={cn("absolute inset-y-0 left-0 transition-all duration-500", mine ? "bg-brand/25" : "bg-zinc-200/70")}
                    style={{ width: myPick ? `${pct}%` : "0%" }}
                  />
                  <span className="relative flex items-center justify-between gap-3">
                    <span>
                      <span className="block font-display text-2xl font-extrabold">{c.name}</span>
                      {c.alias && <span className="text-sm text-zinc-500">“{c.alias}”</span>}
                    </span>
                    {mine ? (
                      <span className="flex items-center gap-1 text-sm font-bold">
                        <CheckCircle2 className="h-5 w-5" /> {pct}%
                      </span>
                    ) : myPick ? (
                      <span className="text-sm font-bold text-zinc-500">{pct}%</span>
                    ) : (
                      <span className="rounded-lg bg-brand px-3 py-1.5 text-sm font-bold text-zinc-950">Votar</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          {myPick && (
            <p className="text-center text-sm text-zinc-600">
              ¡Voto registrado! {total} {total === 1 ? "persona ha" : "personas han"} votado.
            </p>
          )}
          {error && <p className="text-center text-sm text-red-700">{error}</p>}
        </>
      )}
    </div>
  );
}
