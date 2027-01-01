---
project: "Dato Claro"
current_phase: "Oleada 2 Completada"
last_updated: "2027-01-01"
---

# STATUS.md — Estado del Proyecto

## Resumen Ejecutivo
Plataforma **Dato Claro** (*"Dato sobre relato"*) en estilo **Swiss International Typographic Style** (`#FFFFFF` / `#000000`, grilla 12 columnas, bordes `1px`, `0px` radius). **20 series reales** validadas con Pydantic v2, **4/4 deflactores**, caché/rate-limit distribuido opcional vía **Upstash Redis REST**, embeds `<iframe>` (`/embed/[seriesId]`), enfoques económicos atribuidos y tests en CI.

## Fases Completadas (0 a 7 + Oleada 2)
- [x] Docs-as-Code (`SPEC.md`, `AGENTS.md`, `DESIGN.md`, `docs/METODOLOGIA.md`, `docs/ARCHITECTURE.md`, `STATUS.md`)
- [x] ETL Python (`datos.gob.ar`, `BCRA v4.0`, `World Bank`, `ArgentinaDatos` + cálculo diario `brecha_cambiaria_pct`)
- [x] Rediseño Swiss International Typographic Style (`038dcac`)
- [x] Fase 5: 4/4 deflactores + toggle *Hitos históricos* (`events.json`) (`6194eac`)
- [x] Fase 6: Enfoques económicos atribuidos (`data/perspectives.json` + acordeón en `RadiografiaCard.tsx`) (`e1236c3`)
- [x] Fase 7: `docs/ARCHITECTURE.md`, `pytest etl/tests` y `npm test` integrados en CI (`5f0b071`)
- [x] **Oleada 2 — Entregable 1 (Datos):** `brecha_cambiaria_pct` (3.399 obs diarias), `riesgo_pais_embi` (7.779 obs), `pbi_per_capita_wb` (66 obs), `inflacion_uruguay_wb` (66 obs) e `inflacion_peru_wb` (66 obs) — **20/20 series en `catalog.json`**
- [x] **Oleada 2 — Entregable 2 (Escala):** `src/lib/upstash-cache.ts` (REST nativo, sin dependencias) conectado a `/api/detector` con fallback automático a memoria
- [x] **Oleada 2 — Entregable 3 (Embeds):** Ruta SSG `/embed/[seriesId]` + botón `EMBED </>` en `BoardView.tsx`

## Configuración Manual Opcional (Vercel)
- [ ] `GEMINI_API_KEY`: activar Gemini Flash en `/api/detector` (sin key usa búsqueda local)
- [ ] `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`: activar caché/rate-limit distribuido (sin env vars usa memoria)
- [ ] Dominio propio definitivo en Vercel y `src/config/brand.ts`
