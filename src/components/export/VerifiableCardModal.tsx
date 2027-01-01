"use client";

import { useCallback, useEffect, useState } from "react";
import type * as echarts from "echarts/core";
import QRCode from "qrcode";
import { BRAND_CONFIG } from "@/config/brand";
import type { RigorTier } from "@/types/series";

export type CardFormat = "16:9" | "1:1";

export interface VerifiableCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  chartInstance: echarts.ECharts | null;
  title: string;
  unitLabel: string;
  tier: RigorTier;
  institution: string;
  lastUpdated: string;
  shareUrl: string;
  radiografiaSummary?: string;
  blindSpot?: string;
  latestKpi?: {
    value: string;
    date: string;
  };
}

const DIMENSIONS: Record<CardFormat, { width: number; height: number }> = {
  "16:9": { width: 1200, height: 675 },
  "1:1": { width: 1080, height: 1080 },
};

const COLORS = {
  paper: "#F9F9F7",
  surface: "#FFFFFF",
  border: "#E5E7EB",
  inkPrimary: "#111827",
  inkSecondary: "#4B5563",
  teal: "#0F766E",
  tealSoft: "rgba(15, 118, 110, 0.10)",
  amber: "#C2410C",
  amberSoft: "rgba(194, 65, 12, 0.10)",
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bgColor: string,
  textColor: string
): number {
  ctx.font = "600 13px 'Inter', system-ui, sans-serif";
  const textWidth = ctx.measureText(text).width;
  const padX = 12;
  const pillW = textWidth + padX * 2;
  const pillH = 26;

  drawRoundedRect(ctx, x, y, pillW, pillH, 6);
  ctx.fillStyle = bgColor;
  ctx.fill();

  ctx.fillStyle = textColor;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + padX, y + pillH / 2 + 0.5);

  return pillW;
}

