---
project: "Dato Claro"
current_phase: "Fase 5 Completada"
last_updated: "2027-01-01"
---

# STATUS.md — Estado del Proyecto

## Resumen Ejecutivo
Plataforma **Dato Claro** (*"Dato sobre relato"*) desplegada en estilo **Swiss International Typographic Style** (`#FFFFFF` / `#000000`, grilla de 12 columnas con bordes `1px`, `0px` radius, inversiones instantáneas). **15/15 series reales** validadas con Pydantic v2 y **4/4 deflactores** completos para el Super-Switch (`IPC`, `A3500`, `CCL`, `PBI nominal`).

## Fase 0–4 — MVP Base y Rediseño Suizo
- [x] Docs-as-Code (`SPEC.md`, `AGENTS.md`, `DESIGN.md`, `docs/METODOLOGIA.md`, `STATUS.md`)
- [x] ETL en Python + BCRA API v4.0 + workflows GitHub Actions (`etl-daily.yml`, `validate-pr.yml`)
- [x] Frontend Next.js 15.5 + Apache ECharts modular + Super-Switch + 4 tableros SSG + Comparador Día 1 a Día N + Metodología
- [x] Detector de Recortes (`POST /api/detector` con Gemini Flash *Text-to-Query* y fallback local)
- [x] Exportador de Tarjetas Verificables (PNG `16:9` y `1:1` con QR)
- [x] Rediseño completo a Swiss International Typographic Style (`038dcac`)

## Fase 5 — Deflactores, Catálogo Ampliado y Hitos Históricos
- [x] `data/deflators.json` completo: `ipc_empalmado` (118), `usd_a3500` (5.879), `usd_ccl` (5.112), `pbi_nominal` (792)
- [x] Catálogo ampliado de 9 a **15 series reales** (`base_monetaria_bcra`, `inflacion_brasil_wb`, `inflacion_chile_wb`, `recaudacion_tributaria`, `indice_salarios_indec`, `linea_indigencia_cba`)
- [x] `events.json` integrado en `TimeSeriesChart.tsx` y `BoardView.tsx` (toggle *Hitos históricos* + tabla en rango visible)
- [x] Validación Pydantic 15/15 series y `catalog.json`

## Próximas Fases
- **Fase 6 — Detector IA en Producción:** Configurar `GEMINI_API_KEY` en Vercel y agregar acordeones de enfoques económicos atribuidos en `RadiografiaCard.tsx`.
- **Fase 7 — Calidad y Escala (Oleada 2):** Crear `docs/ARCHITECTURE.md`, tests unitarios de `transforms.ts` y `etl/schema.py`, migrar caché/rate-limit a Upstash Redis y sumar tableros adicionales (Sector Externo, Energía, Educación, Seguridad, Instituciones, Demografía).
