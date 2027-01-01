"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DayOneComparator } from "@/components/charts/DayOneComparator";
import { applySuperSwitch } from "@/lib/transforms";
import { parseChartState } from "@/lib/url-state";
import type {
  DeflatorsFile,
  GovernmentPeriod,
  SeriesV1,
} from "@/types/series";

export interface CompareViewProps {
  allSeries: SeriesV1[];
  deflators: DeflatorsFile;
  governments: GovernmentPeriod[];
}

export function CompareView({
  allSeries,
  deflators,
  governments,
}: CompareViewProps) {
  const searchParams = useSearchParams();
  const activeUnit = parseChartState(searchParams).unit;

  const [selectedId, setSelectedId] = useState(allSeries[0]?.id ?? "");
  const [maxMonths, setMaxMonths] = useState(48);

  const activeSeries =
    allSeries.find((s) => s.id === selectedId) ?? allSeries[0] ?? null;

  const transformed = useMemo(() => {
    if (!activeSeries) return null;
    return applySuperSwitch(activeSeries, activeUnit, deflators);
  }, [activeSeries, activeUnit, deflators]);

  if (!activeSeries || !transformed) {
    return (
      <div className="p-8 text-xs font-bold uppercase tracking-widest">
        SIN SERIES DISPONIBLES.
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-1 border-b border-black md:grid-cols-12">
        <div className="border-b border-black px-4 py-5 md:col-span-8 md:border-b-0 md:border-r md:px-6">
          <label
            htmlFor="compare-series"
            className="mb-2 block text-[11px] font-bold uppercase tracking-widest"
          >
            SERIE A COMPARAR (BASE 100 = MES 0)
          </label>
          <select
            id="compare-series"
            value={activeSeries.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full border border-black bg-white px-3 py-2.5 text-xs font-bold uppercase tracking-wider focus:outline-none"
          >
            {allSeries.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.source.institution})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col justify-between md:col-span-4">
          <div className="border-b border-black px-4 py-2.5 text-[11px] font-bold uppercase tracking-widest md:px-6">
            HORIZONTE POR GESTIÓN
          </div>
          <div className="grid flex-1 grid-cols-4">
            {[12, 24, 36, 48].map((m, idx) => (
              <button
                key={m}
                type="button"
                onClick={() => setMaxMonths(m)}
                className={`swiss-invert text-xs font-bold uppercase tracking-widest tabular-nums ${
                  idx < 3 ? "border-r border-black" : ""
                } ${
                  maxMonths === m
                    ? "bg-black text-white"
                    : "bg-white text-black"
                }`}
              >
                {m}M
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 md:p-6">
        <DayOneComparator
          title={activeSeries.title}
          observations={transformed.observations}
          governments={governments}
          maxMonths={maxMonths}
          height={460}
        />
      </div>

      <div className="border-t border-black px-4 py-5 text-xs leading-relaxed md:px-6">
        <strong className="uppercase tracking-widest">METODOLOGÍA:</strong> Cada
        curva se normaliza a <span className="font-mono font-bold">100</span> en
        la primera observación válida de cada período presidencial (mes 0).
      </div>
    </div>
  );
}
