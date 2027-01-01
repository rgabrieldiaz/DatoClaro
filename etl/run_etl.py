import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests
import urllib3
import yaml

from schema import CatalogEntry, Observation, SeriesV1

# El servidor del BCRA suele presentar problemas de cadena SSL en runners Linux
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("datoclaro-etl")

ROOT_DIR = Path(__file__).resolve().parent.parent
SOURCES_FILE = Path(__file__).resolve().parent / "sources.yaml"
DATA_DIR = ROOT_DIR / "data"
SERIES_DIR = DATA_DIR / "series"
CATALOG_FILE = DATA_DIR / "catalog.json"
DEFLATORS_FILE = DATA_DIR / "deflators.json"

TIMEOUT = 30


def fetch_datos_gob_ar(series_id: str) -> list[Observation]:
    url = "https://apis.datos.gob.ar/series/api/series/"
    params = {"ids": series_id, "format": "json", "limit": 5000}
    resp = requests.get(url, params=params, timeout=TIMEOUT)
    resp.raise_for_status()
    payload = resp.json()

    observations: list[Observation] = []
    for row in payload.get("data", []):
        raw_date, raw_val = row[0], row[1]
        if raw_val is not None:
            observations.append(Observation(date=raw_date, value=float(raw_val)))
    return observations


def fetch_bcra(variable_id: str, desde: str = "2003-01-01") -> list[Observation]:
    """Consulta la API oficial BCRA Estadísticas v4.0 con paginación."""
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    url = f"https://api.bcra.gob.ar/estadisticas/v4.0/monetarias/{variable_id}"
    observations: list[Observation] = []
    offset = 0
    limit = 3000

    while True:
        params = {"desde": desde, "hasta": today, "limit": limit, "offset": offset}
        resp = requests.get(url, params=params, timeout=TIMEOUT, verify=False)
        resp.raise_for_status()
        payload = resp.json()

        results = payload.get("results") or []
        if not results:
            break

        detalle = results[0].get("detalle") or []
        if not detalle:
            break

        for item in detalle:
            if item.get("valor") is not None:
                observations.append(
                    Observation(date=item["fecha"], value=float(item["valor"]))
                )

        total_count = payload.get("metadata", {}).get("resultset", {}).get("count", 0)
        offset += len(detalle)
        if offset >= total_count or len(detalle) < limit:
            break

    return observations


def fetch_world_bank(external_id: str) -> list[Observation]:
    country, indicator = external_id.split(":", 1)
    url = f"https://api.worldbank.org/v2/country/{country}/indicator/{indicator}"
    params = {"format": "json", "per_page": 1000}
    resp = requests.get(url, params=params, timeout=TIMEOUT)
    resp.raise_for_status()
    payload = resp.json()

    if not isinstance(payload, list) or len(payload) < 2 or payload[1] is None:
        raise ValueError(f"Respuesta inesperada de Banco Mundial para {external_id}")

    observations: list[Observation] = []
    for item in payload[1]:
        if item.get("value") is not None:
            observations.append(
                Observation(
                    date=f"{item['date']}-01-01",
                    value=round(float(item["value"]), 4),
                )
            )
    return observations


def fetch_argentina_datos(endpoint_path: str) -> list[Observation]:
    """Consulta endpoints públicos de api.argentinadatos.com (ej. riesgo-pais)."""
    url = f"https://api.argentinadatos.com/v1/{endpoint_path.lstrip('/')}"
    resp = requests.get(url, timeout=TIMEOUT)
    resp.raise_for_status()
    payload = resp.json()

    observations: list[Observation] = []
    for item in payload:
        fecha = item.get("fecha")
        valor = item.get("valor")
        if fecha and valor is not None:
            observations.append(Observation(date=fecha, value=float(valor)))
    return observations


FETCHERS = {
    "datos_gob_ar": fetch_datos_gob_ar,
    "bcra": fetch_bcra,
    "world_bank": fetch_world_bank,
    "argentina_datos": fetch_argentina_datos,
}


def process_series(cfg: dict[str, Any]) -> bool:
    series_id = cfg["id"]
    provider = cfg["source"]["api_provider"]
    external_id = cfg["source"]["external_id"]
    output_path = SERIES_DIR / f"{series_id}.json"

    if provider not in FETCHERS:
        logger.warning(
            "Proveedor '%s' no soportado para %s. Omitiendo.", provider, series_id
        )
        return False

    try:
        logger.info("Descargando %s (%s: %s)...", series_id, provider, external_id)
        observations = FETCHERS[provider](external_id)

        payload = {
            **cfg,
            "source": {
                **cfg["source"],
                "last_updated": datetime.now(timezone.utc),
            },
            "observations": [o.model_dump() for o in observations],
        }

        validated = SeriesV1.model_validate(payload)
        output_path.write_text(
            validated.model_dump_json(indent=2),
            encoding="utf-8",
        )
        logger.info(
            "OK %s (%d observaciones guardadas).",
            series_id,
            len(validated.observations),
        )
        return True

    except Exception as exc:
        if output_path.exists():
            logger.error(
                "FALLO en %s (%s). Se conserva el JSON previo sin sobrescribir.",
                series_id,
                exc,
            )
        else:
            logger.error(
                "FALLO inicial en %s (%s). No existe archivo previo.",
                series_id,
                exc,
            )
        return False


