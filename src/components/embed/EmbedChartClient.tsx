"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { TimeSeriesChart } from "@/components/charts/TimeSeriesChart";
import { BRAND_CONFIG } from "@/config/brand";
import { applySuperSwitch } from "@/lib/transforms";
import { parseChartState } from "@/lib/url-state";
import type {
  DeflatorsFile,
  GovernmentPeriod,
  SeriesV1,
} from "@/types/series";

export interface EmbedChartClientProps {
  series: SeriesV1;
  deflators: DeflatorsFile;
  governments: GovernmentPeriod[];
}

export function EmbedChartClient({
  series,
  deflators,
  governments,
}: EmbedChartClientProps) {
  const searchParams = useSearchParams();
  const state = parseChartState(searchParams);

  const transformed = useMemo(
    () => applySuperSwitch(series, state.unit, deflators),
    [series, state.unit, deflators]
  );

  const visibleObservations = useMemo(() => {
    const obs = transformed.observations;
    if (state.range === "MAX" || obs.length === 0) return obs;
    const years = state.range === "1Y" ? 1 : state.range === "5Y" ? 5 : 10;
    const lastDate = obs[obs.length - 1].date;
    const cutoffYear = Number(lastDate.slice(0, 4)) - years;
    const cutoffDate = `${cutoffYear}${lastDate.slice(4)}`;
    const filtered = obs.filter((o) => o.date >= cutoffDate);
    return filtered.length > 0 ? filtered : obs;
  }, [transformed.observations, state.range]);

  const latestObs = visibleObservations[visibleObservations.length - 1];

  return (
    <div className="flex min-h-[440px] flex-col border border-black bg-white text-black">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-black px-4 py-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="border border-black bg-black px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
              NIVEL {series.tier}
            </span>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest">
              {series.source.institution}
            </span>
          </div>
          <h1 className="text-base font-black uppercase leading-tight tracking-tight sm:text-lg">
            {series.title}
          </h1>
        </div>
        {latestObs && (
          <div className="text-right font-mono tabular-nums">
            <div className="text-lg font-black leading-none">
              {new Intl.NumberFormat("es-AR", {
                maximumFractionDigits: 2,
              }).format(latestObs.value)}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider">
              {transformed.unitLabel} · {latestObs.date}
            </div>
          </div>
        )}
      </header>

      <div className="flex-1 p-3">
        <TimeSeriesChart
          title={series.short_title}
          unitLabel={transformed.unitLabel}
          observations={visibleObservations}
          governments={governments}
          showGovernments={state.showGovernments}
          structuralBreaks={series.structural_breaks}
          height={340}
        />
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-black px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-widest">
        <a
          href={series.source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          FUENTE: {series.source.institution} ↗
        </a>
        <a
          href={`${BRAND_CONFIG.defaultShareBaseUrl}/tableros/${series.board}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          VER EN {BRAND_CONFIG.name.toUpperCase()}® ↗
        </a>
      </footer>
    </div>
  );
}
