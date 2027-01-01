"use client";

import { useMemo, useState } from "react";
import type * as echarts from "echarts/core";
import {
  TimeSeriesChart,
  type HighlightWindow,
  type OverlaySeries,
} from "@/components/charts/TimeSeriesChart";
import type { EconomicPerspective } from "@/lib/data-loader";
import type { DetectorAnalysis, DetectorFlag } from "@/lib/detector-prompt";
import { applySuperSwitch } from "@/lib/transforms";
import type {
  DeflatorsFile,
  GovernmentPeriod,
  SeriesV1,
  SuperSwitchUnit,
} from "@/types/series";

const FLAG_META: Record<DetectorFlag, string> = {
  short_window: "RECORTE TEMPORAL (< 12 MESES)",
  nominal_data: "SIN AJUSTAR POR INFLACIÓN",
  unadjusted_seasonality: "SIN DESESTACIONALIZAR",
  missing_international_context: "SIN CONTEXTO REGIONAL",
  non_measurable_opinion: "FRASE SIN INDICADOR MEDIBLE",
  series_not_available: "SERIE AÚN NO INTEGRADA",
};

export interface RadiografiaCardProps {
  claim: string;
  analysis: DetectorAnalysis;
  series: SeriesV1;
  availableOverlays: SeriesV1[];
  perspectives?: EconomicPerspective[];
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
  perspectives = [],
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
  const [showPerspectives, setShowPerspectives] = useState(false);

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
    <section className="w-full border border-black bg-white">
      <div className="space-y-3 border-b border-black p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-widest">
          CONSULTA: «{claim}»
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <span className="border border-black bg-black px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-white">
            NIVEL {series.tier} · {series.source.institution}
          </span>

          {analysis.mode === "local_fallback" && (
            <span className="border border-black bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest">
              BÚSQUEDA LOCAL
            </span>
          )}

          {analysis.flags.map((flag) => (
            <span
              key={flag}
              className="border border-black bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest"
            >
              {FLAG_META[flag]}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
          <h3 className="text-2xl font-black uppercase tracking-tight">
            {series.title}
          </h3>
          {latestObs && (
            <p className="font-mono text-sm font-bold uppercase tabular-nums">
              ÚLTIMO:{" "}
              {new Intl.NumberFormat("es-AR", {
                maximumFractionDigits: 2,
              }).format(latestObs.value)}{" "}
              {transformed.unitLabel} ({latestObs.date})
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-stretch justify-between border-b border-black">
        <div className="flex items-stretch">
          {(["5Y", "10Y", "MAX"] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setRangePreset(preset)}
              className={`swiss-invert border-r border-black px-4 py-2.5 text-xs font-bold uppercase tracking-widest ${
                rangePreset === preset
                  ? "bg-black text-white"
                  : "bg-white text-black"
              }`}
            >
              {preset === "MAX" ? "MÁX" : preset.replace("Y", "A")}
            </button>
          ))}
        </div>

        <label className="flex cursor-pointer items-center gap-2 border-l border-black px-4 py-2.5 text-xs font-bold uppercase tracking-widest">
          <input
            type="checkbox"
            checked={showGovernments}
            onChange={(e) => setShowGovernments(e.target.checked)}
            className="h-3.5 w-3.5 accent-black"
          />
          BANDAS PRESIDENCIALES
        </label>
      </div>

      <div className="p-4 sm:p-5">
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
        <div className="flex flex-wrap items-center gap-2 border-t border-black px-5 py-4">
          <span className="text-[11px] font-bold uppercase tracking-widest">
            SUMAR CONTEXTO:
          </span>
          {availableOverlays.map((ov) => {
            const active = enabledOverlayIds.includes(ov.id);
            return (
              <button
                key={ov.id}
                type="button"
                onClick={() => toggleOverlay(ov.id)}
                className={`swiss-invert border border-black px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                  active ? "bg-black text-white" : "bg-white text-black"
                }`}
              >
                {active ? "− " : "+ "}
                {ov.short_title}
              </button>
            );
          })}
        </div>
      )}

      {perspectives.length > 0 && (
        <div className="border-t border-black">
          <button
            type="button"
            onClick={() => setShowPerspectives((prev) => !prev)}
            aria-expanded={showPerspectives}
            className="swiss-invert flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-bold uppercase tracking-widest"
          >
            <span>
              ¿QUÉ FALTA EN LA FOTO? / ENFOQUES ECONÓMICOS ATRIBUIDOS (
              {perspectives.length})
            </span>
            <span>{showPerspectives ? "−" : "+"}</span>
          </button>

          {showPerspectives && (
            <div className="grid grid-cols-1 border-t border-black md:grid-cols-2">
              {perspectives.map((p, idx) => (
                <article
                  key={p.id}
                  className={`flex flex-col justify-between gap-3 p-5 ${
                    idx % 2 === 0
                      ? "border-b border-black md:border-b-0 md:border-r"
                      : ""
                  }`}
                >
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-bold uppercase tracking-widest">
                      {p.school}
                    </h4>
                    <p className="text-xs leading-relaxed">{p.summary}</p>
                  </div>
                  <a
                    href={p.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[11px] font-bold uppercase tracking-wider underline"
                  >
                    {p.source_name} ↗
                  </a>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 border-t border-black sm:grid-cols-2">
        <button
          type="button"
          onClick={onOpenMethodology}
          className="swiss-invert border-b border-black px-5 py-4 text-left text-xs font-bold uppercase tracking-widest sm:border-b-0 sm:border-r"
        >
          VER FUENTE Y METODOLOGÍA ↗
        </button>
        <button
          type="button"
          onClick={onOpenExport}
          className="swiss-invert bg-black px-5 py-4 text-left text-xs font-bold uppercase tracking-widest text-white"
        >
          DESCARGAR TARJETA VERIFICABLE ↓
        </button>
      </div>
    </section>
  );
}
