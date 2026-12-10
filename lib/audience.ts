"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";

export interface AudienceVote {
  id: string;
  match_id: string;
  competitor_id: string;
  voter_id: string;
  created_at: string;
}

const VOTER_KEY = "arena-live:voter-id";

/** Id anónimo y estable por navegador para "1 voto por persona". */
export function getVoterId(): string {
  try {
    let id = window.localStorage.getItem(VOTER_KEY);
    if (!id) {
      id = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
      window.localStorage.setItem(VOTER_KEY, id);
    }
    return id;
  } catch {
    return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

/** Conteo del público por competidor, en vivo vía Realtime. */
export function useAudienceTally(matchId: string | null) {
  const [votes, setVotes] = useState<AudienceVote[]>([]);

  const load = useCallback(async () => {
    if (!matchId) return setVotes([]);
    const { data } = await supabase.from("audience_votes").select("*").eq("match_id", matchId);
    setVotes((data ?? []) as AudienceVote[]);
  }, [matchId]);

  useEffect(() => {
    if (!matchId) {
      setVotes([]);
      return;
    }
    void load();
    const channel = supabase
      .channel(`audience-${matchId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "audience_votes", filter: `match_id=eq.${matchId}` },
        () => void load(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [matchId, load]);

  const counts: Record<string, number> = {};
  for (const v of votes) counts[v.competitor_id] = (counts[v.competitor_id] ?? 0) + 1;
  return { counts, total: votes.length, votes };
}
