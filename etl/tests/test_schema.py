import json
import sys
from pathlib import Path

import pytest
from pydantic import ValidationError

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT_DIR / "etl"))

from schema import CatalogEntry, SeriesV1  # noqa: E402


def make_valid_series(**overrides):
    base = {
        "schema_version": "1.0.0",
        "id": "serie_test",
        "board": "inflacion-moneda",
        "title": "Serie de prueba",
        "short_title": "Prueba",
        "tier": "A",
        "frequency": "monthly",
        "unit": {
            "base": "ars_nominal",
            "label": "ARS corrientes",
            "convertible_to": ["constant_ipc"],
        },
        "source": {
            "institution": "INDEC",
            "api_provider": "datos_gob_ar",
            "external_id": "test_1",
            "url": "https://www.indec.gob.ar/",
            "last_updated": "2027-01-01T00:00:00Z",
        },
        "methodology": {
            "measures": "Descripción operativa válida con más de quince caracteres.",
            "blind_spots": "Limitación metodológica válida con más de quince caracteres.",
            "last_formula_change": {
                "date": "2020-01-01",
                "description": "Cambio de base inicial.",
                "doc_url": "https://www.indec.gob.ar/",
            },
            "has_backtesting": True,
        },
        "structural_breaks": [],
        "tags": ["prueba"],
        "related_series": [],
        "observations": [
            {"date": "2024-02-01", "value": 120.0},
            {"date": "2024-01-01", "value": 100.0},
            {"date": "2024-02-01", "value": 125.0},
        ],
    }
    base.update(overrides)
    return base


def test_series_sorts_and_deduplicates_observations():
    s = SeriesV1.model_validate(make_valid_series())
    assert [o.date.isoformat() for o in s.observations] == ["2024-01-01", "2024-02-01"]
    assert s.observations[1].value == 125.0


def test_series_rejects_short_blind_spots():
    payload = make_valid_series()
    payload["methodology"]["blind_spots"] = "Corto"
    with pytest.raises(ValidationError):
        SeriesV1.model_validate(payload)


def test_series_rejects_invalid_board():
    with pytest.raises(ValidationError):
        SeriesV1.model_validate(make_valid_series(board="tablero-inexistente"))


def test_all_committed_data_files_validate():
    series_dir = ROOT_DIR / "data" / "series"
    files = sorted(series_dir.glob("*.json"))
    assert len(files) >= 4
    for f in files:
        SeriesV1.model_validate(json.loads(f.read_text(encoding="utf-8")))

    catalog = json.loads((ROOT_DIR / "data" / "catalog.json").read_text(encoding="utf-8"))
    for entry in catalog["series"]:
        CatalogEntry.model_validate(entry)
