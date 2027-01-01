import type { DetectorAnalysis } from "@/lib/detector-prompt";

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

function isConfigured(): boolean {
  return Boolean(UPSTASH_URL && UPSTASH_TOKEN);
}

async function runRedisCommand(command: Array<string | number>): Promise<unknown> {
  if (!UPSTASH_URL || !UPSTASH_TOKEN) return null;

  const res = await fetch(UPSTASH_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${UPSTASH_TOKEN}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(2500),
    body: JSON.stringify(command),
  });

  if (!res.ok) return null;
  const payload = (await res.json()) as { result?: unknown };
  return payload.result ?? null;
}

export async function getCachedAnalysis(
  cacheKey: string
): Promise<DetectorAnalysis | null> {
  if (!isConfigured()) return null;
  try {
    const raw = await runRedisCommand(["GET", `detector:cache:${cacheKey}`]);
    if (typeof raw !== "string") return null;
    return JSON.parse(raw) as DetectorAnalysis;
  } catch {
    return null;
  }
}

export async function setCachedAnalysis(
  cacheKey: string,
  data: DetectorAnalysis,
  ttlSeconds: number
): Promise<void> {
  if (!isConfigured()) return;
  try {
    await runRedisCommand([
      "SET",
      `detector:cache:${cacheKey}`,
      JSON.stringify(data),
      "EX",
      ttlSeconds,
    ]);
  } catch {
    // Degradación silenciosa: si Redis falla, el endpoint sigue respondiendo
  }
}

/**
 * Devuelve `true` si la IP superó el límite distribuido, `false` si está permitida,
 * o `null` si Upstash no está configurado o falló (para caer al fallback en memoria).
 */
export async function checkDistributedRateLimit(
  ip: string,
  maxRequests: number,
  windowSeconds: number
): Promise<boolean | null> {
  if (!isConfigured()) return null;
  try {
    const key = `detector:rl:${ip}`;
    const count = await runRedisCommand(["INCR", key]);
    if (typeof count !== "number") return null;
    if (count === 1) {
      await runRedisCommand(["EXPIRE", key, windowSeconds]);
    }
    return count > maxRequests;
  } catch {
    return null;
  }
}
