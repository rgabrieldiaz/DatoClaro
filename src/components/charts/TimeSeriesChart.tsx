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
import type { HistoricalEvent } from "@/lib/data-loader";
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
  events?: HistoricalEvent[];
  showEvents?: boolean;
  structuralBreaks?: StructuralBreak[];
  highlightWindow?: HighlightWindow | null;
  height?: number;
  onChartReady?: (instance: echarts.ECharts) => void;
}

const COLORS = {
  primary: "#000000",
  secondary: "#525252",
  highlight: "#000000",
  highlightFill: "rgba(0, 0, 0, 0.12)",
  breakLine: "#000000",
  breakFill: "rgba(0, 0, 0, 0.05)",
  inkPrimary: "#000000",
  inkSecondary: "#404040",
  gridLine: "#D4D4D4",
  govBandEven: "rgba(0, 0, 0, 0.025)",
  govBandOdd: "rgba(0, 0, 0, 0.06)",
};

const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";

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
  events = [],
  showEvents = false,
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
              name: gov.label.toUpperCase(),
              xAxis: start,
              itemStyle: {
                color: idx % 2 === 0 ? COLORS.govBandEven : COLORS.govBandOdd,
              },
              label: {
                show: true,
                position: "insideTop",
                distance: 8,
                color: COLORS.inkSecondary,
                fontFamily: MONO_FONT,
                fontSize: 9,
                fontWeight: 700,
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
            name: brk.label.toUpperCase(),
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
              fontFamily: MONO_FONT,
              fontSize: 9,
              fontWeight: 700,
            },
          },
          { xAxis: brk.end_date },
        ]);
      }
    }

    if (highlightWindow) {
      markAreaData.push([
        {
          name: (highlightWindow.label ?? "VENTANA CITADA").toUpperCase(),
          xAxis: highlightWindow.startDate,
          itemStyle: {
            color: COLORS.highlightFill,
            borderColor: COLORS.highlight,
            borderWidth: 1.5,
          },
          label: {
            show: true,
            position: "insideTop",
            distance: 24,
            color: COLORS.highlight,
            fontFamily: MONO_FONT,
            fontSize: 10,
            fontWeight: 700,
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
            formatter: brk.label.toUpperCase(),
            position: "insideEndTop",
            color: COLORS.breakLine,
            fontFamily: MONO_FONT,
            fontSize: 9,
          },
        }));

    if (showEvents && minDate && maxDate && events.length > 0) {
      for (const evt of events) {
        if (evt.date >= minDate && evt.date <= maxDate) {
          markLineData.push({
            xAxis: evt.date,
            name: evt.title,
            lineStyle: {
              color: "#737373",
              type: "dotted",
              width: 1,
            },
            label: {
              show: false,
            },
          });
        }
      }
    }

    const seriesList: LineSeriesOption[] = [
      {
        name: title.toUpperCase(),
        type: "line",
        data: primaryData,
        showSymbol: observations.length <= 24,
        symbol: "rect",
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
        name: ov.label.toUpperCase(),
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
      animationDuration: 250,
      grid: {
        top: overlays.length > 0 ? 48 : 34,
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
                color: COLORS.inkPrimary,
                fontFamily: MONO_FONT,
                fontSize: 10,
                fontWeight: 700,
              },
            }
          : undefined,
      tooltip: {
        trigger: "axis",
        backgroundColor: "#000000",
        borderColor: "#000000",
        borderWidth: 1,
        extraCssText: "border-radius:0;box-shadow:none;",
        textStyle: {
          color: "#FFFFFF",
          fontFamily: MONO_FONT,
          fontSize: 11,
        },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [params];
          if (items.length === 0) return "";
          const first = items[0] as { axisValueLabel?: string };
          const rows = items
            .map((raw) => {
              const item = raw as {
                seriesName?: string;
                value?: [string, number];
              };
              const val = item.value?.[1];
              const formatted =
                typeof val === "number" ? formatNumber(val) : "—";
              return `<div style="display:flex;justify-content:space-between;gap:16px;margin-top:4px;">
                <span>${item.seriesName ?? ""}</span>
                <strong style="font-variant-numeric:tabular-nums;">${formatted}</strong>
              </div>`;
            })
            .join("");

          return `<div style="min-width:170px;">
            <div style="font-size:10px;opacity:0.75;margin-bottom:4px;text-transform:uppercase;">
              ${first.axisValueLabel ?? ""} · ${unitLabel}
            </div>
            ${rows}
          </div>`;
        },
      },
      xAxis: {
        type: "time",
        axisLine: { lineStyle: { color: "#000000", width: 1 } },
        axisTick: { lineStyle: { color: "#000000" } },
        axisLabel: {
          color: COLORS.inkPrimary,
          fontFamily: MONO_FONT,
          fontSize: 10,
          fontWeight: 600,
        },
        splitLine: { show: false },
      },
      yAxis: {
        type: "value",
        name: unitLabel.toUpperCase(),
        nameTextStyle: {
          color: COLORS.inkPrimary,
          fontFamily: MONO_FONT,
          fontSize: 10,
          fontWeight: 700,
          align: "left",
          padding: [0, 0, 6, 0],
        },
        axisLine: { show: true, lineStyle: { color: "#000000", width: 1 } },
        axisLabel: {
          color: COLORS.inkPrimary,
          fontFamily: MONO_FONT,
          fontSize: 10,
          fontWeight: 600,
          formatter: (val: number) => formatNumber(val),
        },
        splitLine: {
          lineStyle: {
            color: COLORS.gridLine,
            type: "solid",
            width: 0.75,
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
          height: 20,
          bottom: 8,
          borderColor: "#000000",
          fillerColor: "rgba(0, 0, 0, 0.14)",
          handleStyle: { color: "#000000", borderColor: "#000000" },
          textStyle: {
            color: COLORS.inkPrimary,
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
    events,
    showEvents,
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
      className="w-full border border-black bg-white"
      role="img"
      aria-label={`Gráfico de serie temporal: ${title} (${unitLabel})`}
    />
  );
}
