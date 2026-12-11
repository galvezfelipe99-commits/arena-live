const STEPS = ["Criterios", "Voto Live", "Llaves Auto", "Ranking Histórico"];

export function Hero() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-[#F7F8FA] px-5 py-5 sm:px-7">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(#d4d4d8_1px,transparent_1px)] [background-size:14px_14px]"
      />
      <div className="relative grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-700">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand" />
            </span>
            Live Telemetry • Supabase Realtime
          </span>
          <h1 className="font-display text-2xl font-extrabold tracking-tighter sm:text-3xl">
            Arena Live<span className="text-brand">.</span>
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-600">
            La plataforma universal para organizar competencias en vivo y construir ligas con rankings históricos oficiales:
            configuras tus criterios, los jurados votan en tiempo real y el sistema arma las llaves y actualiza el ranking
            global.
          </p>
        </div>
        <ol className="flex flex-wrap items-center gap-1.5">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className="flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2 py-1">
                <span className="font-mono text-[10px] font-semibold text-brand">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-zinc-800">{s}</span>
              </span>
              {i < STEPS.length - 1 && <span className="font-mono text-[10px] text-zinc-400">→</span>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
