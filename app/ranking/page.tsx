import type { Metadata } from "next";
import { WorldRanking } from "@/components/world-ranking";

export const metadata: Metadata = { title: "Ranking Mundial — Arena Live" };

export default function RankingPage() {
  return <WorldRanking />;
}
