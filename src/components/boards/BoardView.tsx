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
import type { HistoricalEvent } from "@/lib/data-loader";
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

const ALL_BOARDS: Array<{ id: BoardId; no: string; label: string }> = [
  { id: "inflacion-moneda", no: "01", label: "Inflación y Moneda" },
  { id: "actividad-empleo", no: "02", label: "Actividad y Empleo" },
  { id: "cuentas-publicas", no: "03", label: "Cuentas Públicas" },
  { id: "pobreza-ingresos", no: "04", label: "Pobreza e Ingresos" },
  { id: "sector-externo", no: "05", label: "Sector Externo" },
  { id: "energia", no: "06", label: "Energía" },
  { id: "educacion", no: "07", label: "Educación" },
  { id: "seguridad", no: "08", label: "Seguridad" },
  { id: "demografia", no: "09", label: "Demografía" },
];

export interface BoardViewProps {
  boardId: BoardId;
  boardTitle: string;
  boardDescription: string;
  seriesList: SeriesV1[];
  deflators: DeflatorsFile;
  governments: GovernmentPeriod[];
  events?: HistoricalEvent[];
}

export function BoardView({
  boardId,
  boardTitle,
  boardDescription,
  seriesList,
  deflators,
  governments,
  events = [],
}: BoardViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const viewState = parseChartState(searchParams);

  const [selectedSeriesId, setSelectedSeriesId] = useState<string>(
    seriesList[0]?.id ?? ""
  );
  const [showComparePanel, setShowComparePanel] = useState(true);
  const [showEvents, setShowEvents] = useState(false);
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [chartInstance, setChartInstance] = useState<echarts.ECharts | null>(
    null
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);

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
      <div className="border-b border-black p-10 text-center">
        <h1 className="text-3xl font-black uppercase tracking-tight">
          {boardTitle}
        </h1>
        <p className="mt-3 text-xs font-bold uppercase tracking-widest">
          SIN SERIES EN /DATA/SERIES/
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

  const handleCopyEmbedCode = async () => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://datoclaro.vercel.app";
    const qs = serializeChartState(viewState);
    const embedUrl = qs
      ? `${origin}/embed/${primarySeries.id}?${qs}`
      : `${origin}/embed/${primarySeries.id}`;
    const snippet = `<iframe src="${embedUrl}" width="100%" height="480" style="border:0;" loading="lazy" title="${primarySeries.title}"></iframe>`;
    await navigator.clipboard.writeText(snippet);
    setCopiedEmbed(true);
    setTimeout(() => setCopiedEmbed(false), 2000);
  };

  return (
    <div>
      {/* Strip 1: Board Selector (sticky debajo del Navbar, 1 fila scrollable) */}
      <nav
        aria-label="Tableros económicos"
        className="sticky top-[56px] z-40 flex overflow-x-auto border-b border-black bg-white"
      >
        {ALL_BOARDS.map((b, idx) => (
          <Link
            key={b.id}
            href={`/tableros/${b.id}`}
            className={`swiss-invert shrink-0 px-4 py-3.5 text-[11px] font-bold uppercase tracking-widest md:px-5 ${
              idx < ALL_BOARDS.length - 1 ? "border-r border-black" : ""
            } ${
              b.id === boardId
                ? "bg-black text-white"
                : "bg-white text-black"
            }`}
          >
            {b.no} / {b.label}
          </Link>
        ))}
      </nav>

      {/* Strip 2: Board Header */}
      <header className="grid grid-cols-1 border-b border-black lg:grid-cols-12">
        <div className="border-b border-black px-4 py-8 md:px-6 md:py-10 lg:col-span-9 lg:border-b-0 lg:border-r">
          <div className="mb-4 flex flex-wrap items-center gap-4 text-xs font-bold uppercase tracking-widest tabular-nums">
            <span className="border border-black bg-black px-2 py-0.5 text-white">
              NIVEL {primarySeries.tier} · {primarySeries.source.institution}
            </span>
            <span>ACTUALIZADO: {primarySeries.source.last_updated.slice(0, 10)}</span>
          </div>
          <h1 className="text-4xl font-black uppercase leading-[0.9] tracking-[-0.04em] sm:text-5xl md:text-6xl">
            {boardTitle}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed">
            {boardDescription}
          </p>
        </div>

        <div className="flex flex-col justify-between lg:col-span-3">
          <button
            type="button"
            onClick={() => setIsMethodologyOpen(true)}
            className="swiss-invert flex flex-1 items-center justify-between border-b border-black px-4 py-5 text-left text-xs font-bold uppercase tracking-widest md:px-6"
          >
            <span>METODOLOGÍA</span>
            <span>↗</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            className="swiss-invert flex flex-1 items-center justify-between bg-black px-4 py-5 text-left text-xs font-bold uppercase tracking-widest text-white md:px-6"
          >
            <span>DESCARGAR TARJETA</span>
            <span>↓</span>
          </button>
        </div>
      </header>

      {/* Strip 3: Indicator Selector */}
      {seriesList.length > 1 && (
        <div className="flex flex-wrap items-stretch border-b border-black">
          <div className="flex items-center border-r border-black px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6">
            INDICADOR:
          </div>
          {seriesList.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedSeriesId(s.id)}
              className={`swiss-invert border-r border-black px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-5 ${
                s.id === primarySeries.id
                  ? "bg-black text-white"
                  : "bg-white text-black"
              }`}
            >
              {s.short_title}
            </button>
          ))}
        </div>
      )}

      {/* Strip 4: KPIs */}
      <div className="grid grid-cols-1 border-b border-black sm:grid-cols-3">
        <div className="border-b border-black px-4 py-6 sm:border-b-0 sm:border-r md:px-6">
          <p className="text-[11px] font-bold uppercase tracking-widest tabular-nums">
            ÚLTIMO DATO ({latestObs?.date ?? "—"})
          </p>
          <p className="mt-2 font-mono text-3xl font-black tracking-tight tabular-nums md:text-4xl">
            {latestObs
              ? new Intl.NumberFormat("es-AR", {
                  maximumFractionDigits: 2,
                }).format(latestObs.value)
              : "—"}
          </p>
          <p className="mt-1 text-xs font-bold uppercase tracking-widest">
            {transformedPrimary.unitLabel}
          </p>
        </div>

        <div className="border-b border-black px-4 py-6 sm:border-b-0 sm:border-r md:px-6">
          <p className="text-[11px] font-bold uppercase tracking-widest tabular-nums">
            DATO PREVIO ({prevObs?.date ?? "—"})
          </p>
          <p className="mt-2 font-mono text-3xl font-black tracking-tight tabular-nums md:text-4xl">
            {prevObs
              ? new Intl.NumberFormat("es-AR", {
                  maximumFractionDigits: 2,
                }).format(prevObs.value)
              : "—"}
          </p>
          <p className="mt-1 text-xs font-bold uppercase tracking-widest">
            {transformedPrimary.unitLabel}
          </p>
        </div>

        <div className="px-4 py-6 md:px-6">
          <p className="text-[11px] font-bold uppercase tracking-widest">
            OBSERVACIONES VISIBLES
          </p>
          <p className="mt-2 font-mono text-3xl font-black tracking-tight tabular-nums md:text-4xl">
            {visibleObservations.length}
          </p>
          <p className="mt-1 text-xs font-bold uppercase tracking-widest">
            {primarySeries.frequency}
          </p>
        </div>
      </div>

      {transformedPrimary.notice && (
        <div className="border-b border-black px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6">
          AVISO: {transformedPrimary.notice}
        </div>
      )}

      {/* Main Chart + Capa 2 Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div
          className={`${
            showComparePanel
              ? "lg:col-span-9 lg:border-r lg:border-black"
              : "lg:col-span-12"
          }`}
        >
          {/* Controls bar */}
          <div className="flex flex-wrap items-stretch justify-between border-b border-black">
            <div className="flex items-stretch">
              {(["1Y", "5Y", "10Y", "MAX"] as DateRangePreset[]).map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => updateUrl({ range: preset })}
                    className={`swiss-invert border-r border-black px-4 py-3 text-xs font-bold uppercase tracking-widest tabular-nums ${
                      viewState.range === preset
                        ? "bg-black text-white"
                        : "bg-white text-black"
                    }`}
                  >
                    {preset === "MAX" ? "MÁX" : preset.replace("Y", "A")}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowComparePanel((prev) => !prev)}
              className="swiss-invert border-l border-black px-4 py-3 text-xs font-bold uppercase tracking-widest"
            >
              {showComparePanel ? "OCULTAR CAPA 2" : "COMPARAR Y CRUZAR"}
            </button>
          </div>

          <div className="p-4 md:p-6">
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
                events={events}
                showEvents={showEvents}
                structuralBreaks={primarySeries.structural_breaks}
                height={440}
                onChartReady={setChartInstance}
              />
            )}
          </div>

          {/* Hitos históricos en el rango visible */}
          {showEvents && events.length > 0 && visibleObservations.length > 0 && (
            <div className="border-t border-black">
              <div className="border-b border-black px-4 py-2.5 text-[11px] font-bold uppercase tracking-widest md:px-6">
                HITOS HISTÓRICOS EN RANGO
              </div>
              <ul className="divide-y divide-black">
                {events
                  .filter(
                    (e) =>
                      e.date >= visibleObservations[0].date &&
                      e.date <=
                        visibleObservations[visibleObservations.length - 1].date
                  )
                  .map((evt) => (
                    <li
                      key={evt.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs md:px-6"
                    >
                      <span>
                        <span className="mr-3 font-mono font-bold tabular-nums">
                          {evt.date}
                        </span>
                        {evt.title}
                      </span>
                      <a
                        href={evt.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-[10px] font-bold uppercase tracking-widest underline"
                      >
                        {evt.category} ↗
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
          )}

          {/* Capa 3 Footer Bar */}
          <div className="flex flex-wrap items-stretch justify-between border-t border-black text-xs font-bold uppercase tracking-widest">
            <div className="flex items-center px-4 py-3 md:px-6">
              FUENTE:&nbsp;
              <a
                href={primarySeries.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                {primarySeries.source.institution} ↗
              </a>
            </div>
            <div className="flex items-stretch">
              <button
                type="button"
                onClick={handleCopyEmbedCode}
                className="swiss-invert border-l border-black px-4 py-3"
              >
                {copiedEmbed ? "IFRAME COPIADO" : "EMBED </>"}
              </button>
              <button
                type="button"
                onClick={handleCopyShareUrl}
                className="swiss-invert border-l border-black px-4 py-3"
              >
                {copiedLink ? "ENLACE COPIADO" : "COPIAR ENLACE"}
              </button>
              <button
                type="button"
                onClick={() => setIsMethodologyOpen(true)}
                className="swiss-invert border-l border-black px-4 py-3"
              >
                CSV / FICHA
              </button>
            </div>
          </div>
        </div>

        {/* Capa 2 Side Column */}
        {showComparePanel && (
          <aside className="flex flex-col border-t border-black lg:sticky lg:top-[112px] lg:col-span-3 lg:self-start lg:border-t-0">
            <div className="border-b border-black px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6">
              CAPA 2 / COMPARADOR
            </div>

            <div className="space-y-4 border-b border-black px-4 py-5 md:px-6">
              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider">
                <span>Bandas presidenciales</span>
                <input
                  type="checkbox"
                  checked={viewState.showGovernments}
                  onChange={(e) =>
                    updateUrl({ showGovernments: e.target.checked })
                  }
                  className="h-4 w-4 accent-black"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider">
                <span>Día 1 a Día N (Base 100)</span>
                <input
                  type="checkbox"
                  checked={viewState.dayOneMode}
                  onChange={(e) => updateUrl({ dayOneMode: e.target.checked })}
                  className="h-4 w-4 accent-black"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider">
                <span>Hitos históricos ({events.length})</span>
                <input
                  type="checkbox"
                  checked={showEvents}
                  onChange={(e) => setShowEvents(e.target.checked)}
                  className="h-4 w-4 accent-black"
                />
              </label>
            </div>

            {seriesList.length > 1 && (
              <div className="space-y-3 border-b border-black px-4 py-5 md:px-6">
                <p className="text-[11px] font-bold uppercase tracking-widest">
                  SUPERPONER SERIES
                </p>
                {seriesList
                  .filter((s) => s.id !== primarySeries.id)
                  .map((s) => (
                    <label
                      key={s.id}
                      className="flex cursor-pointer items-start gap-2.5 text-xs font-bold uppercase tracking-wide"
                    >
                      <input
                        type="checkbox"
                        checked={viewState.overlays.includes(s.id)}
                        onChange={() => toggleOverlay(s.id)}
                        className="mt-0.5 h-3.5 w-3.5 accent-black"
                      />
                      <span>{s.short_title}</span>
                    </label>
                  ))}
              </div>
            )}

            <div className="px-4 py-5 md:px-6">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-widest">
                PUNTO CIEGO PRINCIPAL
              </p>
              <p className="text-xs leading-relaxed">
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
