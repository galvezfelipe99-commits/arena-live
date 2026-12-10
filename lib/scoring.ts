import type { Vote } from "./types";

export interface Tally {
  totals: Record<string, number>;
  judges: string[];
  /** judge -> competitorId -> total */
  byJudge: Record<string, Record<string, number>>;
}

export function tallyVotes(votes: Vote[]): Tally {
  const totals: Record<string, number> = {};
  const byJudge: Record<string, Record<string, number>> = {};
  for (const v of votes) {
    const t = Number(v.total) || 0;
    totals[v.competitor_id] = (totals[v.competitor_id] ?? 0) + t;
    byJudge[v.judge_name] ??= {};
    byJudge[v.judge_name][v.competitor_id] = t;
  }
  return { totals, judges: Object.keys(byJudge).sort(), byJudge };
}

export function sumScores(scores: Record<string, number>): number {
  return Object.values(scores).reduce((acc, n) => acc + (Number(n) || 0), 0);
}
