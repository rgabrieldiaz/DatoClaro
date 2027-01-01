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
    <div>
      <header className="grid grid-cols-1 border-b border-black md:grid-cols-12">
        <div className="border-b border-black px-4 py-6 md:col-span-3 md:border-b-0 md:border-r md:px-6">
          <span className="text-xs font-bold uppercase tracking-widest">
            03 / LABORATORIO
          </span>
        </div>
        <div className="px-4 py-8 md:col-span-9 md:px-6">
          <h1 className="text-4xl font-black uppercase leading-[0.9] tracking-[-0.04em] sm:text-5xl">
            Comparador Día 1 a Día N
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed">
            Trayectorias superpuestas en Base 100 desde el mes 0 de cada gestión
            presidencial.
          </p>
        </div>
      </header>

      <Suspense fallback={<div className="h-[460px] w-full bg-white" />}>
        <CompareView
          allSeries={allSeries}
          deflators={deflators}
          governments={governments}
        />
      </Suspense>
    </div>
  );
}
