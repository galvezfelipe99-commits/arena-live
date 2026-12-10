import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** true cuando las variables de entorno están definidas. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

/**
 * Cliente único de Supabase para el navegador.
 * Si faltan las variables, se crea con valores de relleno para que el build
 * no falle; la UI muestra un aviso de configuración en ese caso.
 */
export const supabase = createClient(
  supabaseUrl || "http://localhost:54321",
  supabaseAnonKey || "public-anon-key-not-configured",
  {
    auth: { persistSession: false },
    realtime: { params: { eventsPerSecond: 20 } },
  },
);

/** Select reutilizable: batalla + evento + ambos competidores. */
export const MATCH_SELECT =
  "*, event:events(*), competitor_a:competitors!matches_competitor_a_id_fkey(*), competitor_b:competitors!matches_competitor_b_id_fkey(*)";