export function VerifiableCardModal({
  isOpen,
  onClose,
  chartInstance,
  title,
  unitLabel,
  tier,
  institution,
  lastUpdated,
  shareUrl,
  radiografiaSummary,
  blindSpot,
  latestKpi,
}: VerifiableCardModalProps) {
  const [format, setFormat] = useState<CardFormat>("16:9");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const generateCard = useCallback(async () => {
    if (!chartInstance) return;
    setIsGenerating(true);

    try {
      const { width, height } = DIMENSIONS[format];
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(0, 0, width, height);

      const pad = format === "16:9" ? 36 : 44;
      const innerW = width - pad * 2;
      const innerH = height - pad * 2;

      drawRoundedRect(ctx, pad, pad, innerW, innerH, 10);
      ctx.fillStyle = COLORS.surface;
      ctx.fill();
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const contentX = pad + 32;
      const contentW = innerW - 64;
      let cursorY = pad + 30;

      ctx.fillStyle = COLORS.teal;
      ctx.font = "700 13px 'JetBrains Mono', monospace";
      ctx.textBaseline = "top";
      ctx.fillText(
        `${BRAND_CONFIG.name.toUpperCase()} · ${BRAND_CONFIG.shortLabel}`,
        contentX,
        cursorY
      );

      const tierLabel = `Nivel ${tier} · ${institution}`;
      ctx.font = "600 13px 'Inter', system-ui, sans-serif";
      const approxPillW = ctx.measureText(tierLabel).width + 24;
      drawPill(
        ctx,
        tierLabel,
        contentX + contentW - approxPillW,
        cursorY - 4,
        COLORS.tealSoft,
        COLORS.teal
      );

      cursorY += 26;

      ctx.fillStyle = COLORS.inkPrimary;
      ctx.font =
        format === "16:9"
          ? "600 28px 'Newsreader', Georgia, serif"
          : "600 32px 'Newsreader', Georgia, serif";
      ctx.fillText(title, contentX, cursorY, contentW);
      cursorY += format === "16:9" ? 40 : 46;

      drawPill(
        ctx,
        unitLabel,
        contentX,
        cursorY,
        "#F3F4F6",
        COLORS.inkSecondary
      );

      if (format === "1:1" && latestKpi) {
        cursorY += 44;
        ctx.fillStyle = COLORS.inkPrimary;
        ctx.font = "700 44px 'JetBrains Mono', monospace";
        ctx.fillText(latestKpi.value, contentX, cursorY);

        ctx.fillStyle = COLORS.inkSecondary;
        ctx.font = "400 14px 'Inter', system-ui, sans-serif";
        ctx.fillText(
          `Último dato oficial (${latestKpi.date})`,
          contentX,
          cursorY + 52
        );
        cursorY += 74;
      } else {
        cursorY += 36;
      }

      if (radiografiaSummary) {
        drawRoundedRect(ctx, contentX, cursorY, contentW, 34, 6);
        ctx.fillStyle = COLORS.amberSoft;
        ctx.fill();

        ctx.fillStyle = COLORS.amber;
        ctx.font = "600 13px 'Inter', system-ui, sans-serif";
        ctx.textBaseline = "middle";
        ctx.fillText(radiografiaSummary, contentX + 14, cursorY + 17);
        ctx.textBaseline = "top";
        cursorY += 46;
      }

      const footerH = format === "16:9" ? 84 : 124;
      const chartBoxH = pad + innerH - footerH - cursorY - 16;

      const chartDataUrl = chartInstance.getDataURL({
        type: "png",
        pixelRatio: 2,
        backgroundColor: "#FFFFFF",
      });
      const chartImg = await loadImage(chartDataUrl);

      const scale = Math.min(
        contentW / chartImg.width,
        chartBoxH / chartImg.height
      );
      const drawW = chartImg.width * scale;
      const drawH = chartImg.height * scale;
      const drawX = contentX + (contentW - drawW) / 2;
      const drawY = cursorY + (chartBoxH - drawH) / 2;

      ctx.drawImage(chartImg, drawX, drawY, drawW, drawH);

      const footerY = pad + innerH - footerH;
      ctx.beginPath();
      ctx.moveTo(contentX, footerY);
      ctx.lineTo(contentX + contentW, footerY);
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      const qrSize = format === "16:9" ? 64 : 84;
      const qrDataUrl = await QRCode.toDataURL(shareUrl, {
        width: qrSize * 2,
        margin: 1,
        color: { dark: COLORS.inkPrimary, light: "#FFFFFF" },
      });
      const qrImg = await loadImage(qrDataUrl);

      const qrX = contentX + contentW - qrSize;
      const qrY = footerY + (footerH - qrSize) / 2;
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      const metaMaxW = contentW - qrSize - 24;
      const cleanDate = lastUpdated.slice(0, 10);

      ctx.fillStyle = COLORS.inkPrimary;
      ctx.font = "600 13px 'Inter', system-ui, sans-serif";
      ctx.textBaseline = "top";
      ctx.fillText(
        `Fuente: ${institution} · Actualizado: ${cleanDate} · Licencia ${BRAND_CONFIG.license}`,
        contentX,
        footerY + 18,
        metaMaxW
      );

      ctx.fillStyle = COLORS.teal;
      ctx.font = "500 12px 'JetBrains Mono', monospace";
      const displayUrl = shareUrl.replace(/^https?:\/\//, "");
      ctx.fillText(
        `Verificar interactivo: ${displayUrl}`,
        contentX,
        footerY + 42,
        metaMaxW
      );

      if (format === "1:1" && blindSpot) {
        ctx.fillStyle = COLORS.inkSecondary;
        ctx.font = "400 12px 'Inter', system-ui, sans-serif";
        ctx.fillText(
          `Nota metodológica: ${blindSpot}`,
          contentX,
          footerY + 72,
          metaMaxW
        );
      }

      setPreviewUrl(canvas.toDataURL("image/png"));
    } finally {
      setIsGenerating(false);
    }
  }, [
    chartInstance,
    format,
    title,
    unitLabel,
    tier,
    institution,
    lastUpdated,
    shareUrl,
    radiografiaSummary,
    blindSpot,
    latestKpi,
  ]);

  useEffect(() => {
    if (isOpen) {
      void generateCard();
    }
  }, [isOpen, generateCard]);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (!previewUrl) return;
    const slug = title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const link = document.createElement("a");
    link.download = `dato-claro-${slug}-${format.replace(":", "x")}.png`;
    link.href = previewUrl;
    link.click();
  };

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Exportar Tarjeta Verificable"
    >
      <div className="w-full max-w-3xl rounded-xl border border-[#E5E7EB] bg-[#F9F9F7] p-6">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#111827]">
              Descargar Tarjeta Verificable
            </h2>
            <p className="text-xs text-[#4B5563]">
              Imagen PNG con fuente primaria, nivel de rigor y código QR al estado interactivo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2.5 py-1 text-sm text-[#4B5563] hover:bg-white hover:text-[#111827]"
          >
            Cerrar
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2">
          {(["16:9", "1:1"] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setFormat(opt)}
              className={`rounded-md border px-3 py-1.5 font-mono text-xs font-medium transition ${
                format === opt
                  ? "border-[#0F766E] bg-[#0F766E] text-white"
                  : "border-[#E5E7EB] bg-white text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              {opt === "16:9"
                ? "16:9 (X / LinkedIn / Web)"
                : "1:1 (Instagram / WhatsApp)"}
            </button>
          ))}
        </div>

        <div className="mt-4 flex min-h-[280px] items-center justify-center rounded-lg border border-[#E5E7EB] bg-white p-3">
          {isGenerating || !previewUrl ? (
            <span className="font-mono text-xs text-[#4B5563]">
              Generando tarjeta en alta resolución...
            </span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt={`Vista previa de Tarjeta Verificable ${format}`}
              className="max-h-[420px] w-auto rounded border border-[#E5E7EB] object-contain"
            />
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyUrl}
            className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-[#111827] hover:bg-gray-50"
          >
            {copied ? "Enlace copiado" : "Copiar enlace verificable"}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={!previewUrl || isGenerating}
            className="rounded-md bg-[#0F766E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0d645d] disabled:opacity-50"
          >
            Descargar PNG ({format})
          </button>
        </div>
      </div>
    </div>
  );
}