def fetch_usd_ccl() -> list[dict[str, Any]]:
    """Descarga cotizaciones diarias históricas de Dólar CCL desde ArgentinaDatos."""
    url = "https://api.argentinadatos.com/v1/cotizaciones/dolares/contadoconliqui"
    resp = requests.get(url, timeout=TIMEOUT)
    resp.raise_for_status()
    payload = resp.json()
    by_date: dict[str, float] = {}
    for row in payload:
        fecha = row.get("fecha")
        venta = row.get("venta")
        if fecha and isinstance(venta, (int, float)) and venta > 0:
            by_date[fecha] = round(float(venta), 4)
    return [{"date": d, "value": by_date[d]} for d in sorted(by_date.keys())]


def fetch_pbi_nominal_millions() -> list[dict[str, Any]]:
    """Descarga PBI nominal anual en ARS (Banco Mundial) en millones de ARS y expande mensual."""
    obs = fetch_world_bank("ARG:NY.GDP.MKTP.CN")
    expanded: list[dict[str, Any]] = []
    for o in sorted(obs, key=lambda item: item.date):
        if o.value <= 0:
            continue
        millions = round(o.value / 1_000_000.0, 2)
        year = o.date.year
        # Expandir a los 12 meses del año para cruce directo YYYY-MM en el Super-Switch
        for month in range(1, 13):
            expanded.append({"date": f"{year}-{month:02d}-01", "value": millions})
    return expanded


def build_brecha_cambiaria(deflators_payload: dict[str, Any]) -> None:
    """Calcula la brecha cambiaria diaria (%) entre Dólar CCL y Oficial A3500."""
    ccl_map = {p["date"]: p["value"] for p in deflators_payload.get("usd_ccl", [])}
    a3500_map = {p["date"]: p["value"] for p in deflators_payload.get("usd_a3500", [])}
    common_dates = sorted(set(ccl_map.keys()) & set(a3500_map.keys()))

    observations = [
        {"date": d, "value": round(((ccl_map[d] - a3500_map[d]) / a3500_map[d]) * 100.0, 2)}
        for d in common_dates
        if a3500_map[d] > 0
    ]
    if not observations:
        logger.warning("Sin fechas comunes entre CCL y A3500 para calcular brecha cambiaria.")
        return

    payload = {
        "schema_version": "1.0.0",
        "id": "brecha_cambiaria_pct",
        "board": "inflacion-moneda",
        "title": "Brecha Cambiaria — Dólar CCL vs. Oficial A3500",
        "short_title": "Brecha cambiaria (%)",
        "tier": "A",
        "frequency": "daily",
        "unit": {
            "base": "percent",
            "label": "% sobre A3500",
            "convertible_to": [],
        },
        "source": {
            "institution": "BCRA + ArgentinaDatos (Cálculo propio)",
            "api_provider": "curated",
            "external_id": "calc:ccl_vs_a3500",
            "url": "https://www.bcra.gob.ar/PublicacionesEstadisticas/Tipos_de_cambios.asp",
            "last_updated": datetime.now(timezone.utc),
        },
        "methodology": {
            "measures": "Diferencia porcentual diaria entre la cotización de venta del Dólar Contado con Liquidación (CCL) y el Tipo de Cambio Oficial Mayorista A3500.",
            "blind_spots": "Cruza únicamente fechas hábiles coincidentes desde 2013; no captura el dólar blue ni restricciones de acceso por sector.",
            "last_formula_change": {
                "date": "2013-01-02",
                "description": "Inicio de la serie histórica diaria de CCL empalmada con A3500 oficial.",
                "doc_url": "https://www.bcra.gob.ar/Catalogo/apis.asp",
            },
            "has_backtesting": True,
        },
        "structural_breaks": [
            {
                "date": "2019-09-01",
                "type": "methodology_change",
                "label": "Restablecimiento de controles cambiarios",
                "splice_available": False,
            }
        ],
        "tags": ["brecha", "dolar", "ccl", "a3500", "cepo", "tipo de cambio"],
        "related_series": ["reservas_brutas_bcra", "base_monetaria_bcra"],
        "observations": observations,
    }

    validated = SeriesV1.model_validate(payload)
    out = SERIES_DIR / "brecha_cambiaria_pct.json"
    out.write_text(validated.model_dump_json(indent=2), encoding="utf-8")
    logger.info("OK brecha_cambiaria_pct (%d observaciones calculadas).", len(validated.observations))


