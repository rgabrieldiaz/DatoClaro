import type { CatalogEntry, SuperSwitchUnit } from "@/types/series";
import { BRAND_CONFIG } from "@/config/brand";

export type DetectorFlag =
  | "short_window"
  | "nominal_data"
  | "unadjusted_seasonality"
  | "missing_international_context"
  | "non_measurable_opinion"
  | "series_not_available";

export interface DetectorAnalysis {
  measurable: boolean;
  series_id: string | null;
  cited_start_date: string | null;
  cited_end_date: string | null;
  recommended_unit: SuperSwitchUnit;
  flags: DetectorFlag[];
  suggested_overlays: string[];
  mode: "ai" | "local_fallback";
}

export const DETECTOR_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    measurable: { type: "BOOLEAN" },
    series_id: { type: "STRING", nullable: true },
    cited_start_date: { type: "STRING", nullable: true },
    cited_end_date: { type: "STRING", nullable: true },
    recommended_unit: {
      type: "STRING",
      enum: ["nominal", "constant_ipc", "usd_ccl", "pct_gdp"],
    },
    flags: {
      type: "ARRAY",
      items: {
        type: "STRING",
        enum: [
          "short_window",
          "nominal_data",
          "unadjusted_seasonality",
          "missing_international_context",
          "non_measurable_opinion",
          "series_not_available",
        ],
      },
    },
    suggested_overlays: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
  },
  required: [
    "measurable",
    "series_id",
    "cited_start_date",
    "cited_end_date",
    "recommended_unit",
    "flags",
    "suggested_overlays",
  ],
} as const;

export function buildDetectorPrompt(
  claim: string,
  catalog: CatalogEntry[],
  todayIso: string
): string {
  const compactCatalog = catalog.map((s) => ({
    id: s.id,
    board: s.board,
    title: s.title,
    tags: s.tags,
    unit: s.unit_label,
    range: `${s.start_date} a ${s.end_date}`,
  }));

  return `Sos un traductor estrictamente técnico (Text-to-Query) para la plataforma abierta de datos económicos ${BRAND_CONFIG.name}.
Fecha actual de referencia: ${todayIso}.

REGLAS INQUEBRANTABLES:
1. PROHIBIDO inventar cifras, porcentajes o emitir juicios políticos/editoriales.
2. Solo podés elegir "series_id" y "suggested_overlays" que existan EXACTAMENTE en el catálogo provisto abajo.
3. Si la frase es una opinión pura sin indicador económico medible, devolvé measurable: false, series_id: null y flags: ["non_measurable_opinion"].
4. Si la frase menciona un indicador económico medible pero NO existe en el catálogo, devolvé measurable: true, series_id: null y flags: ["series_not_available"].
5. Si la frase cita un recorte temporal (ej. "último trimestre", "los últimos 3 meses", "en 2024"), calculá "cited_start_date" y "cited_end_date" en formato YYYY-MM-DD usando la fecha actual. Si la ventana es menor a 12 meses, agregá "short_window" en flags.
6. Si la frase cita montos en pesos sin aclarar ajuste por inflación, recomendá "constant_ipc" y agregá "nominal_data" en flags.
7. Elegí hasta 2 "suggested_overlays" relevantes del catálogo (ej. un espejo regional LATAM o una variable complementaria).

CATÁLOGO DISPONIBLE:
${JSON.stringify(compactCatalog)}

FRASE A ANALIZAR:
"""${claim}"""`;
}

export function runLocalFallbackSearch(
  claim: string,
  catalog: CatalogEntry[]
): DetectorAnalysis {
  const normalized = claim
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const tokens = normalized.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);

  let bestMatch: CatalogEntry | null = null;
  let bestScore = 0;

  for (const entry of catalog) {
    const haystack = `${entry.title} ${entry.short_title} ${entry.tags.join(" ")}`
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    let score = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) score += 1;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = entry;
    }
  }

  if (!bestMatch || bestScore === 0) {
    return {
      measurable: false,
      series_id: null,
      cited_start_date: null,
      cited_end_date: null,
      recommended_unit: "nominal",
      flags: ["non_measurable_opinion"],
      suggested_overlays: [],
      mode: "local_fallback",
    };
  }

  const overlays = catalog
    .filter((s) => s.board === bestMatch.board && s.id !== bestMatch.id)
    .slice(0, 2)
    .map((s) => s.id);

  return {
    measurable: true,
    series_id: bestMatch.id,
    cited_start_date: null,
    cited_end_date: null,
    recommended_unit: "nominal",
    flags: [],
    suggested_overlays: overlays,
    mode: "local_fallback",
  };
}
