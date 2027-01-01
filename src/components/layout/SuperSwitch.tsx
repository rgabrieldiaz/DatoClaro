"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { parseChartState, serializeChartState } from "@/lib/url-state";
import type { SuperSwitchUnit } from "@/types/series";

interface UnitOption {
  value: SuperSwitchUnit;
  label: string;
  shortLabel: string;
  title: string;
}

const UNIT_OPTIONS: UnitOption[] = [
  {
    value: "nominal",
    label: "Nominal",
    shortLabel: "Nom.",
    title: "Valores nominales en moneda de origen",
  },
  {
    value: "constant_ipc",
    label: "Constante (IPC)",
    shortLabel: "IPC",
    title: "Valores ajustados por inflación (IPC Nacional empalmado)",
  },
  {
    value: "usd_ccl",
    label: "USD (CCL)",
    shortLabel: "USD",
    title: "Valores convertidos a dólares Contado con Liquidación",
  },
  {
    value: "pct_gdp",
    label: "% PBI",
    shortLabel: "% PBI",
    title: "Valores expresados como porcentaje del PBI nominal",
  },
];

export interface SuperSwitchProps {
  onChange?: (unit: SuperSwitchUnit) => void;
  availableUnits?: string[];
  className?: string;
}

export function SuperSwitch({
  onChange,
  availableUnits,
  className = "",
}: SuperSwitchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentState = parseChartState(searchParams);
  const activeUnit = currentState.unit;

  const handleSelect = useCallback(
    (unit: SuperSwitchUnit) => {
      const nextQuery = serializeChartState({
        ...currentState,
        unit,
      });

      const targetUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
      router.replace(targetUrl, { scroll: false });
      onChange?.(unit);
    },
    [currentState, pathname, router, onChange]
  );

  return (
    <div
      role="radiogroup"
      aria-label="Selector global de unidad de medida"
      className={`inline-flex items-center border border-[#E5E7EB] bg-[#F9F9F7] p-0.5 rounded-md ${className}`}
    >
      {UNIT_OPTIONS.map((opt) => {
        const isActive = activeUnit === opt.value;
        const isSupported =
          opt.value === "nominal" ||
          !availableUnits ||
          availableUnits.includes(opt.value);

        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            title={
              isSupported
                ? opt.title
                : `${opt.title} (no aplica a este indicador porcentual)`
            }
            onClick={() => handleSelect(opt.value)}
            className={`rounded px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors tabular-nums sm:px-3 sm:text-xs ${
              isActive
                ? "bg-[#0F766E] text-white"
                : isSupported
                  ? "text-[#4B5563] hover:bg-white hover:text-[#111827]"
                  : "text-[#9CA3AF] hover:bg-white/70"
            }`}
          >
            <span className="hidden sm:inline">{opt.label}</span>
            <span className="sm:hidden">{opt.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
