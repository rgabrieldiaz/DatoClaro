"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type * as echarts from "echarts/core";
import {
  TimeSeriesChart,
  type OverlaySeries,
} from "@/components/charts/TimeSeriesChart";
import { DayOneComparator } from "@/components/charts/DayOneComparator";
import { MethodologyDrawer } from "@/components/charts/MethodologyDrawer";
import { VerifiableCardModal } from "@/components/export/VerifiableCardModal";
import { applySuperSwitch } from "@/lib/transforms";
import {
  buildShareUrl,
  parseChartState,
  serializeChartState,
  type DateRangePreset,
} from "@/lib/url-state";
import type {
  BoardId,
  DeflatorsFile,
  GovernmentPeriod,
  SeriesV1,
} from "@/types/series";

const ALL_BOARDS: Array<{ id: BoardId; label: string }> = [
  { id: "inflacion-moneda", label: "Inflación y Moneda" },
  { id: "actividad-empleo", label: "Actividad y Empleo" },
  { id: "cuentas-publicas", label: "Cuentas Públicas" },
  { id: "pobreza-ingresos", label: "Pobreza e Ingresos" },
];

export interface BoardViewProps {
  boardId: BoardId;
  boardTitle: string;
  boardDescription: string;
  seriesList: SeriesV1[];
  deflators: DeflatorsFile;
  governments: GovernmentPeriod[];
}

