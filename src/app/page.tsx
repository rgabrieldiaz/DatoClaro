import { Suspense } from "react";
import Link from "next/link";
import { DetectorHomeClient } from "@/components/detector/DetectorHomeClient";
import { BRAND_CONFIG } from "@/config/brand";
import {
  loadAllSeries,
  loadDeflators,
  loadGovernments,
  loadPerspectives,
} from "@/lib/data-loader";
import type { BoardId } from "@/types/series";

const BOARDS_META: Array<{
  id: BoardId;
  no: string;
  title: string;
  category: string;
}> = [
  {
    id: "inflacion-moneda",
    no: "001",
    title: "Inflación y Moneda",
    category: "Precios / Reservas",
  },
  {
    id: "actividad-empleo",
    no: "002",
    title: "Actividad y Empleo",
    category: "EMAE / PBI / EPH",
  },
  {
    id: "cuentas-publicas",
    no: "003",
    title: "Cuentas Públicas",
    category: "Resultado Fiscal",
  },
  {
    id: "pobreza-ingresos",
    no: "004",
    title: "Pobreza e Ingresos",
    category: "RIPTE / CBT",
  },
  {
    id: "sector-externo",
    no: "005",
    title: "Sector Externo",
    category: "Comercio / Cta. Cte.",
  },
  {
    id: "energia",
    no: "006",
    title: "Energía",
    category: "Electricidad / Renovables",
  },
  {
    id: "educacion",
    no: "007",
    title: "Educación",
    category: "Gasto / Matrícula",
  },
  {
    id: "seguridad",
    no: "008",
    title: "Seguridad",
    category: "Homicidios (UNODC)",
  },
  {
    id: "demografia",
    no: "009",
    title: "Demografía",
    category: "Población / Vida",
  },
];

