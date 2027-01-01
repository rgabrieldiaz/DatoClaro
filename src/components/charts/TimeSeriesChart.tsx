"use client";

import { useEffect, useMemo, useRef } from "react";
import * as echarts from "echarts/core";
import { LineChart, type LineSeriesOption } from "echarts/charts";
import {
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  TooltipComponent,
  type DataZoomComponentOption,
  type GridComponentOption,
  type LegendComponentOption,
  type MarkAreaComponentOption,
  type MarkLineComponentOption,
  type TooltipComponentOption,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type {
  GovernmentPeriod,
  Observation,
  StructuralBreak,
} from "@/types/series";

echarts.use([
  LineChart,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent,
  MarkAreaComponent,
  MarkLineComponent,
  CanvasRenderer,
]);

type ECOption = echarts.ComposeOption<
  | LineSeriesOption
  | TooltipComponentOption
  | GridComponentOption
  | LegendComponentOption
  | DataZoomComponentOption
  | MarkAreaComponentOption
  | MarkLineComponentOption
>;

export interface OverlaySeries {
  id: string;
  label: string;
  observations: Observation[];
}

export interface HighlightWindow {
  startDate: string;
  endDate: string;
  label?: string;
}

export interface TimeSeriesChartProps {
  title: string;
  unitLabel: string;
  observations: Observation[];
  overlays?: OverlaySeries[];
  governments?: GovernmentPeriod[];
  showGovernments?: boolean;
  structuralBreaks?: StructuralBreak[];
  highlightWindow?: HighlightWindow | null;
  height?: number;
  onChartReady?: (instance: echarts.ECharts) => void;
}

const COLORS = {
  primary: "#0F766E",
  secondary: "#64748B",
  highlight: "#C2410C",
  highlightFill: "rgba(194, 65, 12, 0.14)",
  breakLine: "#9A3412",
  breakFill: "rgba(154, 52, 18, 0.06)",
  inkPrimary: "#111827",
  inkSecondary: "#4B5563",
  gridLine: "#E5E7EB",
  govBandEven: "rgba(17, 24, 39, 0.03)",
  govBandOdd: "rgba(17, 24, 39, 0.065)",
};

const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";
const SANS_FONT = "'Inter', ui-sans-serif, system-ui, sans-serif";

function formatNumber(val: number): string {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 2,
  }).format(val);
}

