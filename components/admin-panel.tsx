"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CirclePlay, Flag, Plus, RotateCcw, Save, Settings2, Swords, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { MATCH_SELECT, isSupabaseConfigured, supabase } from "@/lib/supabase";
import { DISCIPLINES, disciplineLabel, normalizeConfig } from "@/lib/disciplines";
import type { Competitor, EventRow, MatchStatus, MatchWithRelations } from "@/lib/types";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, Input, Select, StatusBadge } from "./ui";
import { SetupNotice } from "./setup-notice";

interface EventForm {
  name: string;
  discipline: string;
  customDiscipline: string;
  criteria: string;
  maxScore: number;
}

function formFromEvent(e: EventRow | null): EventForm {
  if (!e) {
    const preset = DISCIPLINES.freestyle.config;
    return { name: "", discipline: "freestyle", customDiscipline: "", criteria: preset.criteria.join(", "), maxScore: preset.max_score };
  }
  const cfg = normalizeConfig(e.config);
  const known = e.discipline in DISCIPLINES;
  return {
    name: e.name,
    discipline: known ? e.discipline : "otra",
    customDiscipline: known ? "" : e.discipline,
    criteria: cfg.criteria.join(", "),
    maxScore: cfg.max_score,
  };
}

export function AdminPanel() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [eventId, setEventId] = useState<string>("");
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [matches, setMatches] = useState<MatchWithRelations[]>([]);
  const [form, setForm] = useState<EventForm>(formFromEvent(null));
  const [isNew, setIsNew] = useState(false);
  const [newComp, setNewComp] = useState({ name: "", alias: "" });
  const [newMatch, setNewMatch] = useState({ round: "", a: "", b: "" });
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const selected = useMemo(() => events.find((e) => e.id === eventId) ?? null, [events, eventId]);

  const report = (error: { message: string } | null, ok: string) =>
    setNotice(error ? { kind: "error", text: error.message } : { kind: "ok", text: ok });

  const loadEvents = useCallback(async () => {
    const { data, error } = await supabase.from("events").select("*").order("created_at", { ascending: true });
    if (error) return setNotice({ kind: "error", text: error.message });
    const list = (data ?? []) as EventRow[];
    setEvents(list);
    setEventId((cur) => (cur && list.some((e) => e.id === cur) ? cur : list[0]?.id ?? ""));
  }, []);

  const loadEventData = useCallback(async (id: string) => {
    if (!id) {
      setCompetitors([]);
      setMatches([]);
      return;
    }
    const [c, m] = await Promise.all([
      supabase.from("competitors").select("*").eq("event_id", id).order("created_at", { ascending: true }),
      supabase.from("matches").select(MATCH_SELECT).eq("event_id", id).order("created_at", { ascending: true }),
    ]);
    if (c.error || m.error) return setNotice({ kind: "error", text: (c.error ?? m.error)!.message });
    setCompetitors((c.data ?? []) as Competitor[]);
    setMatches((m.data ?? []) as MatchWithRelations[]);
  }, []);

  useEffect(() => {
    if (isSupabaseConfigured) void loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    void loadEventData(eventId);
    if (!isNew) setForm(formFromEvent(selected));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, selected?.id]);

  // Estado de batallas en vivo también se refleja aquí vía Realtime.
  useEffect(() => {
    if (!isSupabaseConfigured || !eventId) return;
    const channel = supabase
      .channel(`admin-matches-${eventId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches", filter: `event_id=eq.${eventId}` }, () =>
        void loadEventData(eventId),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [eventId, loadEventData]);

  function onDisciplineChange(value: string) {
    const preset = DISCIPLINES[value]?.config;
    setForm((f) => ({
      ...f,
      discipline: value,
      ...(preset ? { criteria: preset.criteria.join(", "), maxScore: preset.max_score } : {}),
    }));
  }

  async function saveEvent() {
    const discipline = (form.discipline === "otra" ? form.customDiscipline : form.discipline).trim().toLowerCase();
    const criteria = form.criteria.split(",").map((s) => s.trim()).filter(Boolean);
    if (!form.name.trim() || !discipline || criteria.length === 0) {
      return setNotice({ kind: "error", text: "Completa nombre, disciplina y al menos un criterio." });
    }
    const payload = {
      name: form.name.trim(),
      discipline,
      config: {
        criteria,
        max_score: Math.max(1, Number(form.maxScore) || 10),
        format: DISCIPLINES[discipline]?.config.format ?? "1vs1",
        weights: Object.fromEntries(
          criteria.map((k) => [
            k,
            DISCIPLINES[discipline]?.config.weights?.[k] ?? Math.round(100 / criteria.length),
          ]),
        ),
      },
    };
    setBusy(true);
    if (isNew || !selected) {
      const { data, error } = await supabase.from("events").insert(payload).select().single();
      setBusy(false);
      report(error, "Evento creado.");
      if (!error && data) {
        setIsNew(false);
        await loadEvents();
        setEventId((data as EventRow).id);
      }
    } else {
      const { error } = await supabase.from("events").update(payload).eq("id", selected.id);
      setBusy(false);
      report(error, "Disciplina y reglas actualizadas.");
      if (!error) await loadEvents();
    }
  }

  async function addCompetitor() {
    if (!eventId || !newComp.name.trim()) return;
    setBusy(true);
    const { error } = await supabase
      .from("competitors")
      .insert({ event_id: eventId, name: newComp.name.trim(), alias: newComp.alias.trim() || null });
    setBusy(false);
    report(error, "Competidor agregado.");
    if (!error) {
      setNewComp({ name: "", alias: "" });
      await loadEventData(eventId);
    }
  }

  async function createMatch() {
    if (!eventId || !newMatch.a || !newMatch.b || newMatch.a === newMatch.b) {
      return setNotice({ kind: "error", text: "Elige dos competidores distintos." });
    }
    setBusy(true);
    const { error } = await supabase.from("matches").insert({
      event_id: eventId,
      round: newMatch.round.trim() || `Batalla ${matches.length + 1}`,
      competitor_a_id: newMatch.a,
      competitor_b_id: newMatch.b,
      status: "pending",
    });
    setBusy(false);
    report(error, "Batalla creada.");
    if (!error) {
      setNewMatch({ round: "", a: "", b: "" });
      await loadEventData(eventId);
    }
  }

  async function setStatus(match: MatchWithRelations, status: MatchStatus) {
    setBusy(true);
    if (status === "live") {
      // Solo una batalla en vivo a la vez: la anterior pasa a finalizada.
      const { error } = await supabase.from("matches").update({ status: "finished" }).eq("status", "live").neq("id", match.id);
      if (error) {
        setBusy(false);
        return report(error, "");
      }
    }
    const { error } = await supabase.from("matches").update({ status }).eq("id", match.id);
    setBusy(false);
    report(error, status === "live" ? `${match.round} está EN VIVO.` : "Estado actualizado.");
    if (!error) await loadEventData(eventId);
  }

  if (!isSupabaseConfigured) return <SetupNotice />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Panel Admin</h1>
          <p className="text-sm text-zinc-600">
            Un mismo esquema para cualquier disciplina: cambia criterios y escala sin tocar la base de datos.
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Select
            value={isNew ? "" : eventId}
            onChange={(e) => {
              setIsNew(false);
              setEventId(e.target.value);
            }}
            className="min-w-0 flex-1 sm:w-64 sm:flex-none"
          >
            {isNew && <option value="">Nuevo evento…</option>}
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </Select>
          <Button
            variant="outline"
            onClick={() => {
              setIsNew(true);
              setForm(formFromEvent(null));
            }}
          >
            <Plus className="h-4 w-4" /> Nuevo
          </Button>
        </div>
      </div>

      {notice && (
        <div
          className={
            notice.kind === "ok"
              ? "rounded-lg border border-brand bg-brand-soft px-3 py-2 text-sm font-medium"
              : "rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
          }
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        {/* ---- Evento / Disciplina ---- */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings2 className="h-4 w-4" /> {isNew || !selected ? "Nuevo evento" : "Evento y disciplina"}
            </CardTitle>
            <CardDescription>Plantillas de criterios por disciplina; puedes editarlas libremente.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-600">Plantillas · 1 clic</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(DISCIPLINES).map(([key, d]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      onDisciplineChange(key);
                      toast.success(`Plantilla ${d.label} aplicada`, { description: "Guarda para publicarla en vivo." });
                    }}
                    className={
                      form.discipline === key
                        ? "rounded-md border border-brand bg-brand px-2.5 py-1 text-xs font-bold text-zinc-950"
                        : "rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:border-zinc-400"
                    }
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              {DISCIPLINES[form.discipline]?.config.weights && (
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(DISCIPLINES[form.discipline].config.weights ?? {}).map(([k, w]) => (
                    <span key={k} className="rounded border border-zinc-200 bg-[#F7F8FA] px-2 py-0.5 font-mono text-[11px]">
                      {k} <span className="font-semibold text-zinc-950">{w}%</span>
                    </span>
                  ))}
                  <span className="rounded bg-brand-soft px-2 py-0.5 font-mono text-[11px] font-semibold">Σ 100%</span>
                </div>
              )}
            </div>
            <Field label="Nombre">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ej. Copa Debate 2026" />
            </Field>
            <Field label="Disciplina">
              <Select value={form.discipline} onChange={(e) => onDisciplineChange(e.target.value)}>
                {Object.entries(DISCIPLINES).map(([key, d]) => (
                  <option key={key} value={key}>
                    {d.label}
                  </option>
                ))}
                <option value="otra">Otra…</option>
              </Select>
            </Field>
            {form.discipline === "otra" && (
              <Field label="Nombre de la disciplina">
                <Input
                  value={form.customDiscipline}
                  onChange={(e) => setForm({ ...form, customDiscipline: e.target.value })}
                  placeholder="Ej. Ajedrez, Cocina, Baile"
                />
              </Field>
            )}
            <Field label="Criterios (separados por coma)">
              <Input value={form.criteria} onChange={(e) => setForm({ ...form, criteria: e.target.value })} />
            </Field>
            <Field label="Puntaje máximo por criterio">
              <Input
                type="number"
                min={1}
                value={form.maxScore}
                onChange={(e) => setForm({ ...form, maxScore: Number(e.target.value) })}
              />
            </Field>
            <Button onClick={saveEvent} disabled={busy} className="w-full">
              <Save className="h-4 w-4" /> {isNew || !selected ? "Crear evento" : "Guardar cambios"}
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {/* ---- Competidores ---- */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-4 w-4" /> Competidores
                {selected && <Badge variant="outline">{disciplineLabel(selected.discipline)}</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={newComp.name}
                  onChange={(e) => setNewComp({ ...newComp, name: e.target.value })}
                  placeholder="Nombre"
                  disabled={!eventId || isNew}
                />
                <Input
                  value={newComp.alias}
                  onChange={(e) => setNewComp({ ...newComp, alias: e.target.value })}
                  placeholder="Alias (opcional)"
                  disabled={!eventId || isNew}
                />
                <Button variant="outline" onClick={addCompetitor} disabled={busy || !eventId || isNew || !newComp.name.trim()}>
                  <Plus className="h-4 w-4" /> Agregar
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {competitors.length === 0 && <p className="text-sm text-zinc-500">Sin competidores todavía.</p>}
                {competitors.map((c) => (
                  <span key={c.id} className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-sm">
                    <span className="font-semibold">{c.name}</span>
                    {c.alias && <span className="text-zinc-500"> · {c.alias}</span>}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* ---- Batallas ---- */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Swords className="h-4 w-4" /> Batallas
              </CardTitle>
              <CardDescription>Crea enfrentamientos y controla cuál aparece en el marcador.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                <Input
                  value={newMatch.round}
                  onChange={(e) => setNewMatch({ ...newMatch, round: e.target.value })}
                  placeholder="Ronda (ej. Final)"
                  disabled={!eventId || isNew}
                />
                <Select value={newMatch.a} onChange={(e) => setNewMatch({ ...newMatch, a: e.target.value })} disabled={!eventId || isNew}>
                  <option value="">Competidor A</option>
                  {competitors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Select value={newMatch.b} onChange={(e) => setNewMatch({ ...newMatch, b: e.target.value })} disabled={!eventId || isNew}>
                  <option value="">Competidor B</option>
                  {competitors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Button onClick={createMatch} disabled={busy || !eventId || isNew}>
                  <Plus className="h-4 w-4" /> Crear
                </Button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
                <table className="w-full text-sm">
                  <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-600">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Ronda</th>
                      <th className="px-4 py-2.5 font-semibold">Enfrentamiento</th>
                      <th className="px-4 py-2.5 font-semibold">Estado</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matches.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">
                          Sin batallas en este evento.
                        </td>
                      </tr>
                    )}
                    {matches.map((m) => (
                      <tr key={m.id} className="border-b border-zinc-100 last:border-0">
                        <td className="px-4 py-2.5 font-medium">{m.round}</td>
                        <td className="px-4 py-2.5">
                          {m.competitor_a?.name ?? "?"} <span className="text-zinc-400">vs</span> {m.competitor_b?.name ?? "?"}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={m.status} />
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1.5">
                            {m.status !== "live" && (
                              <Button size="sm" onClick={() => setStatus(m, "live")} disabled={busy}>
                                <CirclePlay className="h-3.5 w-3.5" /> En vivo
                              </Button>
                            )}
                            {m.status === "live" && (
                              <Button size="sm" variant="outline" onClick={() => setStatus(m, "finished")} disabled={busy}>
                                <Flag className="h-3.5 w-3.5" /> Finalizar
                              </Button>
                            )}
                            {m.status === "finished" && (
                              <Button size="sm" variant="ghost" onClick={() => setStatus(m, "pending")} disabled={busy}>
                                <RotateCcw className="h-3.5 w-3.5" /> Reabrir
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
