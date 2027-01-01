import { Suspense } from "react";
import { notFound } from "next/navigation";
import { EmbedChartClient } from "@/components/embed/EmbedChartClient";
import {
  loadCatalog,
  loadDeflators,
  loadGovernments,
  loadSeries,
} from "@/lib/data-loader";

export async function generateStaticParams() {
  const catalog = await loadCatalog();
  return catalog.series.map((s) => ({ seriesId: s.id }));
}

export default async function EmbedSeriesPage({
  params,
}: {
  params: Promise<{ seriesId: string }>;
}) {
  const { seriesId } = await params;
  const [series, deflators, governments] = await Promise.all([
    loadSeries(seriesId),
    loadDeflators(),
    loadGovernments(),
  ]);

  if (!series) {
    notFound();
  }

  return (
    <Suspense
      fallback={<div className="h-[440px] w-full border border-black bg-white" />}
    >
      <EmbedChartClient
        series={series}
        deflators={deflators}
        governments={governments}
      />
    </Suspense>
  );
}
