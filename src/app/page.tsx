import { Suspense } from "react";
import Link from "next/link";
import { DetectorHomeClient } from "@/components/detector/DetectorHomeClient";
import { BRAND_CONFIG } from "@/config/brand";
import {
  loadAllSeries,
  loadDeflators,
  loadGovernments,
} from "@/lib/data-loader";
import type { BoardId } from "@/types/series";

const BOARDS_META: Array<{
  id: BoardId;
  index: string;
  title: string;
  description: string;
}> = [
  {
    id: "inflacion-moneda",
    index: "01",
    title: "Inflación y Moneda",
    description: "Precios al consumidor (IPC), reservas y espejo internacional.",
  },
  {
    id: "actividad-empleo",
    index: "02",
    title: "Actividad y Empleo",
    description: "Crecimiento del PBI real y evolución del mercado laboral.",
  },
  {
    id: "cuentas-publicas",
    index: "03",
    title: "Cuentas Públicas",
    description: "Resultado fiscal global y stock de deuda sobre el PBI.",
  },
  {
    id: "pobreza-ingresos",
    index: "04",
    title: "Pobreza e Ingresos",
    description: "Incidencia de pobreza monetaria y distribución (Gini).",
  },
];

export default async function HomePage() {
  const [allSeries, deflators, governments] = await Promise.all([
    loadAllSeries(),
    loadDeflators(),
    loadGovernments(),
  ]);

  return (
    <div className="space-y-12">
      {/* Hero + Detector */}
      <section className="space-y-6 border-b border-[#E5E7EB] pb-12 pt-2">
        <div className="max-w-3xl space-y-3">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#0F766E]">
            {BRAND_CONFIG.shortLabel} · {BRAND_CONFIG.tagline}
          </p>
          <h1 className="font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-[#111827] sm:text-5xl">
            Poné cualquier dato económico en su serie larga.
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#4B5563] sm:text-base">
            Separación estricta entre dato crudo verificable e interpretación.
            Sin veredictos partidarios, con fuentes primarias, rupturas
            metodológicas señalizadas y exportación auditable.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-24 w-full max-w-3xl rounded-lg border border-[#E5E7EB] bg-white" />
          }
        >
          <DetectorHomeClient
            allSeries={allSeries}
            deflators={deflators}
            governments={governments}
          />
        </Suspense>
      </section>

      {/* Grilla 2x2 de los 4 Tableros Base (disciplina de grilla suiza 1px) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#4B5563]">
              Índice de Tableros
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[#111827]">
              Cuatro ejes macroeconómicos y sociales
            </h2>
          </div>
          <span className="font-mono text-xs text-[#4B5563] tabular-nums">
            {allSeries.length} series auditadas en /data
          </span>
        </div>

        <div className="grid grid-cols-1 border-l border-t border-[#E5E7EB] bg-white md:grid-cols-2">
          {BOARDS_META.map((board) => {
            const boardSeries = allSeries.filter((s) => s.board === board.id);
            const featured = boardSeries[0];
            const lastObs =
              featured?.observations[featured.observations.length - 1];

            return (
              <Link
                key={board.id}
                href={`/tableros/${board.id}`}
                className="group flex flex-col justify-between gap-6 border-b border-r border-[#E5E7EB] p-6 transition-colors hover:bg-[#F9F9F7]"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#0F766E] tabular-nums">
                      {board.index} /
                    </span>
                    <span className="font-mono text-[11px] text-[#4B5563] tabular-nums">
                      {boardSeries.length}{" "}
                      {boardSeries.length === 1 ? "serie" : "series"}
                    </span>
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-[#111827] group-hover:underline">
                    {board.title}
                  </h3>
                  <p className="text-sm text-[#4B5563]">{board.description}</p>
                </div>

                {featured && lastObs ? (
                  <div className="flex items-end justify-between border-t border-[#E5E7EB] pt-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#4B5563]">
                        {featured.short_title}
                      </p>
                      <p className="font-mono text-2xl font-semibold text-[#111827] tabular-nums">
                        {new Intl.NumberFormat("es-AR", {
                          maximumFractionDigits: 2,
                        }).format(lastObs.value)}{" "}
                        <span className="text-xs font-normal text-[#4B5563]">
                          {featured.unit.label}
                        </span>
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-[#4B5563] tabular-nums">
                      {lastObs.date} →
                    </span>
                  </div>
                ) : (
                  <div className="border-t border-[#E5E7EB] pt-4 font-mono text-xs text-[#4B5563]">
                    Pendiente de ingesta ETL →
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
