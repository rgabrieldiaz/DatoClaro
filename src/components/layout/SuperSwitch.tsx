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
    label: "NOMINAL",
    shortLabel: "NOM",
    title: "Valores nominales en moneda de origen",
  },
  {
    value: "constant_ipc",
    label: "IPC",
    shortLabel: "IPC",
    title: "Valores ajustados por inflación (IPC Nacional empalmado)",
  },
  {
    value: "usd_ccl",
    label: "USD",
    shortLabel: "USD",
    title: "Valores convertidos a dólares Contado con Liquidación",
  },
  {
    value: "pct_gdp",
    label: "% PBI",
    shortLabel: "%PBI",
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
      className={`flex h-full items-stretch ${className}`}
    >
      {UNIT_OPTIONS.map((opt, idx) => {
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
            className={`swiss-invert flex-1 px-3 py-2 text-[11px] font-bold uppercase tracking-widest tabular-nums ${
              idx < UNIT_OPTIONS.length - 1 ? "border-r border-black" : ""
            } ${
              isActive
                ? "bg-black text-white"
                : isSupported
                  ? "bg-white text-black"
                  : "bg-white text-neutral-400"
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
