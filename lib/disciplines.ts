import type { EventConfig } from "./types";

/** Plantillas de disciplina: demuestran que el mismo esquema sirve para cualquier competencia. */
export const DISCIPLINES: Record<string, { label: string; config: EventConfig }> = {
  freestyle: {
    label: "Freestyle Rap",
    config: {
      criteria: ["Flow", "Punchlines", "Puesta en escena"],
      max_score: 10,
      format: "1vs1",
      weights: { Flow: 40, Punchlines: 40, "Puesta en escena": 20 },
    },
  },
  breakdance: {
    label: "Breakdance 1v1",
    config: {
      criteria: ["Técnica", "Musicalidad", "Originalidad", "Ejecución"],
      max_score: 10,
      format: "1vs1",
      weights: { Técnica: 30, Musicalidad: 25, Originalidad: 25, Ejecución: 20 },
    },
  },
  skateboarding: {
    label: "Skateboarding Street",
    config: {
      criteria: ["Dificultad", "Ejecución", "Estilo", "Uso del spot"],
      max_score: 10,
      format: "heat",
      weights: { Dificultad: 35, Ejecución: 30, Estilo: 20, "Uso del spot": 15 },
    },
  },
  pitch: {
    label: "Pitch de Startups",
    config: {
      criteria: ["Problema", "Producto", "Mercado", "Equipo"],
      max_score: 10,
      format: "ronda",
      weights: { Problema: 25, Producto: 35, Mercado: 25, Equipo: 15 },
    },
  },
  debate: {
    label: "Debate",
    config: { criteria: ["Argumentación", "Refutación", "Oratoria"], max_score: 10, format: "1vs1" },
  },
  hackathon: {
    label: "Hackathon",
    config: { criteria: ["Innovación", "Ejecución técnica", "Pitch"], max_score: 10, format: "equipos" },
  },
  deportes: {
    label: "Deportes",
    config: { criteria: ["Puntos"], max_score: 100, format: "partido" },
  },
  esports: {
    label: "Esports",
    config: { criteria: ["Rondas ganadas"], max_score: 13, format: "equipos" },
  },
};

export function disciplineLabel(key: string): string {
  return DISCIPLINES[key]?.label ?? key.charAt(0).toUpperCase() + key.slice(1);
}

export function normalizeConfig(config: Partial<EventConfig> | null | undefined): EventConfig {
  const criteria = Array.isArray(config?.criteria) && config.criteria.length > 0 ? config.criteria : ["Puntaje"];
  const max = typeof config?.max_score === "number" && config.max_score > 0 ? config.max_score : 10;
  return { criteria, max_score: max, format: config?.format };
}
