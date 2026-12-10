# Arena Live

Plataforma de gestión y votación **en tiempo real** para competencias, construida con Next.js (App Router), Tailwind CSS y **Supabase Realtime**. El esquema es universal (disciplina + criterios en `jsonb`), y la demo trae una batalla de Freestyle.

## Vistas

| Ruta     | Qué hace |
| -------- | -------- |
| `/`      | Marcador en vivo: batalla activa, puntajes que se actualizan solos con Realtime, votos por jurado. |
| `/vote`  | Voto del público: un toque por persona y batalla (QR en el marcador); barra en vivo en la pantalla grande. |
| `/judge` | Panel de jurado (mobile-first): elige la batalla, puntúa por criterio y envía. Corregir el voto lo sobrescribe (upsert). |
| `/admin` | Crea eventos, cambia la disciplina y sus criterios, agrega competidores, crea batallas y decide cuál está EN VIVO. |

## Puesta en marcha

1. Crea un proyecto en [Supabase](https://supabase.com) y en **SQL Editor** ejecuta `supabase/schema.sql` (tablas, Realtime, RLS demo y datos de prueba).
2. Copia `.env.local.example` a `.env.local` y completa `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API).
3. Instala y ejecuta:

```bash
npm install
npm run dev
```

Abre `/` en una pantalla y `/judge` en el celular: cada voto aparece en el marcador al instante.

## Modelo de datos

- `events` — competencia; `discipline` + `config` (`criteria`, `max_score`, `format`).
- `competitors` — participantes de un evento.
- `matches` — enfrentamientos 1vs1 con `status` `pending | live | finished` (Realtime).
- `votes` — un registro por (batalla, competidor, jurado) con `scores` por criterio y `total` (Realtime).

> Las políticas RLS son abiertas para la demo. Antes de producción, restringe la escritura a usuarios autenticados con rol de jurado/admin.