def build_deflators() -> dict[str, Any]:
    """Genera/actualiza data/deflators.json (IPC acumulado, A3500, CCL y PBI nominal)."""
    ipc_file = SERIES_DIR / "ipc_nacional_mensual.json"
    ipc_empalmado: list[dict[str, Any]] = []

    if ipc_file.exists():
        raw = json.loads(ipc_file.read_text(encoding="utf-8"))
        series = SeriesV1.model_validate(raw)
        level = 100.0
        for idx, obs in enumerate(series.observations):
            if idx == 0:
                ipc_empalmado.append({"date": obs.date.isoformat(), "value": round(level, 4)})
            else:
                level = level * (1.0 + obs.value / 100.0)
                ipc_empalmado.append({"date": obs.date.isoformat(), "value": round(level, 4)})

    existing: dict[str, Any] = {}
    if DEFLATORS_FILE.exists():
        existing = json.loads(DEFLATORS_FILE.read_text(encoding="utf-8"))

    usd_a3500: list[dict[str, Any]] = existing.get("usd_a3500", [])
    try:
        a3500_obs = fetch_bcra("5")
        if a3500_obs:
            by_date = {o.date.isoformat(): round(o.value, 4) for o in a3500_obs}
            usd_a3500 = [
                {"date": d, "value": by_date[d]} for d in sorted(by_date.keys())
            ]
    except Exception as exc:
        logger.warning("No se pudo actualizar usd_a3500 (%s). Se conserva previo.", exc)

    usd_ccl: list[dict[str, Any]] = existing.get("usd_ccl", [])
    try:
        ccl_rows = fetch_usd_ccl()
        if ccl_rows:
            usd_ccl = ccl_rows
    except Exception as exc:
        logger.warning("No se pudo actualizar usd_ccl (%s). Se conserva previo.", exc)

    pbi_nominal: list[dict[str, Any]] = existing.get("pbi_nominal", [])
    try:
        pbi_rows = fetch_pbi_nominal_millions()
        if pbi_rows:
            pbi_nominal = pbi_rows
    except Exception as exc:
        logger.warning("No se pudo actualizar pbi_nominal (%s). Se conserva previo.", exc)

    deflators_payload = {
        "last_updated": datetime.now(timezone.utc).isoformat(),
        "ipc_empalmado": ipc_empalmado or existing.get("ipc_empalmado", []),
        "usd_a3500": usd_a3500,
        "usd_ccl": usd_ccl,
        "pbi_nominal": pbi_nominal,
    }

    DEFLATORS_FILE.write_text(
        json.dumps(deflators_payload, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    logger.info(
        "Deflactores actualizados (IPC=%d, A3500=%d, CCL=%d, PBI=%d).",
        len(deflators_payload["ipc_empalmado"]),
        len(deflators_payload["usd_a3500"]),
        len(deflators_payload["usd_ccl"]),
        len(deflators_payload["pbi_nominal"]),
    )
    return deflators_payload


def build_catalog() -> None:
    entries: list[dict[str, Any]] = []
    for json_file in sorted(SERIES_DIR.glob("*.json")):
        raw = json.loads(json_file.read_text(encoding="utf-8"))
        series = SeriesV1.model_validate(raw)
        entry = CatalogEntry(
            id=series.id,
            board=series.board,
            title=series.title,
            short_title=series.short_title,
            tier=series.tier,
            frequency=series.frequency,
            unit_label=series.unit.label,
            tags=series.tags,
            start_date=series.observations[0].date,
            end_date=series.observations[-1].date,
            last_updated=series.source.last_updated,
        )
        entries.append(entry.model_dump(mode="json"))

    CATALOG_FILE.write_text(
        json.dumps(
            {
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "total_series": len(entries),
                "series": entries,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    logger.info("Catálogo actualizado con %d series.", len(entries))


def main() -> None:
    SERIES_DIR.mkdir(parents=True, exist_ok=True)
    config = yaml.safe_load(SOURCES_FILE.read_text(encoding="utf-8"))

    success_count = 0
    for item in config.get("series", []):
        if process_series(item):
            success_count += 1

    deflators_payload = build_deflators()
    build_brecha_cambiaria(deflators_payload)
    build_catalog()
    logger.info(
        "ETL finalizado: %d/%d series actualizadas.",
        success_count,
        len(config.get("series", [])),
    )


if __name__ == "__main__":
    main()
