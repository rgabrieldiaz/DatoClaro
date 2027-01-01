---
title: "AGENTS.md — Reglas de Desarrollo para Google Antigravity"
project: "Dato Claro"
phase: "Fase 2 — Frontend (Next.js + ECharts + Super-Switch)"
last_updated: "2026-12-31"
---

# AGENTS.md — Instrucciones para Agentes de Código

Antes de escribir o modificar código en este repositorio, leé obligatoriamente `SPEC.md`, `STATUS.md` y `docs/METODOLOGIA.md`. Este proyecto opera bajo arquitectura **Docs-as-Code** y presupuesto estricto **\$0/mes**.

---

## 1. Reglas Inquebrantables de Arquitectura

1. **Git-as-a-Database (Cero APIs externas en Frontend):**
   * Los componentes de Next.js **NUNCA** deben hacer `fetch` a `datos.gob.ar`, BCRA ni Banco Mundial en tiempo de ejecución.
   * Toda serie histórica se lee exclusivamente desde `/data/series/*.json`, `/data/catalog.json`, `/data/deflators.json`, `/data/governments.json` y `/data/events.json` mediante `src/lib/data-loader.ts`.
   * No introducir bases de datos externas (Firebase, Supabase, Prisma).
2. **Contrato de Datos Estricto:**
   * `src/types/series.ts` debe ser un espejo exacto de `etl/schema.py` (Esquema JSON v1).
   * No modificar archivos dentro de `/data/` manualmente (salvo semillas base como `governments.json` y `events.json`); las series son generadas únicamente por el pipeline Python (`etl/run_etl.py`).
3. **Rendimiento y Bundle (Vercel Free Tier):**
   * Usar **Server Components** por defecto para leer `/data/*.json` y pasar solo los datos necesarios a los **Client Components** (`"use client"`).
   * Cargar Apache ECharts de forma modular (`echarts/core` + solo los componentes necesarios).

---

## 2. Neutralidad Metodológica y Rigor de Datos

1. **Prohibición de datos inventados o hardcodeados:**
   * Nunca escribir cifras económicas, porcentajes ni fechas de ejemplo "de memoria" dentro de la UI. Todo KPI, variación y etiqueta debe calcularse determinísticamente a partir de `observations`.
2. **Lenguaje estrictamente técnico:**
   * Prohibido usar veredictos editoriales ("Verdadero", "Falso", "Mentira", "Éxito", "Fracaso") o adjetivos políticos en labels, tooltips o alertas.
   * Usar únicamente descriptores objetivos: `Nivel A (Oficial)`, `Sin histórico comparable`, `Ruptura metodológica`, `Dato preliminar`.
3. **Transparencia obligatoria en cada gráfico:**
   * Todo gráfico debe renderizar la insignia de **Nivel de Rigor (`tier`)** y un disparador visible hacia `MethodologyDrawer` mostrando *Qué mide*, *Punto ciego* y *Último cambio de fórmula* + enlace a `source.url`.
   * **Rupturas estructurales:** Si `structural_breaks` no está vacío, `TimeSeriesChart.tsx` debe dibujar una línea vertical punteada (`markLine`) o banda discreta (`markArea`) con el `label` del quiebre.

---

## 3. Sistema de Diseño Visual (Editorial + Laboratorio)

Respetar estrictamente la paleta y tipografía definidas en `SPEC.md` y `DESIGN.md`. **Está prohibido usar colores asociados a partidos políticos argentinos** (violeta, amarillo brillante, celeste partidario o rojo puro de alarma).

### Tokens de color obligatorios
* **Fondo papel:** `#F9F9F7`
* **Superficie tarjetas:** `#FFFFFF` con borde `1px solid #E5E7EB`
* **Tinta principal:** `#111827` | **Tinta secundaria:** `#4B5563`
* **Serie primaria:** `#0F766E` (Azul petróleo / Teal profundo)
* **Alerta / Recorte destacado:** `#C2410C` (Ámbar quemado)
* **Serie secundaria / Espejo LATAM:** `#64748B` (Gris azulado, trazo punteado)
* **Bandas presidenciales (`governments.json`):** Grises neutros alternados con opacidad `0.03` a `0.065`.

### Tipografía
* Títulos y encabezados: `Newsreader` (`font-serif`).
* Controles, botones, etiquetas y navegación: `Inter` (`font-sans`).
* Cifras, porcentajes, fechas en ejes y tablas: `JetBrains Mono` (`font-mono tabular-nums`).

---

## 4. Protocolo de Trabajo y Validación

* Ejecutar `npx tsc --noEmit` (cero errores de TypeScript).
* Ejecutar `npm run lint` (cero errores).
* Ejecutar `npm run build` (build estático/SSG de Next.js en verde).
* Actualizar `STATUS.md` al completar cada hito.
