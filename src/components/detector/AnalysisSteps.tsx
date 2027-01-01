"use client";

import { useEffect, useState } from "react";

const STEPS = [
  "DETECTANDO VARIABLE Y PERÍODO CITADO...",
  "CONSULTANDO SERIE HISTÓRICA EN /DATA...",
  "VERIFICANDO AJUSTES, RUPTURAS Y CONTEXTO...",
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
      className="w-full border border-black bg-white p-5"
      role="status"
      aria-live="polite"
    >
      <p className="mb-3 text-[11px] font-bold uppercase tracking-widest">
        PROCESANDO CONSULTA
      </p>
      <ul className="space-y-2.5">
        {STEPS.map((label, idx) => {
          const isDone = idx < activeIndex;
          const isCurrent = idx === activeIndex;

          return (
            <li
              key={label}
              className={`flex items-center gap-3 font-mono text-xs font-bold uppercase tracking-wider ${
                isDone || isCurrent ? "text-black" : "text-neutral-400"
              }`}
            >
              <span
                className={`inline-flex h-5 w-5 shrink-0 items-center justify-center border border-black text-[10px] ${
                  isDone ? "bg-black text-white" : "bg-white text-black"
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
