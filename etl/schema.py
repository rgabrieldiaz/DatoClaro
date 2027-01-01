from datetime import date, datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field, HttpUrl, field_validator


class UnitSpec(BaseModel):
    base: str
    label: str
    convertible_to: list[str] = Field(default_factory=list)


class SourceSpec(BaseModel):
    institution: str
    api_provider: Literal["datos_gob_ar", "bcra", "world_bank", "argentina_datos", "curated"]
    external_id: str
    url: HttpUrl
    last_updated: datetime


class FormulaChange(BaseModel):
    date: date
    description: str
    doc_url: HttpUrl


class MethodologySpec(BaseModel):
    measures: str = Field(..., min_length=15)
    blind_spots: str = Field(..., min_length=15)
    last_formula_change: FormulaChange
    has_backtesting: bool


class StructuralBreak(BaseModel):
    date: date
    end_date: Optional[date] = None
    type: Literal["intervention", "base_year_change", "methodology_change"]
    label: str
    splice_available: bool = False
    splice_source: Optional[str] = None


class Observation(BaseModel):
    date: date
    value: float
    is_preliminary: bool = False


class SeriesV1(BaseModel):
    schema_version: Literal["1.0.0"] = "1.0.0"
    id: str = Field(..., pattern=r"^[a-z0-9_]+$")
    board: Literal[
        "inflacion-moneda",
        "actividad-empleo",
        "cuentas-publicas",
        "pobreza-ingresos",
        "sector-externo",
        "energia",
        "educacion",
        "seguridad",
        "demografia",
    ]
    title: str
    short_title: str
    tier: Literal["A", "B", "C"]
    frequency: Literal["daily", "monthly", "quarterly", "semiannual", "annual"]
    unit: UnitSpec
    source: SourceSpec
    methodology: MethodologySpec
    structural_breaks: list[StructuralBreak] = Field(default_factory=list)
    tags: list[str] = Field(..., min_length=1)
    related_series: list[str] = Field(default_factory=list)
    observations: list[Observation] = Field(..., min_length=1)

    @field_validator("observations")
    @classmethod
    def sort_and_deduplicate(cls, obs: list[Observation]) -> list[Observation]:
        by_date = {o.date: o for o in obs}
        return [by_date[d] for d in sorted(by_date.keys())]


class CatalogEntry(BaseModel):
    id: str
    board: str
    title: str
    short_title: str
    tier: Literal["A", "B", "C"]
    frequency: str
    unit_label: str
    tags: list[str]
    start_date: date
    end_date: date
    last_updated: datetime