export function BoardView({
  boardId,
  boardTitle,
  boardDescription,
  seriesList,
  deflators,
  governments,
}: BoardViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const viewState = parseChartState(searchParams);

  const [selectedSeriesId, setSelectedSeriesId] = useState<string>(
    seriesList[0]?.id ?? ""
  );
  const [showComparePanel, setShowComparePanel] = useState(true);
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [chartInstance, setChartInstance] = useState<echarts.ECharts | null>(
    null
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const updateUrl = (patch: Partial<typeof viewState>) => {
    const nextQuery = serializeChartState({ ...viewState, ...patch });
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, {
      scroll: false,
    });
  };

  const primarySeries =
    seriesList.find((s) => s.id === selectedSeriesId) ?? seriesList[0] ?? null;

  const transformedPrimary = useMemo(() => {
    if (!primarySeries) return null;
    return applySuperSwitch(primarySeries, viewState.unit, deflators);
  }, [primarySeries, viewState.unit, deflators]);

  const visibleObservations = useMemo(() => {
    if (!transformedPrimary) return [];
    const obs = transformedPrimary.observations;
    if (viewState.range === "MAX" || obs.length === 0) return obs;
    if (viewState.range === "CUSTOM" && viewState.from && viewState.to) {
      return obs.filter(
        (o) => o.date >= viewState.from! && o.date <= viewState.to!
      );
    }
    const years =
      viewState.range === "1Y" ? 1 : viewState.range === "5Y" ? 5 : 10;
    const lastDate = obs[obs.length - 1].date;
    const cutoffYear = Number(lastDate.slice(0, 4)) - years;
    const cutoffDate = `${cutoffYear}${lastDate.slice(4)}`;
    const filtered = obs.filter((o) => o.date >= cutoffDate);
    return filtered.length > 0 ? filtered : obs;
  }, [transformedPrimary, viewState.range, viewState.from, viewState.to]);

  const overlays = useMemo<OverlaySeries[]>(() => {
    if (!primarySeries) return [];
    return seriesList
      .filter(
        (s) => s.id !== primarySeries.id && viewState.overlays.includes(s.id)
      )
      .map((s) => ({
        id: s.id,
        label: s.short_title,
        observations: applySuperSwitch(s, viewState.unit, deflators)
          .observations,
      }));
  }, [primarySeries, seriesList, viewState.overlays, viewState.unit, deflators]);

  const toggleOverlay = (id: string) => {
    const next = viewState.overlays.includes(id)
      ? viewState.overlays.filter((item) => item !== id)
      : [...viewState.overlays, id];
    updateUrl({ overlays: next });
  };

  if (!primarySeries || !transformedPrimary) {
    return (
      <div className="rounded-lg border border-[#E5E7EB] bg-white p-8 text-center">
        <h1 className="font-serif text-2xl font-semibold text-[#111827]">
          {boardTitle}
        </h1>
        <p className="mt-2 text-sm text-[#4B5563]">
          Todavía no hay series descargadas para este tablero. Ejecutá{" "}
          <code className="font-mono text-xs">python etl/run_etl.py</code> para
          poblar <code className="font-mono text-xs">/data/series/</code>.
        </p>
      </div>
    );
  }

  const latestObs = visibleObservations[visibleObservations.length - 1];
  const prevObs =
    visibleObservations.length >= 2
      ? visibleObservations[visibleObservations.length - 2]
      : null;
  const shareUrl = buildShareUrl(pathname, viewState);

  const handleCopyShareUrl = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Navegación horizontal entre los 4 tableros */}
      <nav
        aria-label="Tableros económicos"
        className="flex items-center gap-2 overflow-x-auto border-b border-[#E5E7EB] pb-3"
      >
        {ALL_BOARDS.map((b) => (
          <Link
            key={b.id}
            href={`/tableros/${b.id}`}
            className={`shrink-0 rounded px-3 py-1.5 font-mono text-xs font-medium transition ${
              b.id === boardId
                ? "bg-[#111827] text-white"
                : "border border-[#E5E7EB] bg-white text-[#4B5563] hover:text-[#111827]"
            }`}
          >
            {b.label}
          </Link>
        ))}
      </nav>

      {/* Encabezado */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-[#0F766E]/25 bg-[#0F766E]/10 px-2 py-0.5 font-mono text-[11px] font-medium text-[#0F766E]">
              Nivel {primarySeries.tier} · {primarySeries.source.institution}
            </span>
            <span className="font-mono text-[11px] text-[#4B5563] tabular-nums">
              Actualizado: {primarySeries.source.last_updated.slice(0, 10)}
            </span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#111827] sm:text-4xl">
            {boardTitle}
          </h1>
          <p className="max-w-2xl text-sm text-[#4B5563]">{boardDescription}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMethodologyOpen(true)}
            className="rounded-md border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F9F9F7]"
          >
            Metodología
          </button>
          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            className="rounded-md bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0d645d]"
          >
            Descargar Tarjeta
          </button>
        </div>
      </header>

      {/* Selector de series del tablero */}
      {seriesList.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#4B5563]">
            Indicador principal:
          </span>
          {seriesList.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedSeriesId(s.id)}
              className={`rounded border px-3 py-1.5 text-xs font-medium transition ${
                s.id === primarySeries.id
                  ? "border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E]"
                  : "border-[#E5E7EB] bg-white text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              {s.short_title}
            </button>
          ))}
        </div>
      )}

      {/* Capa 1: KPIs */}
      <div className="grid grid-cols-1 border-l border-t border-[#E5E7EB] bg-white sm:grid-cols-3">
        <div className="border-b border-r border-[#E5E7EB] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#4B5563]">
            Último dato ({latestObs?.date ?? "—"})
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#111827] tabular-nums">
            {latestObs
              ? new Intl.NumberFormat("es-AR", {
                  maximumFractionDigits: 2,
                }).format(latestObs.value)
              : "—"}{" "}
            <span className="text-xs font-normal text-[#4B5563]">
              {transformedPrimary.unitLabel}
            </span>
          </p>
        </div>

        <div className="border-b border-r border-[#E5E7EB] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#4B5563]">
            Dato previo ({prevObs?.date ?? "—"})
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#111827] tabular-nums">
            {prevObs
              ? new Intl.NumberFormat("es-AR", {
                  maximumFractionDigits: 2,
                }).format(prevObs.value)
              : "—"}{" "}
            <span className="text-xs font-normal text-[#4B5563]">
              {transformedPrimary.unitLabel}
            </span>
          </p>
        </div>

        <div className="border-b border-r border-[#E5E7EB] p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#4B5563]">
            Observaciones visibles
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#111827] tabular-nums">
            {visibleObservations.length}
            <span className="ml-1.5 text-xs font-normal text-[#4B5563]">
              ({primarySeries.frequency})
            </span>
          </p>
        </div>
      </div>

      {transformedPrimary.notice && (
        <p className="rounded border border-[#E5E7EB] bg-white px-3.5 py-2 font-mono text-xs text-[#4B5563]">
          {transformedPrimary.notice}
        </p>
      )}

      {/* Capa 1 + Capa 2 (layout con panel lateral colapsable) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div
          className={`space-y-3 ${
            showComparePanel ? "lg:col-span-9" : "lg:col-span-12"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-md border border-[#E5E7EB] bg-white p-0.5">
              {(["1Y", "5Y", "10Y", "MAX"] as DateRangePreset[]).map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateUrl({ range: preset })}
                    className={`rounded px-2.5 py-1 font-mono text-[11px] font-medium transition ${
                      viewState.range === preset
                        ? "bg-[#111827] text-white"
                        : "text-[#4B5563] hover:text-[#111827]"
                    }`}
                  >
                    {preset === "MAX" ? "Máx" : preset.replace("Y", "A")}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowComparePanel((prev) => !prev)}
              className="rounded border border-[#E5E7EB] bg-white px-3 py-1 font-mono text-[11px] font-medium text-[#111827] hover:bg-[#F9F9F7]"
            >
              {showComparePanel ? "Ocultar Capa 2" : "Comparar y cruzar"}
            </button>
          </div>

          {viewState.dayOneMode ? (
            <DayOneComparator
              title={primarySeries.title}
              observations={transformedPrimary.observations}
              governments={governments}
              height={440}
              onChartReady={setChartInstance}
            />
          ) : (
            <TimeSeriesChart
              title={primarySeries.short_title}
              unitLabel={transformedPrimary.unitLabel}
              observations={visibleObservations}
              overlays={overlays}
              governments={governments}
              showGovernments={viewState.showGovernments}
              structuralBreaks={primarySeries.structural_breaks}
              height={440}
              onChartReady={setChartInstance}
            />
          )}

          {/* Capa 3: Laboratorio / Auditoría */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E7EB] bg-white px-4 py-3 text-xs text-[#4B5563]">
            <span className="font-mono text-[11px]">
              Fuente primaria:{" "}
              <a
                href={primarySeries.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0F766E] hover:underline"
              >
                {primarySeries.source.institution} ↗
              </a>
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareUrl}
                className="rounded border border-[#E5E7EB] bg-[#F9F9F7] px-3 py-1.5 font-mono text-[11px] text-[#111827] hover:bg-white"
              >
                {copiedLink ? "Enlace copiado" : "Copiar enlace verificable"}
              </button>
              <button
                type="button"
                onClick={() => setIsMethodologyOpen(true)}
                className="rounded border border-[#E5E7EB] bg-[#F9F9F7] px-3 py-1.5 font-mono text-[11px] text-[#111827] hover:bg-white"
              >
                CSV y Ficha Metodológica
              </button>
            </div>
          </div>
        </div>

        {/* Capa 2: Panel lateral */}
        {showComparePanel && (
          <aside className="space-y-5 rounded-lg border border-[#E5E7EB] bg-white p-4 lg:col-span-3">
            <h2 className="border-b border-[#E5E7EB] pb-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#111827]">
              Capa 2 · Comparador
            </h2>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-[#111827]">
                <span>Bandas presidenciales</span>
                <input
                  type="checkbox"
                  checked={viewState.showGovernments}
                  onChange={(e) =>
                    updateUrl({ showGovernments: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#0F766E]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-[#111827]">
                <span>Modo Día 1 a Día N (Base 100)</span>
                <input
                  type="checkbox"
                  checked={viewState.dayOneMode}
                  onChange={(e) => updateUrl({ dayOneMode: e.target.checked })}
                  className="h-4 w-4 accent-[#0F766E]"
                />
              </label>
            </div>

            {seriesList.length > 1 && (
              <div className="space-y-2 border-t border-[#E5E7EB] pt-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#4B5563]">
                  Superponer series
                </p>
                {seriesList
                  .filter((s) => s.id !== primarySeries.id)
                  .map((s) => (
                    <label
                      key={s.id}
                      className="flex cursor-pointer items-start gap-2 text-xs text-[#4B5563] hover:text-[#111827]"
                    >
                      <input
                        type="checkbox"
                        checked={viewState.overlays.includes(s.id)}
                        onChange={() => toggleOverlay(s.id)}
                        className="mt-0.5 h-3.5 w-3.5 accent-[#0F766E]"
                      />
                      <span>{s.short_title}</span>
                    </label>
                  ))}
              </div>
            )}

            <div className="border-t border-[#E5E7EB] pt-4">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#C2410C]">
                Punto ciego principal
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563]">
                {primarySeries.methodology.blind_spots}
              </p>
            </div>
          </aside>
        )}
      </div>

      <MethodologyDrawer
        isOpen={isMethodologyOpen}
        onClose={() => setIsMethodologyOpen(false)}
        series={primarySeries}
        displayedObservations={visibleObservations}
        displayedUnitLabel={transformedPrimary.unitLabel}
      />

      <VerifiableCardModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        chartInstance={chartInstance}
        title={primarySeries.title}
        unitLabel={transformedPrimary.unitLabel}
        tier={primarySeries.tier}
        institution={primarySeries.source.institution}
        lastUpdated={primarySeries.source.last_updated}
        shareUrl={shareUrl}
        blindSpot={primarySeries.methodology.blind_spots}
        latestKpi={
          latestObs
            ? {
                value: `${new Intl.NumberFormat("es-AR", {
                  maximumFractionDigits: 2,
                }).format(latestObs.value)} ${transformedPrimary.unitLabel}`,
                date: latestObs.date,
              }
            : undefined
        }
      />
    </div>
  );
}
