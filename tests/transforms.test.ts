import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applySuperSwitch,
  buildDayOneComparison,
} from "../src/lib/transforms.ts";
import type {
  DeflatorsFile,
  GovernmentPeriod,
  SeriesV1,
} from "../src/types/series.ts";

const MOCK_DEFLATORS: DeflatorsFile = {
  last_updated: "2027-01-01T00:00:00Z",
  ipc_empalmado: [
    { date: "2024-01-01", value: 100 },
    { date: "2024-02-01", value: 200 },
  ],
  usd_a3500: [{ date: "2024-01-01", value: 800 }],
  usd_ccl: [
    { date: "2024-01-01", value: 1000 },
    { date: "2024-02-15", value: 1200 },
  ],
  pbi_nominal: [
    { date: "2024-01-01", value: 500000 },
    { date: "2024-02-01", value: 500000 },
  ],
};

function makeSeries(
  overrides: Partial<SeriesV1> = {}
): SeriesV1 {
  return {
    schema_version: "1.0.0",
    id: "test_ars",
    board: "inflacion-moneda",
    title: "Test ARS",
    short_title: "Test",
    tier: "A",
    frequency: "monthly",
    unit: {
      base: "ars_nominal",
      label: "ARS corrientes",
      convertible_to: ["constant_ipc", "usd_ccl", "pct_gdp"],
    },
    source: {
      institution: "INDEC",
      api_provider: "datos_gob_ar",
      external_id: "test",
      url: "https://www.indec.gob.ar/",
      last_updated: "2027-01-01T00:00:00Z",
    },
    methodology: {
      measures: "Descripción válida para pruebas unitarias.",
      blind_spots: "Punto ciego válido para pruebas unitarias.",
      last_formula_change: {
        date: "2024-01-01",
        description: "Base inicial.",
        doc_url: "https://www.indec.gob.ar/",
      },
      has_backtesting: true,
    },
    structural_breaks: [],
    tags: ["test"],
    related_series: [],
    observations: [
      { date: "2024-01-01", value: 10000, is_preliminary: false },
      { date: "2024-02-01", value: 20000, is_preliminary: false },
    ],
    ...overrides,
  };
}

describe("applySuperSwitch", () => {
  it("devuelve la serie original en modo nominal", () => {
    const res = applySuperSwitch(makeSeries(), "nominal", MOCK_DEFLATORS);
    assert.equal(res.converted, false);
    assert.equal(res.observations.length, 2);
    assert.equal(res.observations[0].value, 10000);
  });

  it("deflacta correctamente a pesos constantes (IPC)", () => {
    const res = applySuperSwitch(makeSeries(), "constant_ipc", MOCK_DEFLATORS);
    assert.equal(res.converted, true);
    assert.equal(res.observations[0].value, 20000); // 10000 * 200 / 100
    assert.equal(res.observations[1].value, 20000); // 20000 * 200 / 200
  });

  it("convierte a USD CCL usando fallback mensual YYYY-MM", () => {
    const res = applySuperSwitch(makeSeries(), "usd_ccl", MOCK_DEFLATORS);
    assert.equal(res.converted, true);
    assert.equal(res.observations[0].value, 10); // 10000 / 1000
    assert.equal(res.observations[1].value, 16.67); // 20000 / 1200
  });

  it("expresa valores como porcentaje del PBI", () => {
    const res = applySuperSwitch(makeSeries(), "pct_gdp", MOCK_DEFLATORS);
    assert.equal(res.converted, true);
    assert.equal(res.observations[0].value, 2); // (10000 / 500000) * 100
    assert.equal(res.observations[1].value, 4); // (20000 / 500000) * 100
  });

  it("mantiene unidad base y emite aviso si no es convertible", () => {
    const pctSeries = makeSeries({
      unit: { base: "percent", label: "% anual", convertible_to: [] },
    });
    const res = applySuperSwitch(pctSeries, "usd_ccl", MOCK_DEFLATORS);
    assert.equal(res.converted, false);
    assert.equal(res.unitLabel, "% anual");
    assert.ok(res.notice);
  });

  it("omite fechas sin deflactor o con deflactor cero", () => {
    const res = applySuperSwitch(makeSeries(), "constant_ipc", {
      ...MOCK_DEFLATORS,
      ipc_empalmado: [{ date: "2024-01-01", value: 0 }],
    });
    assert.equal(res.observations.length, 0);
  });
});

describe("buildDayOneComparison", () => {
  it("normaliza a Base 100 desde la primera observación válida de cada gestión", () => {
    const govs: GovernmentPeriod[] = [
      { id: "g1", label: "Gestión 1", start_date: "2020-01-01", end_date: "2020-12-31" },
    ];
    const obs = [
      { date: "2020-01-01", value: 0, is_preliminary: false },
      { date: "2020-02-01", value: 50, is_preliminary: false },
      { date: "2020-03-01", value: 75, is_preliminary: false },
    ];
    const trajectories = buildDayOneComparison(obs, govs, 12);
    assert.equal(trajectories.length, 1);
    assert.equal(trajectories[0].baseDate, "2020-02-01");
    assert.equal(trajectories[0].points[1].indexedValue, 100);
    assert.equal(trajectories[0].points[2].indexedValue, 150);
  });
});
