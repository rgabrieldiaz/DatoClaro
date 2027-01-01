---
project: "Dato Claro"
current_phase: "Fase 6 Completada"
last_updated: "2027-01-01"
---

# STATUS.md — Estado del Proyecto

## Resumen Ejecutivo
Plataforma **Dato Claro** (*"Dato sobre relato"*) desplegada en estilo **Swiss International Typographic Style** (`#FFFFFF` / `#000000`, grilla de 12 columnas con bordes `1px`, `0px` radius, inversiones instantáneas). **15/15 series reales** validadas con Pydantic v2, **4/4 deflactores** completos y acordeón de enfoques económicos atribuidos en el Detector de Recortes.

## Fase 0–5 — MVP Base, Rediseño Suizo y Catálogo Ampliado
- [x] Docs-as-Code (`SPEC.md`, `AGENTS.md`, `DESIGN.md`, `docs/METODOLOGIA.md`, `STATUS.md`)
- [x] ETL en Python + BCRA API v4.0 + workflows GitHub Actions (`etl-daily.yml`, `validate-pr.yml`)
- [x] Frontend Next.js 15.5 + Apache ECharts modular + Super-Switch + 4 tableros SSG + Comparador Día 1 a Día N + Metodología
- [x] Detector de Recortes (`POST /api/detector` con Gemini Flash *Text-to-Query* y fallback local)
- [x] Exportador de Tarjetas Verificables (PNG `16:9` y `1:1` con QR)
- [x] Rediseño completo a Swiss International Typographic Style (`038dcac`)
- [x] Fase 5: 4/4 deflactores (`ipc_empalmado`, `usd_a3500`, `usd_ccl`, `pbi_nominal`), 15/15 series reales y toggle *Hitos históricos* (`events.json`) (`6194eac`)

## Fase 6 — Enfoques Económicos Atribuidos y Detector IA
- [x] `data/perspectives.json` (2 enfoques técnicos atribuidos con fuente verificable por cada uno de los 4 tableros)
- [x] `loadPerspectives()` en `src/lib/data-loader.ts`
- [x] Acordeón colapsable de 2 columnas en estilo suizo integrado en `RadiografiaCard.tsx`
- [ ] Acción manual: cargar `GEMINI_API_KEY` en Vercel (Settings → Environment Variables) para activar modo Gemini Flash en producción (sin la clave usa fallback local)

## Próxima Fase
- **Fase 7 — Calidad, Tests y Escala (Oleada 2):** Crear `docs/ARCHITECTURE.md`, tests unitarios de `src/lib/transforms.ts` y `etl/schema.py`, migrar caché/rate-limit de `/api/detector` a Upstash Redis (free tier) si crece el tráfico y sumar tableros adicionales (Sector Externo, Energía, Educación, Seguridad, Instituciones, Demografía) y series nivel B/C.
