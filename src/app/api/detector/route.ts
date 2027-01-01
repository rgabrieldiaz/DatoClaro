import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  buildDetectorPrompt,
  DETECTOR_RESPONSE_SCHEMA,
  runLocalFallbackSearch,
  type DetectorAnalysis,
} from "@/lib/detector-prompt";
import type { CatalogFile } from "@/types/series";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const CACHE_TTL_MS = 1000 * 60 * 60 * 6;
const RATE_LIMIT_WINDOW_MS = 1000 * 60 * 60;
const RATE_LIMIT_MAX_REQ = 15;

const analysisCache = new Map<
  string,
  { expiresAt: number; data: DetectorAnalysis }
>();
const ipHits = new Map<string, { resetAt: number; count: number }>();

async function loadCatalog(): Promise<CatalogFile> {
  const catalogPath = path.join(process.cwd(), "data", "catalog.json");
  const raw = await readFile(catalogPath, "utf-8");
  return JSON.parse(raw) as CatalogFile;
}

function normalizeCacheKey(claim: string): string {
  return claim.trim().toLowerCase().replace(/\s+/g, " ");
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const record = ipHits.get(ip);

  if (!record || record.resetAt < now) {
    ipHits.set(ip, { resetAt: now + RATE_LIMIT_WINDOW_MS, count: 1 });
    return false;
  }

  if (record.count >= RATE_LIMIT_MAX_REQ) {
    return true;
  }

  record.count += 1;
  return false;
}

async function queryGeminiTextToQuery(
  claim: string,
  catalog: CatalogFile
): Promise<DetectorAnalysis | null> {
  if (!GEMINI_API_KEY) return null;

  const todayIso = new Date().toISOString().slice(0, 10);
  const prompt = buildDetectorPrompt(claim, catalog.series, todayIso);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    GEMINI_API_KEY
  )}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0,
        responseMimeType: "application/json",
        responseSchema: DETECTOR_RESPONSE_SCHEMA,
      },
    }),
  });

  if (!res.ok) return null;

  const payload = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;

  const parsed = JSON.parse(text) as Omit<DetectorAnalysis, "mode">;

  const validIds = new Set(catalog.series.map((s) => s.id));
  const safeSeriesId =
    parsed.series_id && validIds.has(parsed.series_id)
      ? parsed.series_id
      : null;

  const safeOverlays = (parsed.suggested_overlays ?? []).filter(
    (id) => validIds.has(id) && id !== safeSeriesId
  );

  return {
    ...parsed,
    series_id: safeSeriesId,
    suggested_overlays: safeOverlays,
    mode: "ai",
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { claim?: unknown };
    const claim = typeof body.claim === "string" ? body.claim.trim() : "";

    if (claim.length < 4 || claim.length > 500) {
      return NextResponse.json(
        { error: "Ingresá una frase de entre 4 y 500 caracteres." },
        { status: 400 }
      );
    }

    const catalog = await loadCatalog();
    const cacheKey = normalizeCacheKey(claim);
    const cached = analysisCache.get(cacheKey);

    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(cached.data, {
        headers: { "X-Detector-Cache": "HIT" },
      });
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

    let result: DetectorAnalysis | null = null;
    if (!isRateLimited(ip)) {
      try {
        result = await queryGeminiTextToQuery(claim, catalog);
      } catch {
        result = null;
      }
    }

    const finalResult = result ?? runLocalFallbackSearch(claim, catalog.series);

    if (finalResult.mode === "ai") {
      analysisCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data: finalResult,
      });
    }

    return NextResponse.json(finalResult, {
      headers: {
        "X-Detector-Cache": "MISS",
        "X-Detector-Mode": finalResult.mode,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "No se pudo procesar la consulta." },
      { status: 500 }
    );
  }
}
