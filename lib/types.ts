export type MatchStatus = "pending" | "live" | "finished";

export interface EventConfig {
  criteria: string[];
  max_score: number;
  format?: string;
  /** Peso % por criterio (suma 100). Opcional. */
  weights?: Record<string, number>;
}

export interface EventRow {
  id: string;
  name: string;
  discipline: string;
  description: string | null;
  config: EventConfig;
  created_at: string;
}

export interface Competitor {
  id: string;
  event_id: string;
  name: string;
  alias: string | null;
  country?: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface Match {
  id: string;
  event_id: string;
  round: string;
  competitor_a_id: string | null;
  competitor_b_id: string | null;
  status: MatchStatus;
  created_at: string;
  updated_at: string;
}

export interface MatchWithRelations extends Match {
  event: EventRow | null;
  competitor_a: Competitor | null;
  competitor_b: Competitor | null;
}

export interface Vote {
  id: string;
  match_id: string;
  competitor_id: string;
  judge_name: string;
  scores: Record<string, number>;
  total: number;
  created_at: string;
  updated_at: string;
}

export type RealtimeState = "connecting" | "live" | "offline";
