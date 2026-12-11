"use client";

import { useEffect, useState } from "react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Legend } from "recharts";
import type { Competitor, Vote } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "./ui";

/** Promedio por criterio de cada competidor, superpuesto en un radar. */
export function CriteriaRadar({
  votes,
  criteria,
  max,
  a,
  b,
}: {
  votes: Vote[];
  criteria: string[];
  max: number;
  a: Competitor | null;
  b: Competitor | null;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const avg = (cid: string | undefined, k: string) => {
    if (!cid) return 0;
    const vs = votes.filter((v) => v.competitor_id === cid);
    if (!vs.length) return 0;
    return Math.round((vs.reduce((s, v) => s + (Number(v.scores?.[k]) || 0), 0) / vs.length) * 10) / 10;
  };
  const data = criteria.map((k) => ({ criterio: k, A: avg(a?.id, k), B: avg(b?.id, k) }));

  return (
    <Card className="bg-white">
      <CardHeader className="pb-0">
        <CardTitle className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-600">
          Radar de criterios · promedio de jurados
        </CardTitle>
      </CardHeader>
      <CardContent className="h-72 pt-2">
        {mounted && (
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data} outerRadius="70%">
              <PolarGrid stroke="#e4e4e7" />
              <PolarAngleAxis dataKey="criterio" tick={{ fontSize: 11, fill: "#3f3f46", fontFamily: "var(--font-mono)" }} />
              <PolarRadiusAxis domain={[0, max]} tick={false} axisLine={false} />
              <Radar
                name={a?.name ?? "A"}
                dataKey="A"
                stroke="#09090b"
                fill="#09090b"
                fillOpacity={0.18}
                strokeWidth={2}
                isAnimationActive
              />
              <Radar
                name={b?.name ?? "B"}
                dataKey="B"
                stroke="#3ECF8E"
                fill="#3ECF8E"
                fillOpacity={0.3}
                strokeWidth={2}
                isAnimationActive
              />
              <Legend wrapperStyle={{ fontSize: 11, fontFamily: "var(--font-mono)" }} />
            </RadarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
