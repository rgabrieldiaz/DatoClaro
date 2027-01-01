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

const SERIES_COLORS = [
  "#000000",
  "#404040",
  "#737373",
  "#171717",
  "#525252",
  "#262626",
];

const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";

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
        name: traj.label.toUpperCase(),
        type: "line",
        data: traj.points.map((p) => [p.monthIndex, p.indexedValue]),
        showSymbol: traj.points.length <= 12,
        symbol: "rect",
        symbolSize: 5,
        smooth: false,
        lineStyle: {
          color,
          width: idx === trajectories.length - 1 ? 2.5 : 1.5,
          type: idx % 2 === 1 ? "dashed" : "solid",
        },
        itemStyle: { color },
        markLine:
          idx === 0
            ? {
                silent: true,
                symbol: ["none", "none"],
                lineStyle: { color: "#000000", type: "dotted", width: 1 },
                data: [{ yAxis: 100, name: "BASE 100" }],
              }
            : undefined,
      };
    });

    return {
      backgroundColor: "#FFFFFF",
      animationDuration: 250,
      grid: { top: 56, right: 20, bottom: 48, left: 60 },
      legend: {
        top: 8,
        left: 0,
        type: "scroll",
        textStyle: {
          color: "#000000",
          fontFamily: MONO_FONT,
          fontSize: 10,
          fontWeight: 700,
        },
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#000000",
        borderColor: "#000000",
        borderWidth: 1,
        extraCssText: "border-radius:0;box-shadow:none;",
        textStyle: { color: "#FFFFFF", fontFamily: MONO_FONT, fontSize: 11 },
        valueFormatter: (val) =>
          typeof val === "number"
            ? new Intl.NumberFormat("es-AR", {
                maximumFractionDigits: 2,
              }).format(val)
            : String(val),
      },
      xAxis: {
        type: "value",
        name: "MESES DESDE INICIO DE GESTIÓN",
        nameLocation: "middle",
        nameGap: 28,
        nameTextStyle: {
          color: "#000000",
          fontFamily: MONO_FONT,
          fontSize: 10,
          fontWeight: 700,
        },
        min: 0,
        max: maxMonths,
        axisLine: { lineStyle: { color: "#000000" } },
        axisLabel: {
          color: "#000000",
          fontFamily: MONO_FONT,
          fontSize: 10,
          fontWeight: 600,
          formatter: (val: number) => `M${val}`,
        },
        splitLine: { show: false },
      },
      yAxis: {
        type: "value",
        name: "BASE 100 (MES 0)",
        nameTextStyle: {
          color: "#000000",
          fontFamily: MONO_FONT,
          fontSize: 10,
          fontWeight: 700,
          align: "left",
        },
        axisLine: { show: true, lineStyle: { color: "#000000" } },
        axisLabel: {
          color: "#000000",
          fontFamily: MONO_FONT,
          fontSize: 10,
          fontWeight: 600,
        },
        splitLine: { lineStyle: { color: "#D4D4D4", type: "solid" } },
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
      <div className="flex h-[260px] items-center justify-center border border-black bg-white px-6 text-center text-xs font-bold uppercase tracking-widest">
        SIN OBSERVACIONES COMPARABLES ENTRE GESTIONES.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full border border-black bg-white"
      role="img"
      aria-label={`Comparador Día 1 a Día N en Base 100: ${title}`}
    />
  );
}