export function TimeSeriesChart({
  title,
  unitLabel,
  observations,
  overlays = [],
  governments = [],
  showGovernments = false,
  structuralBreaks = [],
  highlightWindow = null,
  height = 420,
  onChartReady,
}: TimeSeriesChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  const option = useMemo<ECOption>(() => {
    const primaryData = observations.map((o) => [o.date, o.value]);
    const minDate = observations[0]?.date;
    const maxDate = observations[observations.length - 1]?.date;

    const markAreaData: NonNullable<MarkAreaComponentOption["data"]> = [];

    if (showGovernments && minDate && maxDate) {
      governments.forEach((gov, idx) => {
        const start = gov.start_date < minDate ? minDate : gov.start_date;
        const end =
          !gov.end_date || gov.end_date > maxDate ? maxDate : gov.end_date;

        if (start <= end) {
          markAreaData.push([
            {
              name: gov.label,
              xAxis: start,
              itemStyle: {
                color: idx % 2 === 0 ? COLORS.govBandEven : COLORS.govBandOdd,
              },
              label: {
                show: true,
                position: "insideTop",
                distance: 6,
                color: COLORS.inkSecondary,
                fontFamily: SANS_FONT,
                fontSize: 10,
                fontWeight: 500,
              },
            },
            { xAxis: end },
          ]);
        }
      });
    }

    for (const brk of structuralBreaks) {
      if (brk.end_date) {
        markAreaData.push([
          {
            name: brk.label,
            xAxis: brk.date,
            itemStyle: {
              color: COLORS.breakFill,
              borderColor: COLORS.breakLine,
              borderWidth: 1,
              borderType: "dashed",
            },
            label: {
              show: true,
              position: "insideBottom",
              distance: 8,
              color: COLORS.breakLine,
              fontFamily: SANS_FONT,
              fontSize: 10,
            },
          },
          { xAxis: brk.end_date },
        ]);
      }
    }

    if (highlightWindow) {
      markAreaData.push([
        {
          name: highlightWindow.label ?? "Ventana citada",
          xAxis: highlightWindow.startDate,
          itemStyle: {
            color: COLORS.highlightFill,
            borderColor: COLORS.highlight,
            borderWidth: 1.5,
          },
          label: {
            show: true,
            position: "insideTop",
            distance: 22,
            color: COLORS.highlight,
            fontFamily: SANS_FONT,
            fontSize: 11,
            fontWeight: 600,
          },
        },
        { xAxis: highlightWindow.endDate },
      ]);
    }

    const markLineData: NonNullable<MarkLineComponentOption["data"]> =
      structuralBreaks
        .filter((brk) => !brk.end_date)
        .map((brk) => ({
          xAxis: brk.date,
          name: brk.label,
          lineStyle: {
            color: COLORS.breakLine,
            type: "dashed",
            width: 1.5,
          },
          label: {
            show: true,
            formatter: brk.label,
            position: "insideEndTop",
            color: COLORS.breakLine,
            fontFamily: SANS_FONT,
            fontSize: 10,
          },
        }));

    const seriesList: LineSeriesOption[] = [
      {
        name: title,
        type: "line",
        data: primaryData,
        showSymbol: observations.length <= 24,
        symbolSize: 5,
        smooth: false,
        lineStyle: {
          color: COLORS.primary,
          width: 2.25,
        },
        itemStyle: {
          color: COLORS.primary,
        },
        markArea:
          markAreaData.length > 0
            ? { silent: true, data: markAreaData }
            : undefined,
        markLine:
          markLineData.length > 0
            ? { silent: true, symbol: ["none", "none"], data: markLineData }
            : undefined,
      },
      ...overlays.map<LineSeriesOption>((ov) => ({
        name: ov.label,
        type: "line",
        data: ov.observations.map((o) => [o.date, o.value]),
        showSymbol: false,
        smooth: false,
        lineStyle: {
          color: COLORS.secondary,
          width: 1.75,
          type: "dashed",
        },
        itemStyle: {
          color: COLORS.secondary,
        },
      })),
    ];

    return {
      backgroundColor: "#FFFFFF",
      animationDuration: 350,
      grid: {
        top: overlays.length > 0 ? 48 : 32,
        right: 20,
        bottom: 56,
        left: 64,
        containLabel: false,
      },
      legend:
        overlays.length > 0
          ? {
              top: 6,
              left: 0,
              textStyle: {
                color: COLORS.inkSecondary,
                fontFamily: SANS_FONT,
                fontSize: 12,
              },
            }
          : undefined,
      tooltip: {
        trigger: "axis",
        backgroundColor: "#FFFFFF",
        borderColor: COLORS.gridLine,
        borderWidth: 1,
        textStyle: {
          color: COLORS.inkPrimary,
          fontFamily: SANS_FONT,
          fontSize: 12,
        },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [params];
          if (items.length === 0) return "";
          const first = items[0] as { axisValueLabel?: string };
          const rows = items
            .map((raw) => {
              const item = raw as {
                marker?: string;
                seriesName?: string;
                value?: [string, number];
              };
              const val = item.value?.[1];
              const formatted =
                typeof val === "number" ? formatNumber(val) : "—";
              return `<div style="display:flex;justify-content:space-between;gap:16px;margin-top:4px;">
                <span>${item.marker ?? ""}${item.seriesName ?? ""}</span>
                <strong style="font-family:${MONO_FONT};font-variant-numeric:tabular-nums;">${formatted}</strong>
              </div>`;
            })
            .join("");

          return `<div style="min-width:170px;">
            <div style="font-family:${MONO_FONT};font-size:11px;color:${COLORS.inkSecondary};margin-bottom:4px;">
              ${first.axisValueLabel ?? ""} · ${unitLabel}
            </div>
            ${rows}
          </div>`;
        },
      },
      xAxis: {
        type: "time",
        axisLine: { lineStyle: { color: COLORS.gridLine } },
        axisTick: { lineStyle: { color: COLORS.gridLine } },
        axisLabel: {
          color: COLORS.inkSecondary,
          fontFamily: MONO_FONT,
          fontSize: 11,
        },
        splitLine: { show: false },
      },
      yAxis: {
        type: "value",
        name: unitLabel,
        nameTextStyle: {
          color: COLORS.inkSecondary,
          fontFamily: SANS_FONT,
          fontSize: 11,
          align: "left",
          padding: [0, 0, 4, 0],
        },
        axisLabel: {
          color: COLORS.inkSecondary,
          fontFamily: MONO_FONT,
          fontSize: 11,
          formatter: (val: number) => formatNumber(val),
        },
        splitLine: {
          lineStyle: {
            color: COLORS.gridLine,
            type: "dashed",
          },
        },
      },
      dataZoom: [
        {
          type: "inside",
          throttle: 50,
        },
        {
          type: "slider",
          height: 22,
          bottom: 8,
          borderColor: COLORS.gridLine,
          fillerColor: "rgba(15, 118, 110, 0.12)",
          handleStyle: { color: COLORS.primary },
          textStyle: {
            color: COLORS.inkSecondary,
            fontFamily: MONO_FONT,
            fontSize: 10,
          },
        },
      ],
      series: seriesList,
    };
  }, [
    title,
    unitLabel,
    observations,
    overlays,
    governments,
    showGovernments,
    structuralBreaks,
    highlightWindow,
  ]);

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

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full rounded-lg border border-[#E5E7EB] bg-white"
      role="img"
      aria-label={`Gráfico de serie temporal: ${title} (${unitLabel})`}
    />
  );
}
