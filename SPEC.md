---
title: "Dato Claro — Especificación Técnica y Funcional (MVP v1)"
version: "1.0.0"
status: "ready-for-dev"
last_updated: "2026-12-31"
stack: "Next.js (App Router), TypeScript, Tailwind CSS, Apache ECharts, Python ETL, GitHub Actions, Vercel"
---

# SPEC.md — Dato Claro (Plataforma Abierta de Contexto Económico)

## 1. Visión y Principio de Producto

**Dato Claro** (*"Dato sobre relato"*) es una plataforma web *open source* diseñada para poner indicadores económicos y sociales de Argentina en su contexto histórico, metodológico e internacional completo.

* **Principio rector:** Separación estricta entre **dato crudo verificable** e **interpretación económica**. La plataforma no emite veredictos partidarios ("Verdadero / Falso"); provee herramientas visuales y auditables para exponer recortes temporales (*cherry-picking*), datos sin ajustar por inflación y comparaciones fuera de escala.
* **Presupuesto objetivo:** **\$0/mes** en infraestructura, garantizado mediante arquitectura *Git-as-a-Database* (datos estáticos servidos por CDN de Vercel) y uso acotado de capas gratuitas para IA y caché.

---

## 2. Stack Tecnológico

* **Frontend:** Next.js 15+ (App Router), React 19, TypeScript estricto, Tailwind CSS.
* **Visualización de datos:** Apache ECharts (`echarts/core` modular) por soporte nativo de zoom fluido, doble eje Y, bandas verticales (`markArea`), líneas de ruptura (`markLine`) y exportación directa a PNG/SVG.
* **Ingesta y Validación (ETL):** Python 3.12+ (`requests`, `pydantic`, `pyyaml`) ejecutado vía GitHub Actions (cron diario).
* **IA (Detector de Recortes):** Gemini API (tier gratuito con `gemini-2.5-flash` o equivalente vigente) operando exclusivamente en modo **Text-to-Query** con salida JSON estructurada.
* **Protección y Caché (opcional en MVP, obligatorio en producción):** Caché de consultas del Detector + rate limit por IP (Upstash Redis free tier o similar).
* **Deploy:** Vercel (Hobby / Free Tier) conectado al repositorio público de GitHub.

---

## 3. Arquitectura de Datos (Git-as-a-Database)

El 100% de las series históricas reside en `/data` como archivos JSON normalizados. El frontend **nunca** consulta APIs estatales en tiempo real ni consume lecturas de base de datos por cada gráfico renderizado.

### 3.1. Archivos globales
* `data/catalog.json`: Metadatos livianos de todas las series (`id`, `board`, `title`, `tier`, `tags`, `date_range`). Única entrada que lee el módulo de IA.
* `data/deflators.json`: Series maestras mensuales/diarias de `ipc_empalmado`, `usd_a3500`, `usd_ccl` y `pbi_nominal` para ejecutar el **Super-Switch** en el cliente.
* `data/governments.json`: Lista de gestiones presidenciales (`id`, `label`, `start_date`, `end_date`).
* `data/events.json`: Hitos exógenos y regulatorios verificados (`date`, `title`, `category`, `source_url`).

### 3.2. Contrato de serie (`data/series/{id}.json`)
Todo archivo de serie debe validar contra `etl/schema.py`:
* Campos obligatorios: `schema_version`, `id`, `board`, `title`, `short_title`, `tier` (`A` | `B` | `C`), `frequency`, `unit`, `source`, `methodology` (`measures`, `blind_spots`, `last_formula_change`, `has_backtesting`), `structural_breaks`, `tags`, `related_series`, `observations`.
* **Regla de resiliencia del ETL:** Si una API externa falla o devuelve error HTTP, `run_etl.py` conserva el JSON previo sin sobrescribirlo y emite una advertencia en el log de GitHub Actions.

---

## 4. Alcance Funcional del MVP

