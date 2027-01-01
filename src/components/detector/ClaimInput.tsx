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
    <div className="w-full max-w-3xl space-y-4">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 rounded-lg border border-[#E5E7EB] bg-white p-2 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Pegá una frase, un titular o un dato que quieras poner en contexto..."
          maxLength={500}
          disabled={isLoading}
          aria-label="Frase o titular económico a analizar"
          className="w-full flex-1 bg-transparent px-3 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isLoading || value.trim().length < 4}
          className="shrink-0 rounded-md bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0d645d] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? "Analizando..." : "Analizar"}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#4B5563]">
          Probar con:
        </span>
        {EXAMPLE_CLAIMS.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => handleChipClick(example)}
            disabled={isLoading}
            className="rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs text-[#4B5563] transition hover:border-[#0F766E]/40 hover:text-[#111827] disabled:opacity-50"
          >
            «{example}»
          </button>
        ))}
      </div>
    </div>
  );
}
