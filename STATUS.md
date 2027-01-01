---
project: "Dato Claro"
current_phase: "Fase 7 Completada"
last_updated: "2027-01-01"
---

# STATUS.md — Estado del Proyecto

## Resumen Ejecutivo
Plataforma **Dato Claro** (*"Dato sobre relato"*) desplegada en estilo **Swiss International Typographic Style** (`#FFFFFF` / `#000000`, grilla de 12 columnas con bordes `1px`, `0px` radius, inversiones instantáneas). **15/15 series reales** validadas con Pydantic v2, **4/4 deflactores** completos, enfoques económicos atribuidos, documentación de arquitectura y tests automatizados en CI.

## Fases Completadas (0 a 7)
- [x] Docs-as-Code (`SPEC.md`, `AGENTS.md`, `DESIGN.md`, `docs/METODOLOGIA.md`, `docs/ARCHITECTURE.md`, `STATUS.md`)
- [x] ETL en Python + BCRA API v4.0 + workflows GitHub Actions (`etl-daily.yml`, `validate-pr.yml`)
- [x] Frontend Next.js 15.5 + Apache ECharts modular + Super-Switch + 4 tableros SSG + Comparador Día 1 a Día N + Metodología
- [x] Detector de Recortes (`POST /api/detector` con Gemini Flash *Text-to-Query* y fallback local) + acordeón de enfoques atribuidos (`data/perspectives.json`)
- [x] Exportador de Tarjetas Verificables (PNG `16:9` y `1:1` con QR)
- [x] Rediseño completo a Swiss International Typographic Style (`038dcac`)
- [x] Fase 5: 4/4 deflactores (`ipc_empalmado`, `usd_a3500`, `usd_ccl`, `pbi_nominal`), 15/15 series reales y toggle *Hitos históricos* (`events.json`) (`6194eac`)
- [x] Fase 6: `data/perspectives.json` y acordeón en `RadiografiaCard.tsx` (`e1236c3`)
- [x] Fase 7: `docs/ARCHITECTURE.md`, `etl/tests/test_schema.py` (pytest) y `tests/transforms.test.ts` (Node 24 test runner) integrados en CI

## Acciones Opcionales / Oleada 2
- [ ] Cargar `GEMINI_API_KEY` en Vercel (Settings → Environment Variables) para activar modo Gemini Flash en producción (sin la clave usa fallback local)
- [ ] Migrar caché/rate-limit de `/api/detector` a Upstash Redis (free tier) si crece el tráfico
- [ ] Evaluar dominio propio definitivo (`datoclaro.org`)
- [ ] Sumar tableros de Oleada 2 (Sector Externo, Energía, Educación, Seguridad, Instituciones, Demografía) y series nivel B/C (UTDT / ODSA-UCA / EMBI+)
