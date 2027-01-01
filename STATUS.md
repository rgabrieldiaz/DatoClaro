---
project: "Dato Claro"
current_phase: "MVP v1 Completo y Verificado"
last_updated: "2026-12-31"
---

# STATUS.md — Estado del Proyecto

## Resumen Ejecutivo
Arquitectura Docs-as-Code, metodología científica (`docs/METODOLOGIA.md`), esquema de datos v1, pipeline ETL en Python (actualizado a **BCRA API v4.0**), workflows de GitHub Actions y aplicación Next.js (App Router + Apache ECharts modular + Super-Switch + Detector de Recortes + Tarjetas Verificables con QR) integrados y operativos bajo la marca **Dato Claro**.

## Fase 0 — Fundación y Docs-as-Code
- [x] `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `eslint.config.mjs`, `.gitignore`
- [x] `src/config/brand.ts` (`Dato Claro` · `OPEN DATA` · `Dato sobre relato`)
- [x] `SPEC.md`, `AGENTS.md`, `DESIGN.md`, `docs/METODOLOGIA.md`, `STATUS.md`

## Fase 1 — Pipeline ETL y GitHub Actions
- [x] `etl/requirements.txt`, `etl/schema.py`, `etl/sources.yaml`, `etl/run_etl.py` (incluye BCRA v4.0 paginado y deflactores IPC + A3500)
- [x] `data/governments.json`, `data/events.json`
- [x] `.github/workflows/etl-daily.yml`, `.github/workflows/validate-pr.yml`
- [x] Primera corrida real de ETL: **9/9 series** descargadas y validadas contra Pydantic (`data/series/*.json`, `data/catalog.json`, `data/deflators.json`)

## Fase 2 — Visualización, Tableros y Super-Switch
- [x] `src/types/series.ts`, `src/lib/transforms.ts`, `src/lib/data-loader.ts`, `src/lib/url-state.ts`
- [x] `Navbar.tsx`, `SuperSwitch.tsx`, `TimeSeriesChart.tsx`, `DayOneComparator.tsx`, `MethodologyDrawer.tsx`
- [x] Páginas `/tableros/[board]`, `/comparar`, `/metodologia`

## Fase 3 — Detector de Recortes (IA Text-to-Query)
- [x] `src/lib/detector-prompt.ts`, `src/app/api/detector/route.ts` (Gemini Flash + fallback local)
- [x] `ClaimInput.tsx`, `AnalysisSteps.tsx`, `RadiografiaCard.tsx`, `DetectorHomeClient.tsx`, `src/app/page.tsx`

## Fase 4 — Exportador y Verificación
- [x] `src/components/export/VerifiableCardModal.tsx` (PNG 16:9 y 1:1 con QR en cliente)
- [x] Borradores `Gemini_*.md` y HTML de referencia movidos a `docs/referencias-chat/` (ignorado en `.gitignore`)
- [x] Git inicializado con remoto `origin` -> `https://github.com/rgabrieldiaz/DatoClaro.git` (sin push automático)
- [ ] Configurar `GEMINI_API_KEY` en `.env.local` y Vercel (opcional; sin key usa fallback local)
- [ ] Agregar deflactores `usd_ccl` y `pbi_nominal` en `data/deflators.json` para habilitar conversiones USD CCL y % PBI en el Super-Switch
