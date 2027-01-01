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

const TIER_STYLES: Record<
  RigorTier,
  { badge: string; label: string; description: string }
> = {
  A: {
    badge: "bg-[#0F766E]/10 text-[#0F766E] border-[#0F766E]/25",
    label: "Nivel A · Oficial / Auditable",
    description: "Organismo público o multilateral con fórmula y serie continua.",
  },
  B: {
    badge: "bg-[#64748B]/10 text-[#475569] border-[#64748B]/25",
    label: "Nivel B · Académico / Privado",
    description: "Centro de estudios o consultora con nota metodológica pública.",
  },
  C: {
    badge: "bg-[#C2410C]/10 text-[#C2410C] border-[#C2410C]/25",
    label: "Nivel C · Proxy / Alta Frecuencia",
    description: "Estimación rápida o preliminar sin microdatos públicos.",
  },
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

  const tierInfo = TIER_STYLES[series.tier];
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
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label={`Metodología de ${series.title}`}
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-[440px] flex-col border-l border-[#E5E7EB] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] px-6 py-5">
          <div className="space-y-2">
            <span
              className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-medium ${tierInfo.badge}`}
              title={tierInfo.description}
            >
              {tierInfo.label}
            </span>
            <h2 className="font-serif text-xl font-semibold leading-snug text-[#111827]">
              {series.title}
            </h2>
            <p className="font-mono text-[11px] text-[#4B5563] tabular-nums">
              Actualizado: {series.source.last_updated.slice(0, 10)} ·{" "}
              {series.source.institution}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de metodología"
            className="rounded-md border border-transparent px-2 py-1 text-sm text-[#4B5563] hover:border-[#E5E7EB] hover:bg-[#F9F9F7] hover:text-[#111827]"
          >
            Cerrar
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
              Qué mide exactamente
            </h3>
            <p className="text-sm leading-relaxed text-[#111827]">
              {series.methodology.measures}
            </p>
          </section>

          <section className="space-y-1.5 rounded-lg border border-[#E5E7EB] bg-[#F9F9F7] p-4">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C2410C]">
              Punto ciego y limitaciones
            </h3>
            <p className="text-sm leading-relaxed text-[#111827]">
              {series.methodology.blind_spots}
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
              Último cambio de fórmula
            </h3>
            <div className="rounded-lg border border-[#E5E7EB] p-3.5 text-sm">
              <p className="font-mono text-xs font-medium text-[#111827] tabular-nums">
                {series.methodology.last_formula_change.date}
              </p>
              <p className="mt-1 leading-relaxed text-[#4B5563]">
                {series.methodology.last_formula_change.description}
              </p>
              <a
                href={series.methodology.last_formula_change.doc_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center font-mono text-xs font-medium text-[#0F766E] hover:underline"
              >
                Ver documento técnico oficial ↗
              </a>
            </div>
          </section>

          {series.structural_breaks.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                Rupturas metodológicas señalizadas
              </h3>
              <ul className="space-y-2">
                {series.structural_breaks.map((brk) => (
                  <li
                    key={`${brk.date}-${brk.type}`}
                    className="rounded-md border border-[#E5E7EB] bg-[#F9F9F7] p-3 text-xs text-[#111827]"
                  >
                    <span className="font-mono font-semibold text-[#9A3412] tabular-nums">
                      {brk.date}
                      {brk.end_date ? ` → ${brk.end_date}` : ""}
                    </span>
                    <p className="mt-1 text-[#4B5563]">{brk.label}</p>
                    {brk.splice_available && brk.splice_source && (
                      <p className="mt-1 font-mono text-[11px] text-[#0F766E]">
                        Empalme disponible: {brk.splice_source}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] bg-[#F9F9F7] px-6 py-4">
          <a
            href={series.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs font-medium text-[#0F766E] hover:underline"
          >
            Fuente primaria ({series.source.institution}) ↗
          </a>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="rounded-md bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0d645d]"
          >
            Descargar CSV ({rowsToExport.length})
          </button>
        </div>
      </aside>
    </div>
  );
}
