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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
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

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, width, height);

      const pad = format === "16:9" ? 32 : 40;
      const innerW = width - pad * 2;
      const innerH = height - pad * 2;

      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, pad, innerW, innerH);

      const contentX = pad + 28;
      const contentW = innerW - 56;
      let cursorY = pad + 28;

      ctx.fillStyle = "#000000";
      ctx.font = "900 13px 'JetBrains Mono', monospace";
      ctx.textBaseline = "top";
      ctx.fillText(
        `${BRAND_CONFIG.name.toUpperCase()}® · ${BRAND_CONFIG.shortLabel}`,
        contentX,
        cursorY
      );

      const tierLabel = `NIVEL ${tier} · ${institution.toUpperCase()}`;
      ctx.font = "700 12px 'JetBrains Mono', monospace";
      const tw = ctx.measureText(tierLabel).width + 20;
      ctx.fillStyle = "#000000";
      ctx.fillRect(contentX + contentW - tw, cursorY - 4, tw, 24);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(tierLabel, contentX + contentW - tw + 10, cursorY + 2);

      cursorY += 32;

      ctx.fillStyle = "#000000";
      ctx.font =
        format === "16:9"
          ? "900 28px 'Inter', Helvetica, Arial, sans-serif"
          : "900 32px 'Inter', Helvetica, Arial, sans-serif";
      ctx.fillText(title.toUpperCase(), contentX, cursorY, contentW);
      cursorY += format === "16:9" ? 38 : 44;

      ctx.font = "700 12px 'JetBrains Mono', monospace";
      ctx.fillStyle = "#404040";
      ctx.fillText(unitLabel.toUpperCase(), contentX, cursorY);

      if (format === "1:1" && latestKpi) {
        cursorY += 32;
        ctx.fillStyle = "#000000";
        ctx.font = "900 44px 'JetBrains Mono', monospace";
        ctx.fillText(latestKpi.value, contentX, cursorY);
        cursorY += 58;
      } else {
        cursorY += 28;
      }

      if (radiografiaSummary) {
        ctx.fillStyle = "#000000";
        ctx.fillRect(contentX, cursorY, contentW, 30);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "700 12px 'JetBrains Mono', monospace";
        ctx.fillText(radiografiaSummary.toUpperCase(), contentX + 12, cursorY + 9);
        cursorY += 42;
      }

      const footerH = format === "16:9" ? 84 : 120;
      const chartBoxH = pad + innerH - footerH - cursorY - 12;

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
      ctx.moveTo(pad, footerY);
      ctx.lineTo(pad + innerW, footerY);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const qrSize = format === "16:9" ? 64 : 84;
      const qrDataUrl = await QRCode.toDataURL(shareUrl, {
        width: qrSize * 2,
        margin: 1,
        color: { dark: "#000000", light: "#FFFFFF" },
      });
      const qrImg = await loadImage(qrDataUrl);

      const qrX = contentX + contentW - qrSize;
      const qrY = footerY + (footerH - qrSize) / 2;
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      const metaMaxW = contentW - qrSize - 24;
      ctx.fillStyle = "#000000";
      ctx.font = "700 12px 'JetBrains Mono', monospace";
      ctx.fillText(
        `FUENTE: ${institution.toUpperCase()} · ${lastUpdated.slice(0, 10)} · ${BRAND_CONFIG.license}`,
        contentX,
        footerY + 20,
        metaMaxW
      );
      ctx.font = "500 11px 'JetBrains Mono', monospace";
      ctx.fillText(
        shareUrl.replace(/^https?:\/\//, "").toUpperCase(),
        contentX,
        footerY + 44,
        metaMaxW
      );

      if (format === "1:1" && blindSpot) {
        ctx.fillStyle = "#404040";
        ctx.font = "500 11px 'Inter', sans-serif";
        ctx.fillText(`NOTA: ${blindSpot}`, contentX, footerY + 72, metaMaxW);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Exportar Tarjeta Verificable"
    >
      <div className="w-full max-w-3xl border border-black bg-white text-black">
        <div className="grid grid-cols-12 border-b border-black">
          <div className="col-span-9 flex items-center px-6 py-4 text-xs font-bold uppercase tracking-widest">
            EXPORTAR TARJETA VERIFICABLE
          </div>
          <button
            type="button"
            onClick={onClose}
            className="swiss-invert col-span-3 border-l border-black px-6 py-4 text-xs font-bold uppercase tracking-widest"
          >
            CLOSE [×]
          </button>
        </div>

        <div className="grid grid-cols-2 border-b border-black">
          {(["16:9", "1:1"] as const).map((opt, idx) => (
            <button
              key={opt}
              type="button"
              onClick={() => setFormat(opt)}
              className={`swiss-invert px-4 py-3 text-xs font-bold uppercase tracking-widest ${
                idx === 0 ? "border-r border-black" : ""
              } ${
                format === opt
                  ? "bg-black text-white"
                  : "bg-white text-black"
              }`}
            >
              {opt === "16:9" ? "16:9 (WEB / X)" : "1:1 (IG / WA)"}
            </button>
          ))}
        </div>

        <div className="flex min-h-[280px] items-center justify-center border-b border-black bg-neutral-50 p-4">
          {isGenerating || !previewUrl ? (
            <span className="font-mono text-xs font-bold uppercase tracking-widest">
              GENERANDO PNG...
            </span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt={`Vista previa de Tarjeta Verificable ${format}`}
              className="max-h-[420px] w-auto border border-black object-contain"
            />
          )}
        </div>

        <div className="grid grid-cols-2">
          <button
            type="button"
            onClick={handleCopyUrl}
            className="swiss-invert border-r border-black px-5 py-4 text-xs font-bold uppercase tracking-widest"
          >
            {copied ? "ENLACE COPIADO" : "COPIAR ENLACE"}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!previewUrl || isGenerating}
            className="swiss-invert bg-black px-5 py-4 text-xs font-bold uppercase tracking-widest text-white disabled:opacity-40"
          >
            DESCARGAR PNG ({format}) ↓
          </button>
        </div>
      </div>
    </div>
  );
}
