import type { Metadata } from "next";
import { AudienceVote } from "@/components/audience-vote";

export const metadata: Metadata = { title: "Vota — Arena Live" };

export default function VotePage() {
  return <AudienceVote />;
}
