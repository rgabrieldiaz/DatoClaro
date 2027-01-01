---
project: "Dato Claro"
current_phase: "Oleada 2 Completa (9 Tableros / 31 Series)"
last_updated: "2027-01-01"
---

# STATUS.md — Estado del Proyecto

## Resumen Ejecutivo
Plataforma **Dato Claro** (*"Dato sobre relato"*) desplegada en estilo **Swiss International Typographic Style** (`#FFFFFF` / `#000000`, grilla 12 columnas, bordes `1px`, `0px` radius). **9 tableros completos**, **31 series reales** validadas con Pydantic v2, **4/4 deflactores**, **18 enfoques económicos atribuidos**, Upstash Redis REST, embeds `<iframe>` (`/embed/[seriesId]`), menús sticky y tests en CI.

## Tableros Activos (9 Ejes / 31 Series)
1. `01 / Inflación y Moneda` (9 series): IPC mensual, Base Monetaria, Reservas Brutas, Brecha Cambiaria, Espejo LATAM (AR, BR, CL, UY, PE)
2. `02 / Actividad y Empleo` (4 series): EMAE desestacionalizado, Crecimiento PBI, PBI per cápita, Desocupación
3. `03 / Cuentas Públicas` (3 series): Resultado Fiscal, Recaudación Tributaria, Riesgo País (EMBI+)
4. `04 / Pobreza e Ingresos` (4 series): RIPTE, Índice de Salarios, Línea de Pobreza (CBT), Línea de Indigencia (CBA)
5. `05 / Sector Externo` (3 series): Exportaciones % PBI, Importaciones % PBI, Cuenta Corriente % PBI
6. `06 / Energía` (2 series): Consumo eléctrico per cápita, Energías renovables %
7. `07 / Educación` (2 series): Gasto público en educación % PBI, Matrícula bruta superior %
8. `08 / Seguridad` (1 serie): Tasa de homicidios cada 100.000 hab. (UNODC)
9. `09 / Demografía` (3 series): Población total, Esperanza de vida al nacer, Tasa global de fecundidad

## Oleada 3 (Próximos pasos opcionales)
- [ ] Open Graph dinámico (`og:image`) en estilo suizo para vistas previas en X y WhatsApp
- [ ] Templates de GitHub Issues / PRs para contribuciones comunitarias
- [ ] Series Nivel B/C (paralelo metodológico UTDT / ODSA-UCA)
- [ ] Dominio propio definitivo en Vercel y `src/config/brand.ts`
