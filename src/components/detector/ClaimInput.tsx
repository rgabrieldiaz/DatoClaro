"use client";

import { useState, type FormEvent } from "react";

const EXAMPLE_CLAIMS = [
  "La inflación mensual no baja",
  "El crecimiento del PBI y el consumo cayeron en la última década",
  "La pobreza subió respecto al año pasado",
];

export interface ClaimInputProps {
  onSubmit: (claim: string) => void;
  isLoading: boolean;
  initialValue?: string;
}

export function ClaimInput({
  onSubmit,
  isLoading,
  initialValue = "",
}: ClaimInputProps) {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (trimmed.length < 4 || isLoading) return;
    onSubmit(trimmed);
  };

  const handleChipClick = (example: string) => {
    if (isLoading) return;
    setValue(example);
    onSubmit(example);
  };

  return (
    <div className="w-full space-y-4">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col border border-black bg-white sm:flex-row sm:items-stretch"
      >
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="PEGÁ UNA FRASE, TITULAR O DATO ECONÓMICO..."
          maxLength={500}
          disabled={isLoading}
          aria-label="Frase o titular económico a analizar"
          className="w-full flex-1 bg-white px-4 py-4 text-xs font-bold uppercase tracking-wider text-black placeholder-neutral-400 focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isLoading || value.trim().length < 4}
          className="swiss-invert shrink-0 border-t border-black bg-black px-8 py-4 text-xs font-bold uppercase tracking-widest text-white disabled:cursor-not-allowed disabled:opacity-40 sm:border-l sm:border-t-0"
        >
          {isLoading ? "ANALIZANDO..." : "ANALIZAR →"}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-widest">
          EJEMPLOS:
        </span>
        {EXAMPLE_CLAIMS.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => handleChipClick(example)}
            disabled={isLoading}
            className="swiss-invert border border-black bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider disabled:opacity-50"
          >
            «{example}»
          </button>
        ))}
      </div>
    </div>
  );
}
