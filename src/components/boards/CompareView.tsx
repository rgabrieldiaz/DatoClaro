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
      <div className="rounded-lg border border-[#E5E7EB] bg-white p-8 text-sm text-[#4B5563]">
        No hay series disponibles todavía en /data/series/.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-[#E5E7EB] bg-white p-5">
        <div className="space-y-1.5">
          <label
            htmlFor="compare-series"
            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]"
          >
            Serie a comparar (Base 100 = mes 0)
          </label>
          <select
            id="compare-series"
            value={activeSeries.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-md border border-[#E5E7EB] bg-[#F9F9F7] px-3 py-2 text-sm text-[#111827] focus:border-[#0F766E] focus:outline-none"
          >
            {allSeries.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.source.institution})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
            Horizonte por gestión
          </span>
          <div className="inline-flex rounded-md border border-[#E5E7EB] bg-[#F9F9F7] p-0.5">
            {[12, 24, 36, 48].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMaxMonths(m)}
                className={`rounded px-2.5 py-1 font-mono text-xs font-medium ${
                  maxMonths === m
                    ? "bg-[#0F766E] text-white"
                    : "text-[#4B5563] hover:text-[#111827]"
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
        </div>
      </div>

      <DayOneComparator
        title={activeSeries.title}
        observations={transformed.observations}
        governments={governments}
        maxMonths={maxMonths}
        height={460}
      />

      <div className="rounded-lg border border-[#E5E7EB] bg-white p-5 text-xs leading-relaxed text-[#4B5563]">
        <strong className="font-mono uppercase tracking-wider text-[#111827]">
          Cómo leer este gráfico:
        </strong>{" "}
        Cada curva se normaliza a <span className="font-mono">100</span> en la
        primera observación válida de cada período presidencial (mes 0). Permite
        comparar trayectorias relativas desde el inicio de cada mandato sin
        ocultar el nivel de partida ni la frecuencia real del indicador.
      </div>
    </div>
  );
}
