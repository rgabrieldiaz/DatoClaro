# Dato Claro® — *Dato sobre relato*

Plataforma abierta y auditable para poner los indicadores económicos y sociales de Argentina en su serie histórica completa, sin recortes temporales ni veredictos partidarios.

**Demo en vivo:** https://datoclaro.vercel.app  
**Arquitectura:** Git-as-a-Database (`$0/mes`) · Next.js 15.5 (App Router) · Apache ECharts · Python ETL (Pydantic v2) · GitHub Actions

---

## Características principales

* **9 Tableros SSG con UX de 3 capas (31 series reales):**
  * `01 / Inflación y Moneda` (9): IPC INDEC, Base Monetaria BCRA, Reservas Brutas, Brecha Cambiaria CCL vs. A3500, Espejo LATAM AR/BR/CL/UY/PE.
  * `02 / Actividad y Empleo` (4): EMAE desestacionalizado, Crecimiento PBI, PBI per cápita, Desocupación.
  * `03 / Cuentas Públicas` (3): Resultado Fiscal global, Recaudación Tributaria ARCA/ex-AFIP, Riesgo País EMBI+.
  * `04 / Pobreza e Ingresos` (4): RIPTE, Índice de Salarios INDEC, Línea de Pobreza CBT, Línea de Indigencia CBA.
  * `05 / Sector Externo` (3): Exportaciones % PBI, Importaciones % PBI, Saldo de Cuenta Corriente % PBI.
  * `06 / Energía` (2): Consumo eléctrico (kWh/hab.), Energías renovables (% consumo final).
  * `07 / Educación` (2): Gasto público en educación (% PBI), Matrícula bruta en educación superior (%).
  * `08 / Seguridad` (1): Tasa de homicidios intencionales (cada 100.000 hab., UNODC).
  * `09 / Demografía` (3): Población total, Esperanza de vida al nacer, Tasa global de fecundidad.
* **Super-Switch global en URL:** Conversión en tiempo real en el cliente entre `NOMINAL`, `IPC` (pesos constantes), `USD` (CCL) y `% PBI`, usando `data/deflators.json`.
* **Detector de Recortes (`POST /api/detector`):** Traducción *Text-to-Query* estricta con Gemini Flash (con caché y rate-limit distribuido opcional vía Upstash Redis REST) y degradación automática a búsqueda local si no hay API key. Incluye acordeón de enfoques económicos atribuidos (`data/perspectives.json`).
* **Transparencia metodológica:** Bandas presidenciales (`governments.json`), hitos históricos verificados (`events.json`), rupturas estructurales (`structural_breaks`), `MethodologyDrawer` (*Qué mide*, *Punto ciego*, *Último cambio de fórmula*, descarga CSV).
* **Tarjetas Verificables y Embeds:** Exportación PNG `16:9` y `1:1` con código QR en cliente, y rutas embebibles SSG `/embed/[seriesId]` (`<iframe>`).
* **Diseño:** Swiss International Typographic Style (`#FFFFFF` / `#000000`, grilla de 12 columnas con bordes `1px`, `0px` radius, `Inter` + `JetBrains Mono tabular-nums`).

---

## Estructura del repositorio

```text
├── .github/workflows/
│   ├── etl-daily.yml         # Cron diario (06:00 ART): ETL -> Pydantic -> commit data/
│   └── validate-pr.yml       # CI: pytest + npm test + Pydantic + tsc + lint + build
├── data/                     # Git-as-a-Database (31 series + catálogos y deflactores)
│   ├── catalog.json
│   ├── deflators.json        # ipc_empalmado, usd_a3500, usd_ccl, pbi_nominal
│   ├── governments.json
│   ├── events.json
│   ├── perspectives.json
│   └── series/*.json
├── docs/
│   ├── METODOLOGIA.md        # Criterios DQAF/FAIR, Tiers A/B/C y gobernanza
│   └── ARCHITECTURE.md       # Diagrama Mermaid y capas del sistema
├── etl/                      # Pipeline Python (datos.gob.ar, BCRA v4.0, World Bank, ArgentinaDatos)
├── src/                      # Next.js App Router + ECharts + Super-Switch + Detector
├── tests/                    # Tests unitarios TypeScript (node --test)
├── AGENTS.md
├── DESIGN.md
├── SPEC.md
└── STATUS.md
```

---

## Variables de entorno (opcionales en producción)

Ver [`.env.example`](.env.example):

* `GEMINI_API_KEY`: activa Gemini Flash en `/api/detector` (sin la clave funciona en modo búsqueda local).
* `GEMINI_MODEL`: opcional (default `gemini-2.5-flash`).
* `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`: activan caché y rate-limit distribuido en `/api/detector` (sin estas variables usa memoria).

---

## Comandos

```bash
# Frontend
npm install
npm run dev
npm test
npx tsc --noEmit && npm run lint && npm run build

# ETL Python y validación
python3 -m venv .venv && source .venv/bin/activate
pip install -r etl/requirements.txt
python etl/run_etl.py
pytest etl/tests
```

---

## Documentación

* [Metodología y Gobernanza](docs/METODOLOGIA.md)
* [Arquitectura Técnica](docs/ARCHITECTURE.md)
* [Especificación (SPEC)](SPEC.md)
* [Estado del Proyecto](STATUS.md)

Licencia: **CC-BY-4.0** (datos y documentación).
