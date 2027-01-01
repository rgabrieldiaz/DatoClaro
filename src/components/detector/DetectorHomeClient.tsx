"use client";

import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type * as echarts from "echarts/core";
import { ClaimInput } from "@/components/detector/ClaimInput";
import { AnalysisSteps } from "@/components/detector/AnalysisSteps";
import { RadiografiaCard } from "@/components/detector/RadiografiaCard";
import { MethodologyDrawer } from "@/components/charts/MethodologyDrawer";
import { VerifiableCardModal } from "@/components/export/VerifiableCardModal";
import type { EconomicPerspective } from "@/lib/data-loader";
import type { DetectorAnalysis } from "@/lib/detector-prompt";
import { applySuperSwitch } from "@/lib/transforms";
import { buildShareUrl, parseChartState } from "@/lib/url-state";
import type {
  DeflatorsFile,
  GovernmentPeriod,
  SeriesV1,
} from "@/types/series";

export interface DetectorHomeClientProps {
  allSeries: SeriesV1[];
  deflators: DeflatorsFile;
  governments: GovernmentPeriod[];
  perspectives?: EconomicPerspective[];
}

export function DetectorHomeClient({
  allSeries,
  deflators,
  governments,
  perspectives = [],
}: DetectorHomeClientProps) {
  const searchParams = useSearchParams();
  const activeUnit = parseChartState(searchParams).unit;

  const [claim, setClaim] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<DetectorAnalysis | null>(null);
  const [chartInstance, setChartInstance] = useState<echarts.ECharts | null>(
    null
  );
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const seriesById = useMemo(() => {
    const map = new Map<string, SeriesV1>();
    for (const s of allSeries) {
      map.set(s.id, s);
    }
    return map;
  }, [allSeries]);

  const handleAnalyze = useCallback(async (inputClaim: string) => {
    setClaim(inputClaim);
    setIsLoading(true);
    setError(null);
    setAnalysis(null);
    setChartInstance(null);

    try {
      const res = await fetch("/api/detector", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claim: inputClaim }),
      });

      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(payload.error ?? "No se pudo analizar la consulta.");
      }

      const data = (await res.json()) as DetectorAnalysis;
      setAnalysis(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al consultar el detector."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const matchedSeries = analysis?.series_id
    ? seriesById.get(analysis.series_id) ?? null
    : null;

  const availableOverlays = useMemo(() => {
    if (!analysis || !matchedSeries) return [];
    const ids = new Set<string>([
      ...analysis.suggested_overlays,
      ...matchedSeries.related_series,
    ]);
    ids.delete(matchedSeries.id);
    return Array.from(ids)
      .map((id) => seriesById.get(id))
      .filter((s): s is SeriesV1 => Boolean(s));
  }, [analysis, matchedSeries, seriesById]);

  const transformedMatched = useMemo(() => {
    if (!matchedSeries) return null;
    return applySuperSwitch(matchedSeries, activeUnit, deflators);
  }, [matchedSeries, activeUnit, deflators]);

  const latestObs =
    transformedMatched?.observations[transformedMatched.observations.length - 1];

  const shareUrl = matchedSeries
    ? buildShareUrl(`/tableros/${matchedSeries.board}`, {
        unit: activeUnit,
        range: "10Y",
        showGovernments: true,
      })
    : buildShareUrl("/", { unit: activeUnit });

  const radiografiaSummary =
    analysis?.cited_start_date && analysis?.cited_end_date
      ? `Ventana citada: ${analysis.cited_start_date} → ${analysis.cited_end_date} · Serie exhibida completa`
      : analysis?.flags.includes("short_window")
        ? "Alerta técnica: recorte temporal menor a 12 meses"
        : undefined;

  return (
    <div className="space-y-6">
      <ClaimInput onSubmit={handleAnalyze} isLoading={isLoading} />

      {isLoading && <AnalysisSteps />}

      {error && (
        <div
          role="alert"
          className="max-w-3xl rounded-lg border border-[#C2410C]/30 bg-[#C2410C]/5 px-4 py-3 text-sm text-[#9A3412]"
        >
          {error}
        </div>
      )}

      {!isLoading && analysis && !matchedSeries && (
        <div className="max-w-3xl rounded-lg border border-[#E5E7EB] bg-white p-5 text-sm text-[#4B5563]">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#111827]">
            Sin coincidencia exacta en el catálogo actual
          </p>
          <p className="mt-1.5">
            {analysis.flags.includes("series_not_available")
              ? "La frase refiere a un indicador medible que todavía no está integrado en /data. Podés explorar los 4 tableros base más abajo."
              : "No se detectó un indicador económico medible en la frase. Probá nombrando inflación, PBI, desocupación, deuda pública, fiscal, pobreza o Gini."}
          </p>
        </div>
      )}

      {!isLoading && analysis && matchedSeries && (
        <RadiografiaCard
          claim={claim}
          analysis={analysis}
          series={matchedSeries}
          availableOverlays={availableOverlays}
          perspectives={perspectives.filter(
            (p) => p.board === matchedSeries.board
          )}
          deflators={deflators}
          governments={governments}
          activeUnit={activeUnit}
          onOpenMethodology={() => setIsMethodologyOpen(true)}
          onOpenExport={() => setIsExportOpen(true)}
          onChartReady={setChartInstance}
        />
      )}

      <MethodologyDrawer
        isOpen={isMethodologyOpen}
        onClose={() => setIsMethodologyOpen(false)}
        series={matchedSeries}
        displayedObservations={transformedMatched?.observations}
        displayedUnitLabel={transformedMatched?.unitLabel}
      />

      {matchedSeries && transformedMatched && (
        <VerifiableCardModal
          isOpen={isExportOpen}
          onClose={() => setIsExportOpen(false)}
          chartInstance={chartInstance}
          title={matchedSeries.title}
          unitLabel={transformedMatched.unitLabel}
          tier={matchedSeries.tier}
          institution={matchedSeries.source.institution}
          lastUpdated={matchedSeries.source.last_updated}
          shareUrl={shareUrl}
          radiografiaSummary={radiografiaSummary}
          blindSpot={matchedSeries.methodology.blind_spots}
          latestKpi={
            latestObs
              ? {
                  value: `${new Intl.NumberFormat("es-AR", {
                    maximumFractionDigits: 2,
                  }).format(latestObs.value)} ${transformedMatched.unitLabel}`,
                  date: latestObs.date,
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
