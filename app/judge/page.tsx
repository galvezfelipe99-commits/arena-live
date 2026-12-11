import type { Metadata } from "next";
import { JudgePanel } from "@/components/judge-panel";

export const metadata: Metadata = { title: "Panel de Jurado" };

export default function JudgePage() {
  return <JudgePanel />;
}
