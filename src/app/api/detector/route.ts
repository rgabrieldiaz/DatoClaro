import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  buildDetectorPrompt,
  DETECTOR_RESPONSE_SCHEMA,
  runLocalFallbackSearch,
  type DetectorAnalysis,
} from "@/lib/detector-prompt";
import {
  checkDistributedRateLimit,
  getCachedAnalysis,
  setCachedAnalysis,
} from "@/lib/upstash-cache";
import type { CatalogFile } from "@/types/series";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const CACHE_TTL_SECONDS = 60 * 60 * 6;
const CACHE_TTL_MS = 1000 * CACHE_TTL_SECONDS;
const RATE_LIMIT_WINDOW_SECONDS = 60 * 60;
const RATE_LIMIT_WINDOW_MS = 1000 * RATE_LIMIT_WINDOW_SECONDS;
const RATE_LIMIT_MAX_REQ = 15;

// Fallback en memoria si Upstash Redis no está configurado
const memoryCache = new Map<
  string,
  { expiresAt: number; data: DetectorAnalysis }
>();
const memoryIpHits = new Map<string, { resetAt: number; count: number }>();

async function loadCatalog(): Promise<CatalogFile> {
  const catalogPath = path.join(process.cwd(), "data", "catalog.json");
  const raw = await readFile(catalogPath, "utf-8");
  return JSON.parse(raw) as CatalogFile;
}

function normalizeCacheKey(claim: string): string {
  return claim.trim().toLowerCase().replace(/\s+/g, " ");
}

function isMemoryRateLimited(ip: string): boolean {
  const now = Date.now();
  const record = memoryIpHits.get(ip);

  if (!record || record.resetAt < now) {
    memoryIpHits.set(ip, { resetAt: now + RATE_LIMIT_WINDOW_MS, count: 1 });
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

    // 1. Caché distribuida (Upstash Redis) -> fallback memoria
    const redisCached = await getCachedAnalysis(cacheKey);
    if (redisCached) {
      return NextResponse.json(redisCached, {
        headers: {
          "X-Detector-Cache": "HIT",
          "X-Detector-Cache-Store": "upstash",
        },
      });
    }

    const memCached = memoryCache.get(cacheKey);
    if (memCached && memCached.expiresAt > Date.now()) {
      return NextResponse.json(memCached.data, {
        headers: {
          "X-Detector-Cache": "HIT",
          "X-Detector-Cache-Store": "memory",
        },
      });
    }

    // 2. Rate-limit distribuido (Upstash Redis) -> fallback memoria
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const distributedLimited = await checkDistributedRateLimit(
      ip,
      RATE_LIMIT_MAX_REQ,
      RATE_LIMIT_WINDOW_SECONDS
    );
    const rateLimited =
      distributedLimited !== null ? distributedLimited : isMemoryRateLimited(ip);

    let result: DetectorAnalysis | null = null;
    if (!rateLimited) {
      try {
        result = await queryGeminiTextToQuery(claim, catalog);
      } catch {
        result = null;
      }
    }

    const finalResult = result ?? runLocalFallbackSearch(claim, catalog.series);

    if (finalResult.mode === "ai") {
      memoryCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data: finalResult,
      });
      await setCachedAnalysis(cacheKey, finalResult, CACHE_TTL_SECONDS);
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
