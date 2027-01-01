export type ApiProvider =
  | "datos_gob_ar"
  | "bcra"
  | "world_bank"
  | "argentina_datos"
  | "curated";

export type BoardId =
  | "inflacion-moneda"
  | "actividad-empleo"
  | "cuentas-publicas"
  | "pobreza-ingresos"
  | "sector-externo"
  | "energia"
  | "educacion"
  | "seguridad"
  | "demografia";

export type RigorTier = "A" | "B" | "C";

export type SeriesFrequency =
  | "daily"
  | "monthly"
  | "quarterly"
  | "semiannual"
  | "annual";

export type StructuralBreakType =
  | "intervention"
  | "base_year_change"
  | "methodology_change";

export type SuperSwitchUnit =
  | "nominal"
  | "constant_ipc"
  | "usd_ccl"
  | "pct_gdp";

export interface UnitSpec {
  base: string;
  label: string;
  convertible_to: string[];
}

export interface SourceSpec {
  institution: string;
  api_provider: ApiProvider;
  external_id: string;
  url: string;
  last_updated: string; // ISO 8601
}

export interface FormulaChange {
  date: string; // YYYY-MM-DD
  description: string;
  doc_url: string;
}

export interface MethodologySpec {
  measures: string;
  blind_spots: string;
  last_formula_change: FormulaChange;
  has_backtesting: boolean;
}

export interface StructuralBreak {
  date: string; // YYYY-MM-DD
  end_date?: string | null;
  type: StructuralBreakType;
  label: string;
  splice_available: boolean;
  splice_source?: string | null;
}

export interface Observation {
  date: string; // YYYY-MM-DD
  value: number;
  is_preliminary: boolean;
}

export interface SeriesV1 {
  schema_version: "1.0.0";
  id: string;
  board: BoardId;
  title: string;
  short_title: string;
  tier: RigorTier;
  frequency: SeriesFrequency;
  unit: UnitSpec;
  source: SourceSpec;
  methodology: MethodologySpec;
  structural_breaks: StructuralBreak[];
  tags: string[];
  related_series: string[];
  observations: Observation[];
}

export interface CatalogEntry {
  id: string;
  board: BoardId;
  title: string;
  short_title: string;
  tier: RigorTier;
  frequency: SeriesFrequency;
  unit_label: string;
  tags: string[];
  start_date: string;
  end_date: string;
  last_updated: string;
}

export interface CatalogFile {
  generated_at: string;
  total_series: number;
  series: CatalogEntry[];
}

export interface DeflatorPoint {
  date: string; // YYYY-MM-DD
  value: number;
}

export interface DeflatorsFile {
  last_updated: string;
  ipc_empalmado: DeflatorPoint[];
  usd_a3500: DeflatorPoint[];
  usd_ccl: DeflatorPoint[];
  pbi_nominal: DeflatorPoint[];
}

export interface GovernmentPeriod {
  id: string;
  label: string;
  start_date: string; // YYYY-MM-DD
  end_date: string | null;
}
