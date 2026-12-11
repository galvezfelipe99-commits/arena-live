import type { Metadata } from "next";
import { BracketView } from "@/components/bracket-view";

export const metadata: Metadata = { title: "Llaves" };

export default function BracketPage() {
  return <BracketView />;
}
