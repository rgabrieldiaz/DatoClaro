import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BoardView } from "@/components/boards/BoardView";
import {
  loadDeflators,
  loadEvents,
  loadGovernments,
  loadMultipleSeries,
  loadSeriesByBoard,
} from "@/lib/data-loader";
import type { BoardId } from "@/types/series";

const BOARD_CONFIG: Record<
  BoardId,
  { title: string; description: string }
> = {
  "inflacion-moneda": {
    title: "Inflación y Moneda",
    description:
      "Evolución de precios al consumidor (IPC), reservas internacionales y comparativa internacional anual.",
  },
  "actividad-empleo": {
    title: "Actividad y Empleo",
    description:
      "Crecimiento del producto real y evolución de la tasa de desocupación en serie histórica larga.",
  },
  "cuentas-publicas": {
    title: "Cuentas Públicas",
    description:
      "Resultado fiscal global y deuda pública expresados como porcentaje del PBI.",
  },
  "pobreza-ingresos": {
    title: "Pobreza e Ingresos",
    description:
      "Incidencia de la pobreza monetaria y distribución del ingreso (Coeficiente de Gini).",
  },
};

export function generateStaticParams() {
  return Object.keys(BOARD_CONFIG).map((board) => ({ board }));
}

export default async function BoardPage({
  params,
}: {
  params: Promise<{ board: string }>;
}) {
  const { board } = await params;
  if (!(board in BOARD_CONFIG)) {
    notFound();
  }

  const boardId = board as BoardId;
  const meta = BOARD_CONFIG[boardId];

  const [entries, deflators, governments, events] = await Promise.all([
    loadSeriesByBoard(boardId),
    loadDeflators(),
    loadGovernments(),
    loadEvents(),
  ]);
  const seriesList = await loadMultipleSeries(entries.map((e) => e.id));

  return (
    <Suspense
      fallback={
        <div className="h-[540px] w-full border border-black bg-white" />
      }
    >
      <BoardView
        boardId={boardId}
        boardTitle={meta.title}
        boardDescription={meta.description}
        seriesList={seriesList}
        deflators={deflators}
        governments={governments}
        events={events}
      />
    </Suspense>
  );
}
