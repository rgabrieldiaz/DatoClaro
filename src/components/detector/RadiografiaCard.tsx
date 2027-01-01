"use client";

import { useMemo, useState } from "react";
import type * as echarts from "echarts/core";
import {
  TimeSeriesChart,
  type HighlightWindow,
  type OverlaySeries,
} from "@/components/charts/TimeSeriesChart";
import type { DetectorAnalysis, DetectorFlag } from "@/lib/detector-prompt";
import { applySuperSwitch } from "@/lib/transforms";
import type {
  DeflatorsFile,
  GovernmentPeriod,
  SeriesV1,
  SuperSwitchUnit,
} from "@/types/series";

const FLAG_META: Record<
  DetectorFlag,
  { label: string; tone: "amber" | "neutral" }
> = {
  short_window: { label: "Recorte temporal (< 12 meses)", tone: "amber" },
  nominal_data: { label: "Sin ajustar por inflación", tone: "amber" },
  unadjusted_seasonality: { label: "Sin desestacionalizar", tone: "amber" },
  missing_international_context: {
    label: "Sin contexto regional",
    tone: "neutral",
  },
  non_measurable_opinion: {
    label: "Frase sin indicador medible",
    tone: "neutral",
  },
  series_not_available: {
    label: "Serie aún no integrada",
    tone: "neutral",
  },
};

export interface RadiografiaCardProps {
  claim: string;
  analysis: DetectorAnalysis;
  series: SeriesV1;
  availableOverlays: SeriesV1[];
  deflators: DeflatorsFile;
  governments: GovernmentPeriod[];
  activeUnit: SuperSwitchUnit;
  onOpenMethodology: () => void;
  onOpenExport: () => void;
  onChartReady: (instance: echarts.ECharts) => void;
}

export function RadiografiaCard({
  claim,
  analysis,
  series,
  availableOverlays,
  deflators,
  governments,
  activeUnit,
  onOpenMethodology,
  onOpenExport,
  onChartReady,
}: RadiografiaCardProps) {
  const [showGovernments, setShowGovernments] = useState(true);
  const [rangePreset, setRangePreset] = useState<"5Y" | "10Y" | "MAX">("10Y");
  const [enabledOverlayIds, setEnabledOverlayIds] = useState<string[]>([]);

  const transformed = useMemo(
    () => applySuperSwitch(series, activeUnit, deflators),
    [series, activeUnit, deflators]
  );

  const visibleObservations = useMemo(() => {
    if (rangePreset === "MAX" || transformed.observations.length === 0) {
      return transformed.observations;
    }
    const years = rangePreset === "5Y" ? 5 : 10;
    const lastDate =
      transformed.observations[transformed.observations.length - 1].date;
    const cutoffYear = Number(lastDate.slice(0, 4)) - years;
    const cutoffDate = `${cutoffYear}${lastDate.slice(4)}`;
    return transformed.observations.filter((o) => o.date >= cutoffDate);
  }, [transformed.observations, rangePreset]);

  const highlightWindow = useMemo<HighlightWindow | null>(() => {
    if (!analysis.cited_start_date || !analysis.cited_end_date) return null;
    return {
      startDate: analysis.cited_start_date,
      endDate: analysis.cited_end_date,
      label: "Ventana citada",
    };
  }, [analysis.cited_start_date, analysis.cited_end_date]);

  const overlays = useMemo<OverlaySeries[]>(() => {
    return availableOverlays
      .filter((s) => enabledOverlayIds.includes(s.id))
      .map((s) => ({
        id: s.id,
        label: s.short_title,
        observations: applySuperSwitch(s, activeUnit, deflators).observations,
      }));
  }, [availableOverlays, enabledOverlayIds, activeUnit, deflators]);

  const toggleOverlay = (id: string) => {
    setEnabledOverlayIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const latestObs = visibleObservations[visibleObservations.length - 1];

  return (
    <section className="w-full space-y-5 rounded-lg border border-[#E5E7EB] bg-white p-5 sm:p-6">
      <div className="space-y-3 border-b border-[#E5E7EB] pb-4">
        <p className="text-xs text-[#4B5563]">
          Consulta: <span className="italic text-[#111827]">«{claim}»</span>
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded border border-[#0F766E]/25 bg-[#0F766E]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#0F766E]">
            Nivel {series.tier} · {series.source.institution}
          </span>

          {analysis.mode === "local_fallback" && (
            <span className="rounded border border-[#E5E7EB] bg-[#F9F9F7] px-2.5 py-0.5 font-mono text-[11px] text-[#4B5563]">
              Búsqueda local por palabras clave
            </span>
          )}

          {analysis.flags.map((flag) => {
            const meta = FLAG_META[flag];
            return (
              <span
                key={flag}
                className={`rounded border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                  meta.tone === "amber"
                    ? "border-[#C2410C]/25 bg-[#C2410C]/10 text-[#C2410C]"
                    : "border-[#E5E7EB] bg-[#F9F9F7] text-[#4B5563]"
                }`}
              >
                {meta.label}
              </span>
            );
          })}
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl font-semibold text-[#111827]">
            {series.title}
          </h2>
          {latestObs && (
            <p className="font-mono text-sm text-[#4B5563] tabular-nums">
              Último dato:{" "}
              <strong className="text-[#111827]">
                {new Intl.NumberFormat("es-AR", {
                  maximumFractionDigits: 2,
                }).format(latestObs.value)}{" "}
                {transformed.unitLabel}
              </strong>{" "}
              ({latestObs.date})
            </p>
          )}
        </div>

        {transformed.notice && (
          <p className="font-mono text-[11px] text-[#4B5563]">
            {transformed.notice}
          </p>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-md border border-[#E5E7EB] bg-[#F9F9F7] p-0.5">
            {(["5Y", "10Y", "MAX"] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRangePreset(preset)}
                className={`rounded px-2.5 py-1 font-mono text-[11px] font-medium transition ${
                  rangePreset === preset
                    ? "bg-white text-[#111827]"
                    : "text-[#4B5563] hover:text-[#111827]"
                }`}
              >
                {preset === "MAX" ? "Máx" : preset.replace("Y", "A")}
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-[11px] text-[#4B5563]">
            <input
              type="checkbox"
              checked={showGovernments}
              onChange={(e) => setShowGovernments(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[#E5E7EB] accent-[#0F766E]"
            />
            Bandas presidenciales
          </label>
        </div>

        <TimeSeriesChart
          title={series.short_title}
          unitLabel={transformed.unitLabel}
          observations={visibleObservations}
          overlays={overlays}
          governments={governments}
          showGovernments={showGovernments}
          structuralBreaks={series.structural_breaks}
          highlightWindow={highlightWindow}
          height={420}
          onChartReady={onChartReady}
        />
      </div>

      {availableOverlays.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-[#E5E7EB] pt-4">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
            Sumar contexto:
          </span>
          {availableOverlays.map((ov) => {
            const active = enabledOverlayIds.includes(ov.id);
            return (
              <button
                key={ov.id}
                type="button"
                onClick={() => toggleOverlay(ov.id)}
                className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E]"
                    : "border-[#E5E7EB] bg-[#F9F9F7] text-[#4B5563] hover:text-[#111827]"
                }`}
              >
                {active ? "− " : "+ "}
                {ov.short_title}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
        <button
          type="button"
          onClick={onOpenMethodology}
          className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-[#111827] transition hover:bg-[#F9F9F7]"
        >
          Ver fuente y metodología
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="rounded-md bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0d645d]"
        >
          Descargar Tarjeta Verificable
        </button>
      </div>
    </section>
  );
}