### 4.1. Los 4 Tableros Base
1. **Inflación y Moneda (`inflacion-moneda`):** IPC Nacional (general/núcleo), Base Monetaria, M2 Privado, Reservas Brutas, Dólar A3500 y CCL/MEP, Brecha Cambiaria, REM/UTDT, Espejo Regional (Inflación LATAM - Banco Mundial).
2. **Actividad y Empleo (`actividad-empleo`):** EMAE (desestacionalizado), PBI constante y per cápita, UCII, Desocupación/Empleo (EPH), Empleo Registrado (SIPA), Espejo Regional (Crecimiento PBI LATAM).
3. **Cuentas Públicas (`cuentas-publicas`):** Resultado Primario y Financiero (SPN), Ingresos vs. Gasto Primario, Recaudación Tributaria, Deuda Pública Bruta, Riesgo País (EMBI+).
4. **Pobreza e Ingresos (`pobreza-ingresos`):** Pobreza e Indigencia (INDEC), CBT/CBA, Índice de Salarios, RIPTE, Coeficiente de Gini, Paralelo Metodológico (UTDT / ODSA-UCA).

### 4.2. Modelo UX de 3 Capas + Super-Switch
* **Super-Switch Global (Navbar):** Transforma en tiempo real toda serie monetaria compatible entre:
  * `Nominal (ARS)` | `Constante (IPC)` | `USD (CCL)` | `% del PBI`
* **Capa 1 (El Vistazo):** 3–4 KPIs principales + gráfico principal limpio con botón **Zoom Out** (1A, 5A, 10A, Máx).
* **Capa 2 (El Comparador):** Panel lateral para activar/desactivar series relacionadas, bandas de gestiones presidenciales, Espejo Regional LATAM y modo **Día 1 a Día N** (Base 100 desde el mes 0 de cada gobierno).
* **Capa 3 (El Laboratorio):** Descarga en CSV/JSON, ficha de metodología (`MethodologyDrawer` con *Qué mide*, *Punto ciego*, *Empalmes*) y enlace permanente con el estado exacto de filtros en la URL.

### 4.3. Detector de Recortes (IA Text-to-Query)
* **Flujo:**
  1. Usuario pega una frase o titular (o elige uno de 3 chips de ejemplo).
  2. El endpoint `/api/detector` envía la frase + `data/catalog.json` a Gemini Flash.
  3. **Restricción crítica:** La IA devuelve exclusivamente un JSON estructurado (`measurable`, `series_id`, `cited_start_date`, `cited_end_date`, `recommended_unit`, `flags`, `suggested_overlays`).
  4. El backend/frontend lee los números reales directamente desde `data/series/{series_id}.json`. **La IA nunca redacta ni calcula cifras económicas.**
* **Degradación elegante:** Si la cuota de IA se agota o falla, el input funciona automáticamente como buscador instantáneo por palabras clave sobre `data/catalog.json`.

### 4.4. Tarjetas Verificables (Exportador PNG)
* Generación en cliente (Canvas HTML5 + ECharts + QR) sin costo de servidor.
* Formatos soportados: **16:9 (`1200×675`)** para X/LinkedIn/web y **1:1 (`1080×1080`)** para Instagram/WhatsApp.
* Elementos obligatorios en toda tarjeta: Título, píldora de unidad activa, Nivel de Rigor (`Nivel A/B/C`), fuente primaria + fecha de corte y código QR con enlace exacto al estado del gráfico.

---

## 5. Sistema de Diseño (Editorial + Laboratorio)

* **Colores (neutralidad política estricta):**
  * Fondo papel: `#F9F9F7` | Superficie tarjetas: `#FFFFFF` | Bordes: `#E5E7EB`
  * Tinta principal: `#111827` | Tinta secundaria: `#4B5563`
  * Dato primario: `#0F766E` (Azul petróleo / Teal profundo)
  * Alerta / Recorte: `#C2410C` (Ámbar quemado)
  * Serie secundaria / Espejo LATAM: `#64748B` (Gris azulado, línea punteada)
  * Bandas presidenciales: Grises neutros alternados al 3%–6.5% de opacidad.
* **Tipografía:**
  * Títulos: `Newsreader` (serif editorial)
  * UI y controles: `Inter`
  * Cifras, ejes y tablas: `JetBrains Mono` con `font-variant-numeric: tabular-nums`.