export default async function HomePage() {
  const [allSeries, deflators, governments, perspectives] = await Promise.all([
    loadAllSeries(),
    loadDeflators(),
    loadGovernments(),
    loadPerspectives(),
  ]);

  return (
    <div>
      {/* 00 / HERO SECTION */}
      <section className="border-b border-black">
        {/* Top Metadata Strip */}
        <div className="grid grid-cols-1 border-b border-black md:grid-cols-12">
          <div className="border-b border-black px-4 py-4 text-xs font-bold uppercase tracking-widest tabular-nums md:col-span-3 md:border-b-0 md:border-r md:px-6">
            {BRAND_CONFIG.shortLabel} — 2027
          </div>
          <div className="border-b border-black px-4 py-4 text-xs font-bold uppercase tracking-widest md:col-span-6 md:border-b-0 md:border-r md:px-6">
            ARGENTINA / SERIES HISTÓRICAS VERIFICABLES
          </div>
          <div className="px-4 py-4 text-xs font-bold uppercase tracking-widest tabular-nums md:col-span-3 md:px-6">
            {allSeries.length} SERIES ACTIVAS
          </div>
        </div>

        {/* Oversized Display Headline */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="border-b border-black px-4 py-12 md:px-6 md:py-20 lg:col-span-9 lg:border-b-0 lg:border-r lg:py-24">
            <h1 className="text-left text-[12vw] font-black uppercase leading-[0.88] tracking-[-0.045em] sm:text-[9.5vw] lg:text-[7vw]">
              DATO
              <br />
              SOBRE
              <br />
              RELATO.
            </h1>
          </div>

          {/* Asymmetric Metadata Column */}
          <div className="flex flex-col justify-between lg:col-span-3">
            <div className="border-b border-black px-4 py-8 md:px-6">
              <p className="mb-4 text-xs font-bold uppercase tracking-widest">
                ABSTRACT
              </p>
              <p className="text-left text-sm leading-relaxed">
                Archivo digital abierto para poner cualquier indicador económico
                de Argentina en su serie histórica completa. Sin veredictos
                partidarios, sin recortes temporales ocultos.
              </p>
            </div>
            <div className="flex items-center justify-between border-b border-black px-4 py-6 text-xs font-bold uppercase tracking-widest tabular-nums md:px-6">
              <span>TABLEROS</span>
              <span>09 EJES</span>
            </div>
            <a
              href="#index"
              className="swiss-invert flex items-center justify-between px-4 py-6 text-xs font-bold uppercase tracking-widest md:px-6"
            >
              <span>VER ÍNDICE</span>
              <span>↓</span>
            </a>
          </div>
        </div>
      </section>

      {/* DETECTOR DE RECORTES */}
      <section id="detector" className="border-b border-black">
        <div className="grid grid-cols-1 border-b border-black md:grid-cols-12">
          <div className="border-b border-black px-4 py-6 md:col-span-3 md:border-b-0 md:border-r md:px-6">
            <span className="text-xs font-bold uppercase tracking-widest tabular-nums">
              00 / DETECTOR
            </span>
          </div>
          <div className="px-4 py-6 md:col-span-9 md:px-6">
            <h2 className="mb-6 text-2xl font-black uppercase leading-none tracking-[-0.03em] md:text-4xl">
              Analizar Afirmación
            </h2>
            <Suspense
              fallback={
                <div className="h-16 w-full border border-black bg-white" />
              }
            >
              <DetectorHomeClient
                allSeries={allSeries}
                deflators={deflators}
                governments={governments}
                perspectives={perspectives}
              />
            </Suspense>
          </div>
        </div>
      </section>

      {/* 01 / INDEX — RIGID TABLE OF THE 4 BOARDS */}
      <section id="index" className="border-b border-black">
        <div className="grid grid-cols-1 border-b border-black md:grid-cols-12">
          <div className="border-b border-black px-4 py-6 md:col-span-3 md:border-b-0 md:border-r md:px-6">
            <span className="text-xs font-bold uppercase tracking-widest tabular-nums">
              01 / INDEX
            </span>
          </div>
          <div className="flex items-end justify-between px-4 py-6 md:col-span-9 md:px-6">
            <h2 className="text-3xl font-black uppercase leading-none tracking-[-0.03em] md:text-5xl">
              Tableros Base
            </h2>
            <span className="hidden text-xs font-bold uppercase tracking-widest tabular-nums sm:inline">
              GIT-AS-A-DATABASE
            </span>
          </div>
        </div>

        {/* Rigid Table Header */}
        <div className="hidden grid-cols-12 border-b border-black text-xs font-bold uppercase tracking-widest md:grid">
          <div className="col-span-1 border-r border-black px-6 py-3">No.</div>
          <div className="col-span-4 border-r border-black px-6 py-3">
            Tablero
          </div>
          <div className="col-span-3 border-r border-black px-6 py-3">
            Alcance
          </div>
          <div className="col-span-3 border-r border-black px-6 py-3">
            Último Dato
          </div>
          <div className="col-span-1 px-6 py-3">Ir</div>
        </div>

        {/* Rows */}
        {BOARDS_META.map((board) => {
          const boardSeries = allSeries.filter((s) => s.board === board.id);
          const featured = boardSeries[0];
          const lastObs =
            featured?.observations[featured.observations.length - 1];

          return (
            <Link
              key={board.id}
              href={`/tableros/${board.id}`}
              className="swiss-invert grid grid-cols-1 border-b border-black text-left last:border-b-0 md:grid-cols-12"
            >
              <div className="px-4 py-4 text-xs font-bold tabular-nums md:col-span-1 md:border-r md:border-black md:px-6 md:py-6">
                {board.no}
              </div>
              <div className="px-4 py-1 text-xl font-black uppercase tracking-tight md:col-span-4 md:border-r md:border-black md:px-6 md:py-6 md:text-2xl">
                {board.title}
              </div>
              <div className="px-4 py-1 text-xs font-bold uppercase tracking-widest md:col-span-3 md:border-r md:border-black md:px-6 md:py-6">
                {board.category} ({boardSeries.length})
              </div>
              <div className="px-4 py-1 text-xs font-bold uppercase tracking-widest tabular-nums md:col-span-3 md:border-r md:border-black md:px-6 md:py-6">
                {featured && lastObs
                  ? `${new Intl.NumberFormat("es-AR", {
                      maximumFractionDigits: 2,
                    }).format(lastObs.value)} ${featured.unit.label} · ${lastObs.date}`
                  : "—"}
              </div>
              <div className="px-4 py-4 text-sm font-bold uppercase md:col-span-1 md:px-6 md:py-6">
                ↗
              </div>
            </Link>
          );
        })}
      </section>

      {/* 02 / MANIFESTO (3-COLUMN STRICT GRID) */}
      <section className="border-b border-black">
        <div className="grid grid-cols-1 border-b border-black md:grid-cols-12">
          <div className="border-b border-black px-4 py-6 md:col-span-3 md:border-b-0 md:border-r md:px-6">
            <span className="text-xs font-bold uppercase tracking-widest tabular-nums">
              02 / PRINCIPIOS
            </span>
          </div>
          <div className="px-4 py-6 md:col-span-9 md:px-6">
            <h2 className="text-3xl font-black uppercase leading-none tracking-[-0.03em] md:text-5xl">
              Reglas de Rigor
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3">
          <article className="flex min-h-[280px] flex-col justify-between border-b border-black px-4 py-10 md:border-b-0 md:border-r md:px-8 md:py-14">
            <div>
              <div className="mb-6 text-5xl font-black tracking-tighter tabular-nums md:text-6xl">
                01.
              </div>
              <h3 className="mb-3 text-xl font-black uppercase tracking-tight">
                Serie Completa
              </h3>
              <p className="text-sm leading-relaxed">
                Cada gráfico prioriza el máximo histórico verificable y expone
                explícitamente cualquier recorte temporal o ruptura metodológica.
              </p>
            </div>
            <div className="mt-8 border-t border-black pt-4 text-xs font-bold uppercase tracking-widest">
              CONTEXTO / ZOOM OUT
            </div>
          </article>

          <article className="flex min-h-[280px] flex-col justify-between border-b border-black px-4 py-10 md:border-b-0 md:border-r md:px-8 md:py-14">
            <div>
              <div className="mb-6 text-5xl font-black tracking-tighter tabular-nums md:text-6xl">
                02.
              </div>
              <h3 className="mb-3 text-xl font-black uppercase tracking-tight">
                Trazabilidad Total
              </h3>
              <p className="text-sm leading-relaxed">
                Cero APIs ocultas en cliente. Todo archivo JSON vive en GitHub,
                se valida con Pydantic y enlaza a su fuente primaria oficial.
              </p>
            </div>
            <div className="mt-8 border-t border-black pt-4 text-xs font-bold uppercase tracking-widest">
              DQAF / FAIR / OPEN SOURCE
            </div>
          </article>

          <article className="flex min-h-[280px] flex-col justify-between px-4 py-10 md:px-8 md:py-14">
            <div>
              <div className="mb-6 text-5xl font-black tracking-tighter tabular-nums md:text-6xl">
                03.
              </div>
              <h3 className="mb-3 text-xl font-black uppercase tracking-tight">
                Neutralidad Estricta
              </h3>
              <p className="text-sm leading-relaxed">
                Separación absoluta entre dato crudo e interpretación. Sin
                veredictos editoriales ni colores asociados a partidos políticos.
              </p>
            </div>
            <div className="mt-8 border-t border-black pt-4 text-xs font-bold uppercase tracking-widest">
              BINARY / OBJECTIVE
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
