---
title: "DESIGN.md — Sistema de Diseño y Pantallas"
project: "Dato Claro"
style: "Editorial + Laboratorio con Disciplina de Grilla Suiza"
language: "es-AR"
---

# DESIGN.md — Dato Claro

## 1. Dirección Estética y Reglas Estrictas
* **Concepto:** Rigor periodístico, académico y open source (*"Dato sobre relato"*). Interfaz limpia, sobria y de alta densidad legible.
* **Modo por defecto:** Claro (papel editorial suave). Sin gradientes llamativos, sin glassmorphism, sin sombras pesadas.
* **Disciplina de grilla suiza:** Secciones estructuradas con divisores nítidos `1px solid #E5E7EB` (inspirado en el orden editorial de *International Typographic Style*), amplio aire negativo, alineación izquierda precisa y jerarquía tipográfica marcada.
* **Restricción crítica de color:** Prohibido usar colores asociados a partidos políticos argentinos (violeta, amarillo brillante, celeste partidario o rojo puro de alarma).
* **Responsive:** Diseño fluido desde `360px` (móvil) hasta `1440px` (desktop).

---

## 2. Tokens de Color
* **Fondo principal (Paper):** `#F9F9F7`
* **Superficie tarjetas / drawers:** `#FFFFFF`
* **Bordes y divisores:** `#E5E7EB`
* **Tinta principal (Títulos / KPIs):** `#111827`
* **Tinta secundaria (Labels / Ejes):** `#4B5563`
* **Primario de datos y CTAs:** `#0F766E` (Azul petróleo / Teal profundo)
* **Alerta / Recorte destacado:** `#C2410C` (Ámbar quemado; fondo suave `rgba(194, 65, 12, 0.10)`)
* **Secundario / Overlays:** `#64748B` (Gris azulado)
* **Bandas presidenciales:** Grises neutros alternados (`rgba(17, 24, 39, 0.03)` y `0.065`)

---

## 3. Tipografía (Google Fonts)
* **Títulos (`h1`, `h2`):** `Newsreader` (Serif editorial, peso 500–600).
* **Interfaz y texto general:** `Inter` (Sans-serif, pesos 400, 500, 600).
* **Cifras, KPIs, fechas, ejes y badges técnicos:** `JetBrains Mono` con `font-variant-numeric: tabular-nums` obligatorio.

---

## 4. Navegación Global (Navbar fija superior)
* **Izquierda:** Marca `Dato Claro` en `Newsreader` + etiqueta discreta `OPEN DATA` en `JetBrains Mono`.
* **Centro:** Links sobrios: `Detector`, `Tableros`, `Comparar`, `Metodología`.
* **Derecha (Elemento protagonista):** **Super-Switch** con 4 estados:
  `Nominal` | `Constante (IPC)` | `USD (CCL)` | `% PBI`
  *(En móvil, el Super-Switch pasa a una barra secundaria limpia debajo del header).*

---

## 5. Especificación de Pantallas
1. **Home — Detector de Recortes (`/`):** Hero con título, bajada *"Dato sobre relato"*, input + 3 chips de ejemplo, resultado en 4 bloques (`RadiografiaCard`) y grilla `2×2` de los 4 tableros base.
2. **Tablero de 3 Capas (`/tableros/[board]`):** KPIs + gráfico principal (`TimeSeriesChart`, `height: 440px`) + panel lateral colapsable derecho (Capa 2: bandas presidenciales, overlays, modo Día 1 a Día N) + barra de auditoría (Capa 3: CSV, enlace verificable, `MethodologyDrawer`, `VerifiableCardModal`).
3. **Comparador Día 1 a Día N (`/comparar`):** Selector de serie + `DayOneComparator` en Base 100 desde el mes 0 de cada gestión presidencial.
4. **Metodología (`/metodologia`):** Renderizado limpio y legible de `docs/METODOLOGIA.md`.
5. **Panel Lateral de Metodología (`MethodologyDrawer`):** Qué mide exactamente, punto ciego y limitaciones, último cambio de fórmula, rupturas estructurales, fuente primaria y descarga CSV.
