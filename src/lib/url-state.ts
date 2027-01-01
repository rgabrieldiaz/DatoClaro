import type { SuperSwitchUnit } from "@/types/series";
import { BRAND_CONFIG } from "@/config/brand";

export type DateRangePreset = "1Y" | "5Y" | "10Y" | "MAX" | "CUSTOM";

export interface ChartViewState {
  unit: SuperSwitchUnit;
  range: DateRangePreset;
  from: string | null;
  to: string | null;
  showGovernments: boolean;
  dayOneMode: boolean;
  overlays: string[];
}

export const DEFAULT_CHART_STATE: ChartViewState = {
  unit: "nominal",
  range: "10Y",
  from: null,
  to: null,
  showGovernments: true,
  dayOneMode: false,
  overlays: [],
};

const VALID_UNITS = new Set<SuperSwitchUnit>([
  "nominal",
  "constant_ipc",
  "usd_ccl",
  "pct_gdp",
]);

const VALID_RANGES = new Set<DateRangePreset>(["1Y", "5Y", "10Y", "MAX", "CUSTOM"]);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_SERIES_ID_RE = /^[a-z0-9_]+$/;

function sanitizeDate(raw: string | null): string | null {
  if (!raw || !ISO_DATE_RE.test(raw)) return null;
  return raw;
}

export function parseChartState(
  params: URLSearchParams | Record<string, string | string[] | undefined>
): ChartViewState {
  const get = (key: string): string | null => {
    if (params instanceof URLSearchParams) return params.get(key);
    const val = params[key];
    return typeof val === "string" ? val : Array.isArray(val) ? val[0] ?? null : null;
  };

  const rawUnit = get("unit") as SuperSwitchUnit | null;
  const unit = rawUnit && VALID_UNITS.has(rawUnit) ? rawUnit : DEFAULT_CHART_STATE.unit;

  const rawRange = get("range")?.toUpperCase() as DateRangePreset | undefined;
  const range =
    rawRange && VALID_RANGES.has(rawRange) ? rawRange : DEFAULT_CHART_STATE.range;

  const from = sanitizeDate(get("from"));
  const to = sanitizeDate(get("to"));

  const govsParam = get("govs");
  const showGovernments =
    govsParam === null ? DEFAULT_CHART_STATE.showGovernments : govsParam === "1";

  const dayOneMode = get("day1") === "1";

  const overlaysRaw = get("overlays");
  const overlays = overlaysRaw
    ? Array.from(
        new Set(
          overlaysRaw
            .split(",")
            .map((id) => id.trim())
            .filter((id) => SAFE_SERIES_ID_RE.test(id))
        )
      )
    : [];

  return {
    unit,
    range: from && to ? "CUSTOM" : range,
    from,
    to,
    showGovernments,
    dayOneMode,
    overlays,
  };
}

export function serializeChartState(state: Partial<ChartViewState>): string {
  const merged: ChartViewState = { ...DEFAULT_CHART_STATE, ...state };
  const qs = new URLSearchParams();

  if (merged.unit !== DEFAULT_CHART_STATE.unit) {
    qs.set("unit", merged.unit);
  }
  if (merged.range !== DEFAULT_CHART_STATE.range) {
    qs.set("range", merged.range);
  }
  if (merged.range === "CUSTOM") {
    if (merged.from && ISO_DATE_RE.test(merged.from)) qs.set("from", merged.from);
    if (merged.to && ISO_DATE_RE.test(merged.to)) qs.set("to", merged.to);
  }
  if (merged.showGovernments !== DEFAULT_CHART_STATE.showGovernments) {
    qs.set("govs", merged.showGovernments ? "1" : "0");
  }
  if (merged.dayOneMode) {
    qs.set("day1", "1");
  }
  if (merged.overlays.length > 0) {
    qs.set("overlays", merged.overlays.join(","));
  }

  return qs.toString();
}

export function buildShareUrl(
  pathname: string,
  state: Partial<ChartViewState>
): string {
  const base =
    typeof window !== "undefined"
      ? window.location.origin
      : BRAND_CONFIG.defaultShareBaseUrl;
  const query = serializeChartState(state);
  return query ? `${base}${pathname}?${query}` : `${base}${pathname}`;
}
