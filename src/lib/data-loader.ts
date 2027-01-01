import { readFile } from "node:fs/promises";
import path from "node:path";
import type {
  BoardId,
  CatalogEntry,
  CatalogFile,
  DeflatorsFile,
  GovernmentPeriod,
  SeriesV1,
} from "@/types/series";

export interface HistoricalEvent {
  id: string;
  date: string;
  title: string;
  category:
    | "metodologia"
    | "shock_externo"
    | "regimen_cambiario"
    | "financiamiento"
    | "regulatorio";
  source_url: string;
}

export interface EconomicPerspective {
  id: string;
  board: BoardId;
  school: string;
  summary: string;
  source_name: string;
  source_url: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const SERIES_DIR = path.join(DATA_DIR, "series");
const SAFE_ID_PATTERN = /^[a-z0-9_]+$/;

async function readJsonFile<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") return null;
    throw err;
  }
}

export async function loadCatalog(): Promise<CatalogFile> {
  const data = await readJsonFile<CatalogFile>(
    path.join(DATA_DIR, "catalog.json")
  );
  if (!data) {
    return {
      generated_at: new Date(0).toISOString(),
      total_series: 0,
      series: [],
    };
  }
  return data;
}

export async function loadSeriesByBoard(board: BoardId): Promise<CatalogEntry[]> {
  const catalog = await loadCatalog();
  return catalog.series.filter((entry) => entry.board === board);
}

export async function loadSeries(seriesId: string): Promise<SeriesV1 | null> {
  if (!SAFE_ID_PATTERN.test(seriesId)) return null;
  const filePath = path.join(SERIES_DIR, `${seriesId}.json`);
  return readJsonFile<SeriesV1>(filePath);
}

export async function loadMultipleSeries(seriesIds: string[]): Promise<SeriesV1[]> {
  const uniqueIds = Array.from(new Set(seriesIds)).filter((id) =>
    SAFE_ID_PATTERN.test(id)
  );
  const results = await Promise.all(uniqueIds.map((id) => loadSeries(id)));
  return results.filter((item): item is SeriesV1 => item !== null);
}

export async function loadAllSeries(): Promise<SeriesV1[]> {
  const catalog = await loadCatalog();
  return loadMultipleSeries(catalog.series.map((s) => s.id));
}

export async function loadDeflators(): Promise<DeflatorsFile> {
  const data = await readJsonFile<DeflatorsFile>(
    path.join(DATA_DIR, "deflators.json")
  );
  if (!data) {
    return {
      last_updated: new Date(0).toISOString(),
      ipc_empalmado: [],
      usd_a3500: [],
      usd_ccl: [],
      pbi_nominal: [],
    };
  }
  return data;
}

export async function loadGovernments(): Promise<GovernmentPeriod[]> {
  const data = await readJsonFile<GovernmentPeriod[]>(
    path.join(DATA_DIR, "governments.json")
  );
  return data ?? [];
}

export async function loadEvents(): Promise<HistoricalEvent[]> {
  const data = await readJsonFile<HistoricalEvent[]>(
    path.join(DATA_DIR, "events.json")
  );
  return data ?? [];
}

export async function loadPerspectives(): Promise<EconomicPerspective[]> {
  const data = await readJsonFile<EconomicPerspective[]>(
    path.join(DATA_DIR, "perspectives.json")
  );
  return data ?? [];
}
