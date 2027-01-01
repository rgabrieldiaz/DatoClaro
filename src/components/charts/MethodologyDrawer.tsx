"use client";

import { useEffect } from "react";
import type { Observation, RigorTier, SeriesV1 } from "@/types/series";

export interface MethodologyDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  series: SeriesV1 | null;
  displayedObservations?: Observation[];
  displayedUnitLabel?: string;
}

const TIER_LABELS: Record<RigorTier, string> = {
  A: "NIVEL A · OFICIAL / AUDITABLE",
  B: "NIVEL B · ACADÉMICO / PRIVADO",
  C: "NIVEL C · PROXY / ALTA FRECUENCIA",
};

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function MethodologyDrawer({
  isOpen,
  onClose,
  series,
  displayedObservations,
  displayedUnitLabel,
}: MethodologyDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !series) return null;

  const rowsToExport = displayedObservations ?? series.observations;
  const activeUnit = displayedUnitLabel ?? series.unit.label;

  const handleDownloadCsv = () => {
    const header = ["date", "value", "unit", "is_preliminary", "source"].join(",");
    const lines = rowsToExport.map((obs) =>
      [
        escapeCsvCell(obs.date),
        escapeCsvCell(obs.value),
        escapeCsvCell(activeUnit),
        escapeCsvCell(obs.is_preliminary),
        escapeCsvCell(series.source.institution),
      ].join(",")
    );

    const csvContent = [header, ...lines].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `dato-claro-${series.id}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-label={`Metodología de ${series.title}`}
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-[460px] flex-col border-l border-black bg-white text-black"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-12 border-b border-black">
          <div className="col-span-9 px-6 py-4 text-xs font-bold uppercase tracking-widest">
            {TIER_LABELS[series.tier]}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de metodología"
            className="swiss-invert col-span-3 border-l border-black px-4 py-4 text-xs font-bold uppercase tracking-widest"
          >
            [×]
          </button>
        </div>

        <div className="border-b border-black px-6 py-5">
          <h2 className="text-2xl font-black uppercase leading-tight tracking-tight">
            {series.title}
          </h2>
          <p className="mt-2 font-mono text-[11px] font-bold uppercase tabular-nums">
            ACTUALIZADO: {series.source.last_updated.slice(0, 10)} ·{" "}
            {series.source.institution}
          </p>
        </div>

        <div className="flex-1 divide-y divide-black overflow-y-auto">
          <section className="px-6 py-5">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-widest">
              01 / QUÉ MIDE EXACTAMENTE
            </h3>
            <p className="text-sm leading-relaxed">
              {series.methodology.measures}
            </p>
          </section>

          <section className="bg-neutral-100 px-6 py-5">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-widest">
              02 / PUNTO CIEGO Y LIMITACIONES
            </h3>
            <p className="text-sm leading-relaxed">
              {series.methodology.blind_spots}
            </p>
          </section>

          <section className="px-6 py-5">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-widest">
              03 / ÚLTIMO CAMBIO DE FÓRMULA
            </h3>
            <p className="font-mono text-xs font-bold tabular-nums">
              {series.methodology.last_formula_change.date}
            </p>
            <p className="mt-1 text-sm leading-relaxed">
              {series.methodology.last_formula_change.description}
            </p>
            <a
              href={series.methodology.last_formula_change.doc_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block text-xs font-bold uppercase tracking-widest underline"
            >
              DOCUMENTO TÉCNICO OFICIAL ↗
            </a>
          </section>

          {series.structural_breaks.length > 0 && (
            <section className="px-6 py-5">
              <h3 className="mb-3 text-[11px] font-bold uppercase tracking-widest">
                04 / RUPTURAS METODOLÓGICAS
              </h3>
              <ul className="space-y-3">
                {series.structural_breaks.map((brk) => (
                  <li
                    key={`${brk.date}-${brk.type}`}
                    className="border border-black p-3 text-xs"
                  >
                    <span className="font-mono font-bold tabular-nums">
                      {brk.date}
                      {brk.end_date ? ` → ${brk.end_date}` : ""}
                    </span>
                    <p className="mt-1">{brk.label}</p>
                    {brk.splice_available && brk.splice_source && (
                      <p className="mt-1 font-mono text-[11px] uppercase">
                        EMPALME: {brk.splice_source}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="grid grid-cols-2 border-t border-black">
          <a
            href={series.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="swiss-invert flex items-center justify-center border-r border-black px-4 py-4 text-xs font-bold uppercase tracking-widest"
          >
            FUENTE ↗
          </a>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="swiss-invert bg-black px-4 py-4 text-xs font-bold uppercase tracking-widest text-white"
          >
            CSV ({rowsToExport.length}) ↓
          </button>
        </div>
      </aside>
    </div>
  );
}
