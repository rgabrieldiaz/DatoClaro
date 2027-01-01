"use client";

import { useEffect, useMemo, useRef } from "react";
import * as echarts from "echarts/core";
import { LineChart, type LineSeriesOption } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent,
  type GridComponentOption,
  type LegendComponentOption,
  type MarkLineComponentOption,
  type TooltipComponentOption,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { buildDayOneComparison } from "@/lib/transforms";
import type { GovernmentPeriod, Observation } from "@/types/series";

echarts.use([
  LineChart,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent,
  CanvasRenderer,
]);

type ECOption = echarts.ComposeOption<
  | LineSeriesOption
  | GridComponentOption
  | LegendComponentOption
  | MarkLineComponentOption
  | TooltipComponentOption
>;

export interface DayOneComparatorProps {
  title: string;
  observations: Observation[];
  governments: GovernmentPeriod[];
  maxMonths?: number;
  height?: number;
  onChartReady?: (instance: echarts.ECharts) => void;
}

// Paleta neutra editorial sin asociación partidaria
const SERIES_COLORS = [
  "#0F766E",
  "#475569",
  "#9A3412",
  "#111827",
  "#64748B",
  "#334155",
];

const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";
const SANS_FONT = "'Inter', ui-sans-serif, system-ui, sans-serif";

export function DayOneComparator({
  title,
  observations,
  governments,
  maxMonths = 48,
  height = 420,
  onChartReady,
}: DayOneComparatorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  const trajectories = useMemo(
    () => buildDayOneComparison(observations, governments, maxMonths),
    [observations, governments, maxMonths]
  );

  const option = useMemo<ECOption>(() => {
    const series: LineSeriesOption[] = trajectories.map((traj, idx) => {
      const color = SERIES_COLORS[idx % SERIES_COLORS.length];
      return {
        name: traj.label,
        type: "line",
        data: traj.points.map((p) => [p.monthIndex, p.indexedValue]),
        showSymbol: traj.points.length <= 12,
        symbolSize: 5,
        smooth: false,
        lineStyle: {
          color,
          width: idx === trajectories.length - 1 ? 2.5 : 1.75,
          type: idx % 2 === 1 ? "dashed" : "solid",
        },
        itemStyle: { color },
        markLine:
          idx === 0
            ? {
                silent: true,
                symbol: ["none", "none"],
                lineStyle: { color: "#9CA3AF", type: "dotted", width: 1 },
                data: [{ yAxis: 100, name: "Base 100" }],
              }
            : undefined,
      };
    });

    return {
      backgroundColor: "#FFFFFF",
      animationDuration: 300,
      grid: { top: 56, right: 20, bottom: 48, left: 60 },
      legend: {
        top: 8,
        left: 0,
        type: "scroll",
        textStyle: {
          color: "#4B5563",
          fontFamily: SANS_FONT,
          fontSize: 11,
        },
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#FFFFFF",
        borderColor: "#E5E7EB",
        borderWidth: 1,
        textStyle: { color: "#111827", fontFamily: SANS_FONT, fontSize: 12 },
        valueFormatter: (val) =>
          typeof val === "number"
            ? new Intl.NumberFormat("es-AR", {
                maximumFractionDigits: 2,
              }).format(val)
            : String(val),
      },
      xAxis: {
        type: "value",
        name: "Meses desde inicio de gestión",
        nameLocation: "middle",
        nameGap: 28,
        min: 0,
        max: maxMonths,
        axisLine: { lineStyle: { color: "#E5E7EB" } },
        axisLabel: {
          color: "#4B5563",
          fontFamily: MONO_FONT,
          fontSize: 11,
          formatter: (val: number) => `M${val}`,
        },
        splitLine: { show: false },
      },
      yAxis: {
        type: "value",
        name: "Base 100 (mes 0)",
        nameTextStyle: {
          color: "#4B5563",
          fontFamily: SANS_FONT,
          fontSize: 11,
          align: "left",
        },
        axisLabel: {
          color: "#4B5563",
          fontFamily: MONO_FONT,
          fontSize: 11,
        },
        splitLine: { lineStyle: { color: "#E5E7EB", type: "dashed" } },
      },
      series,
    };
  }, [trajectories, maxMonths]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, { renderer: "canvas" });
    chartRef.current = chart;
    onChartReady?.(chart);

    const observer = new ResizeObserver(() => {
      chart.resize();
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, [onChartReady]);

  useEffect(() => {
    if (!chartRef.current) return;
    chartRef.current.setOption(option, { notMerge: true });
  }, [option]);

  if (trajectories.length === 0) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-lg border border-[#E5E7EB] bg-[#F9F9F7] px-6 text-center text-sm text-[#4B5563]">
        No hay suficientes observaciones comparables entre gestiones para esta serie.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full rounded-lg border border-[#E5E7EB] bg-white"
      role="img"
      aria-label={`Comparador Día 1 a Día N en Base 100: ${title}`}
    />
  );
}
