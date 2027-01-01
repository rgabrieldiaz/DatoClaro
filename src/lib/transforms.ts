import type {
  DeflatorPoint,
  DeflatorsFile,
  GovernmentPeriod,
  Observation,
  SeriesV1,
  SuperSwitchUnit,
} from "@/types/series";

export interface TransformResult {
  observations: Observation[];
  appliedUnit: string;
  unitLabel: string;
  converted: boolean;
  notice?: string;
}

export interface DayOnePoint {
  monthIndex: number;
  date: string;
  rawValue: number;
  indexedValue: number;
}

export interface GovernmentTrajectory {
  governmentId: string;
  label: string;
  baseDate: string;
  baseValue: number;
  points: DayOnePoint[];
}

const ROUND_DECIMALS = 2;

function roundValue(val: number, decimals = ROUND_DECIMALS): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

function toYearMonth(dateStr: string): string {
  return dateStr.slice(0, 7);
}

function buildLookup(points: DeflatorPoint[]): {
  byExactDate: Map<string, number>;
  byYearMonth: Map<string, number>;
} {
  const byExactDate = new Map<string, number>();
  const byYearMonth = new Map<string, number>();

  for (const p of points) {
    if (Number.isFinite(p.value) && p.value > 0) {
      byExactDate.set(p.date, p.value);
      byYearMonth.set(toYearMonth(p.date), p.value);
    }
  }

  return { byExactDate, byYearMonth };
}

function resolveDeflator(
  dateStr: string,
  lookup: ReturnType<typeof buildLookup>
): number | null {
  const exact = lookup.byExactDate.get(dateStr);
  if (exact !== undefined) return exact;

  const monthly = lookup.byYearMonth.get(toYearMonth(dateStr));
  return monthly ?? null;
}

function monthsBetween(startDate: string, targetDate: string): number {
  const [sy, sm] = startDate.split("-").map(Number);
  const [ty, tm] = targetDate.split("-").map(Number);
  return (ty - sy) * 12 + (tm - sm);
}

export function applySuperSwitch(
  series: SeriesV1,
  targetUnit: SuperSwitchUnit,
  deflators: DeflatorsFile,
  options?: { ipcBaseDate?: string }
): TransformResult {
  if (targetUnit === "nominal" || targetUnit === series.unit.base) {
    return {
      observations: series.observations,
      appliedUnit: series.unit.base,
      unitLabel: series.unit.label,
      converted: false,
    };
  }

  if (!series.unit.convertible_to.includes(targetUnit)) {
    return {
      observations: series.observations,
      appliedUnit: series.unit.base,
      unitLabel: series.unit.label,
      converted: false,
      notice:
        "Indicador porcentual o sin conversión monetaria habilitada (se mantiene unidad base).",
    };
  }

  if (targetUnit === "constant_ipc") {
    const ipcPoints = deflators.ipc_empalmado;
    if (ipcPoints.length === 0) {
      return {
        observations: series.observations,
        appliedUnit: series.unit.base,
        unitLabel: series.unit.label,
        converted: false,
        notice: "Deflactor IPC no disponible.",
      };
    }

    const lookup = buildLookup(ipcPoints);
    const basePoint = options?.ipcBaseDate
      ? ipcPoints.find(
          (p) => toYearMonth(p.date) === toYearMonth(options.ipcBaseDate!)
        ) ?? ipcPoints[ipcPoints.length - 1]
      : ipcPoints[ipcPoints.length - 1];

    const transformed: Observation[] = [];
    for (const obs of series.observations) {
      const ipcAtDate = resolveDeflator(obs.date, lookup);
      if (ipcAtDate === null || ipcAtDate <= 0) continue;

      transformed.push({
        ...obs,
        value: roundValue((obs.value * basePoint.value) / ipcAtDate),
      });
    }

    return {
      observations: transformed,
      appliedUnit: "constant_ipc",
      unitLabel: `ARS constantes (base ${toYearMonth(basePoint.date)})`,
      converted: true,
    };
  }

  if (targetUnit === "usd_ccl") {
    const lookup = buildLookup(deflators.usd_ccl);
    const transformed: Observation[] = [];

    for (const obs of series.observations) {
      const ccl = resolveDeflator(obs.date, lookup);
      if (ccl === null || ccl <= 0) continue;

      transformed.push({
        ...obs,
        value: roundValue(obs.value / ccl),
      });
    }

    return {
      observations: transformed,
      appliedUnit: "usd_ccl",
      unitLabel: "USD (CCL)",
      converted: true,
    };
  }

  if (targetUnit === "pct_gdp") {
    const lookup = buildLookup(deflators.pbi_nominal);
    const transformed: Observation[] = [];

    for (const obs of series.observations) {
      const gdp = resolveDeflator(obs.date, lookup);
      if (gdp === null || gdp <= 0) continue;

      transformed.push({
        ...obs,
        value: roundValue((obs.value / gdp) * 100),
      });
    }

    return {
      observations: transformed,
      appliedUnit: "pct_gdp",
      unitLabel: "% del PBI",
      converted: true,
    };
  }

  return {
    observations: series.observations,
    appliedUnit: series.unit.base,
    unitLabel: series.unit.label,
    converted: false,
  };
}

export function buildDayOneComparison(
  observations: Observation[],
  governments: GovernmentPeriod[],
  maxMonths = 48
): GovernmentTrajectory[] {
  const trajectories: GovernmentTrajectory[] = [];

  for (const gov of governments) {
    const inPeriod = observations.filter((obs) => {
      const afterStart = obs.date >= gov.start_date;
      const beforeEnd = gov.end_date ? obs.date <= gov.end_date : true;
      return afterStart && beforeEnd;
    });

    if (inPeriod.length === 0) continue;

    const baseObs = inPeriod.find((obs) => obs.value !== 0);
    if (!baseObs) continue;

    const points: DayOnePoint[] = [];
    for (const obs of inPeriod) {
      const monthIndex = monthsBetween(gov.start_date, obs.date);
      if (monthIndex < 0 || monthIndex > maxMonths) continue;

      points.push({
        monthIndex,
        date: obs.date,
        rawValue: obs.value,
        indexedValue: roundValue((obs.value / baseObs.value) * 100),
      });
    }

    if (points.length > 0) {
      trajectories.push({
        governmentId: gov.id,
        label: gov.label,
        baseDate: baseObs.date,
        baseValue: baseObs.value,
        points,
      });
    }
  }

  return trajectories;
}
