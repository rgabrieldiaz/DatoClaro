import { Suspense } from "react";
import { CompareView } from "@/components/boards/CompareView";
import {
  loadAllSeries,
  loadDeflators,
  loadGovernments,
} from "@/lib/data-loader";

export default async function ComparePage() {
  const [allSeries, deflators, governments] = await Promise.all([
    loadAllSeries(),
    loadDeflators(),
    loadGovernments(),
  ]);

  return (
    <div className="space-y-6">
      <header className="space-y-2 border-b border-[#E5E7EB] pb-5">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#0F766E]">
          Laboratorio
        </p>
        <h1 className="font-serif text-3xl font-semibold text-[#111827] sm:text-4xl">
          Comparador Día 1 a Día N
        </h1>
        <p className="max-w-2xl text-sm text-[#4B5563]">
          Trayectorias superpuestas en Base 100 desde el mes 0 de cada gestión
          presidencial, usando únicamente las series oficiales de /data.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-[460px] w-full rounded-lg border border-[#E5E7EB] bg-white" />
        }
      >
        <CompareView
          allSeries={allSeries}
          deflators={deflators}
          governments={governments}
        />
      </Suspense>
    </div>
  );
}
