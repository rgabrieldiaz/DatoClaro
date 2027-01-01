"use client";

import { useEffect, useState } from "react";

const STEPS = [
  "Detectando variable y período citado...",
  "Consultando serie histórica oficial en el repositorio...",
  "Verificando ajustes, rupturas y contexto comparable...",
];

export function AnalysisSteps() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setActiveIndex(1), 650);
    const t2 = setTimeout(() => setActiveIndex(2), 1350);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div
      className="w-full max-w-2xl rounded-lg border border-[#E5E7EB] bg-white p-5"
      role="status"
      aria-live="polite"
    >
      <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
        Procesando consulta
      </p>
      <ul className="space-y-2.5">
        {STEPS.map((label, idx) => {
          const isDone = idx < activeIndex;
          const isCurrent = idx === activeIndex;

          return (
            <li
              key={label}
              className={`flex items-center gap-3 font-mono text-xs transition-opacity ${
                isDone
                  ? "text-[#0F766E]"
                  : isCurrent
                    ? "text-[#111827]"
                    : "text-[#9CA3AF]"
              }`}
            >
              <span
                className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                  isDone
                    ? "border-[#0F766E] bg-[#0F766E] text-white"
                    : isCurrent
                      ? "border-[#0F766E] text-[#0F766E]"
                      : "border-[#E5E7EB]"
                }`}
              >
                {isDone ? "✓" : idx + 1}
              </span>
              <span>{label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
