---
title: "ARCHITECTURE.md — Arquitectura Técnica de Dato Claro"
last_updated: "2027-01-01"
---

# Arquitectura Técnica — Dato Claro

**Dato Claro** (*"Dato sobre relato"*) opera bajo arquitectura **Git-as-a-Database** con presupuesto estricto de infraestructura **\$0/mes**.

## 1. Flujo de Datos

```mermaid
flowchart LR
    A["APIs Públicas\n(datos.gob.ar · BCRA v4.0 · World Bank · ArgentinaDatos)"] --> B["etl/run_etl.py\n(Cron diario GitHub Actions)"]
    B --> C["Validación Pydantic v2\n(etl/schema.py)"]
    C --> D["/data/*.json\n(series · catalog · deflators · governments · events · perspectives)"]
    D --> E["Next.js 15.5 App Router\n(Server Components + SSG)"]
    E --> F["Cliente Web\n(Swiss Brutalist UI + ECharts modular + Super-Switch)"]
    E --> G["POST /api/detector\n(Gemini Flash Text-to-Query + fallback local)"]
    F --> H["Exportador PNG + QR\n(Canvas HTML5 en cliente)"]
```

## 2. Capas Principales

| Capa | Ruta | Responsabilidad |
| :--- | :--- | :--- |
| **Ingesta ETL** | `etl/` | Descarga series oficiales y deflactores (`ipc_empalmado`, `usd_a3500`, `usd_ccl`, `pbi_nominal`), valida contra `SeriesV1` y conserva el JSON previo si falla una API. |
| **Almacenamiento** | `data/` | Fuente única de verdad versionada en Git. El frontend **nunca** consulta APIs externas de estadísticas en tiempo de ejecución. |
| **Contratos y Matemática** | `src/types/series.ts`, `src/lib/transforms.ts`, `src/lib/url-state.ts` | Tipos espejo de `etl/schema.py`, conversiones puras del Super-Switch, normalización Base 100 (*Día 1 a Día N*) y serialización en URL. |
| **Carga de Datos** | `src/lib/data-loader.ts` | Lectura segura en disco (`node:fs/promises`) solo desde Server Components / Route Handlers, con validación `SAFE_ID_PATTERN`. |
| **Visualización** | `src/components/charts/` | Apache ECharts modular (`echarts/core`, `CanvasRenderer`) con bandas presidenciales, rupturas metodológicas, hitos históricos (`events.json`) y `MethodologyDrawer`. |
| **Detector de Recortes** | `src/app/api/detector/route.ts`, `src/lib/detector-prompt.ts`, `src/lib/upstash-cache.ts` | Traducción *Text-to-Query* estricta con Gemini Flash (`responseSchema`), guardrail de IDs contra `data/catalog.json`, caché/rate-limit distribuido vía Upstash Redis REST (con fallback automático a memoria) y degradación a búsqueda local. |
| **Embeds** | `src/app/embed/[seriesId]/page.tsx`, `src/components/embed/EmbedChartClient.tsx` | Vista liviana embebible (`<iframe>`) generada en SSG para diarios, newsletters y streams. |
| **Exportación** | `src/components/export/VerifiableCardModal.tsx` | Generación en cliente de Tarjetas Verificables (`16:9` y `1:1`) con código QR al estado exacto de la URL. |
| **CI/CD** | `.github/workflows/` | `etl-daily.yml` (actualización diaria 06:00 ART) y `validate-pr.yml` (Pydantic + `pytest` + `npm test` + `tsc` + `lint` + `next build`). |

## 3. Decisiones Clave

1. **Separación dato vs. interpretación:** La IA del Detector nunca genera ni calcula cifras; solo mapea lenguaje natural a un `series_id` validado del catálogo.
2. **Estética Swiss International Typographic Style:** Paleta binaria `#FFFFFF` / `#000000`, bordes `1px`, `border-radius: 0px`, tipografía `Inter` + `JetBrains Mono` (`tabular-nums`), evitando colores partidarios.
3. **Cero base de datos externa:** Elimina costos operativos y garantiza auditoría histórica completa vía Git.
