---
title: "Metodología, Rigor Estadístico y Gobernanza Open Source"
version: "1.0.0"
status: "borrador-inicial"
last_updated: "2026-12-31"
license: "MIT / CC-BY-4.0 (Datos y Documentación)"
---

# Metodología y Gobernanza de Datos

## 1. Principio Rector

**Dato Claro** opera bajo una regla de separación estricta entre **dato verificable** e **interpretación económica**. Su objetivo no es actuar como autoridad editorial ni emitir veredictos partidarios ("Verdadero / Falso"), sino proveer una herramienta abierta, auditable y reproducible para poner indicadores económicos y sociales en su contexto histórico, metodológico e internacional completo.

Toda cifra exhibida en la interfaz debe cumplir con tres garantías:
1. **Trazabilidad total:** Enlace directo a la fuente primaria, fecha de extracción y script de transformación público.
2. **Contexto temporal por defecto:** Prohibición de series recortadas sin opción inmediata de expansión al máximo histórico disponible (*Zoom Out*).
3. **Neutralidad de cálculo:** Las transformaciones matemáticas (deflactación, desestacionalización, conversión a moneda constante o porcentaje del PBI) se ejecutan con fórmulas abiertas y documentadas en este repositorio.

---

## 2. Marcos Científicos de Referencia

Para auditar la calidad de las fuentes y neutralizar sesgos sistemáticos, este proyecto adopta estándares estadísticos internacionales:

* **Marco de Evaluación de la Calidad de los Datos (DQAF — FMI) y Principios Fundamentales de las Estadísticas Oficiales (ONU):** Evalúan integridad metodológica, consistencia temporal, calendario fijo de publicación y accesibilidad de microdatos.
* **Principios FAIR (Ciencia Abierta):** Exigen que los conjuntos de datos sean *Encontrables (Findable), Accesibles (Accessible), Interoperables (Interoperable) y Reutilizables (Reusable)*.
* **Manuales Técnicos Sectoriales:**
  * *Inflación:* Manual del Índice de Precios al Consumidor (FMI / OIT / Banco Mundial).
  * *Actividad Económica:* Sistema de Cuentas Nacionales (SCN 2008, ONU).
  * *Pobreza e Ingresos:* Distinción estricta entre pobreza monetaria (línea de ingresos vs. Canasta Básica Total) y pobreza multidimensional (metodología *Alkire-Foster*, OPHI/Oxford).

---

## 3. Sistema de Clasificación: Niveles de Rigor (Tiers)

Cada serie incorporada al repositorio recibe una etiqueta visible en la interfaz según su cumplimiento de los estándares DQAF y FAIR. Ninguna fuente privada o académica se equipara visualmente a una estadística oficial sin declarar su nivel.

| Nivel | Categoría | Requisitos obligatorios | Ejemplos |
| :--- | :--- | :--- | :--- |
| **Nivel A** | **Oficial / Auditable** | Organismo público o multilateral, fórmula pública, microdatos o series descargables, periodicidad fija y serie histórica continua. | INDEC (post-2016), BCRA, Ministerio de Economía, Banco Mundial, FMI, FRED. |
| **Nivel B** | **Académico / Privado con Ficha** | Universidades, centros de investigación o consultoras que publican su nota metodológica, tamaño muestral y criterios de cálculo. | ODSA-UCA, UTDT (ICC / Expectativas), CEDLAS-UNLP, FADA. |
| **Nivel C** | **Proxy / Alta Frecuencia** | Indicadores privados de seguimiento rápido o estimaciones preliminares sin microdatos públicos. Se muestran siempre con etiqueta de *estimación preliminar*. | Índices de precios online diarios, relevamientos de cámaras comerciales, proxies de consumo. |

---

## 4. Reglas Técnicas contra el Sesgo Sistemático

En estadística aplicada, un error que apunta sistemáticamente en la misma dirección constituye un **sesgo metodológico**. Para exponerlo sin censurar fuentes, el sistema impone cinco reglas técnicas:

### 4.1. Regla de Paralelismo (Superponer, nunca reemplazar)
Cuando existe un debate técnico legítimo sobre la fórmula de un indicador (por ejemplo, IPC con canasta ENGHo 2004-2005 frente a simulaciones con ENGHo 2017-2018, o pobreza monetaria INDEC frente a estimaciones de ODSA-UCA), la plataforma **no descarta una serie para imponer otra**. Ambas curvas deben poder superponerse en el mismo gráfico para que el usuario evalúe visualmente la brecha metodológica.

### 4.2. Regla de *Backtesting* Obligatorio
Toda serie nueva propuesta por la comunidad (Nivel B o C) debe incluir su serie histórica hacia atrás (mínimo 3 a 5 años de datos continuos, siempre que existan). Si un indicador surge en una coyuntura específica sin histórico comparable bajo gobiernos anteriores, la interfaz le asignará automáticamente la alerta: `Sin histórico comparable`.

### 4.3. Alertas de Empalme y Ruptura Metodológica
Queda prohibido graficar como una línea continua dos series que hayan sufrido un cambio de año base, modificación de canasta o intervención estadística (por ejemplo, IPC INDEC 2007–2015) sin señalizar el quiebre.
* Todo punto de ruptura debe renderizarse con una línea vertical punteada y un aviso técnico.
* El usuario debe poder elegir explícitamente entre ver la **serie oficial pura** o el **empalme con fuentes alternativas** (citando la fórmula de empalme).

### 4.4. Ficha de Sensibilidad y Puntos Ciegos
Cada archivo de metadatos de serie debe completar obligatoriamente tres campos visibles en la UI:
1. **Qué mide exactamente:** Definición operativa y cobertura geográfica/poblacional.
2. **Qué NO mide (Punto ciego):** Limitaciones conocidas (ej. subdeclaración de ingresos no laborales en la EPH, exclusión de población rural, rezago de publicación).
3. **Último cambio de fórmula:** Fecha y enlace al documento técnico oficial.

### 4.5. Estándar de Conversión (Super-Switch)
Todas las series monetarias deben especificar su unidad base y declarar las reglas exactas para su conversión en la interfaz:
* **Pesos constantes:** Deflactados mediante IPC Nacional empalmado (indicando mes base).
* **Dólares:** Indicando explícitamente el tipo de cambio utilizado (Oficial Mayorista BCRA A3500 o Contado con Liquidación / MEP).
* **% del PBI:** Calculado sobre PBI nominal anualizado o trimestral desestacionalizado del mismo período.

---

## 5. Uso de Inteligencia Artificial (Detector de Recortes)

El módulo de IA de la plataforma funciona estrictamente como un traductor **Text-to-Query** (de lenguaje natural a consultas estructuradas sobre la base de datos local).

* **Prohibición de generación numérica:** El modelo de lenguaje tiene prohibido redactar cifras económicas de memoria. Todos los números, variaciones porcentuales y fechas mostradas al usuario provienen directamente de los archivos JSON auditados del repositorio.
* **Etiquetas objetivas:** El sistema clasifica afirmaciones mediante alertas técnicas verificables (ej. `Recorte temporal: 3 meses`, `Dato nominal sin ajustar por inflación`, `Sin desestacionalizar`), nunca mediante juicios de valor políticos.
* **Enfoques económicos atribuidos:** Cuando un tablero incluya explicaciones causales sobre un fenómeno (ej. caída de actividad o aceleración inflacionaria), deberá presentar las distintas lecturas económicas en bloques separados, breves y estrictamente atribuidos a informes o publicaciones académicas con enlace verificable.

---

## 6. Gobernanza Open Source y Contribuciones

Al tratarse de un proyecto de código abierto sobre temas de alto debate público, la moderación de *Issues* y *Pull Requests* en GitHub se rige exclusivamente por criterios técnicos.

### 6.1. Cómo proponer una nueva serie (Pull Request)
Un PR para agregar o modificar un indicador será aprobado únicamente si incluye:
1. Script de ingesta reproducible (o archivo CSV/JSON con enlace verificable a la fuente primaria).
2. Ficha de metadatos completa (`Nivel de Rigor`, `Qué mide`, `Punto ciego`, `Último cambio`).
3. Cumplimiento de la regla de *backtesting* o declaración explícita de su ausencia.
4. Tests automáticos de validación de esquema (GitHub Actions) aprobados.

*Los Issues o PRs que soliciten eliminar una fuente válida por desacuerdo ideológico serán cerrados automáticamente remitiendo a la Sección 4.1 (Regla de Paralelismo).*

### 6.2. Notas de Contexto de la Comunidad
Los usuarios pueden proponer anotaciones sobre hitos específicos en las líneas de tiempo (ej. sanción de una ley, shock climático, cambio de régimen cambiario). Para ser aceptadas, las notas deben cumplir:
* **Cero adjetivos calificativos:** Redacción estrictamente descriptiva y fáctica.
* **Fuente primaria obligatoria:** Toda nota debe incluir un enlace verificable al Boletín Oficial, informe oficial, organismo internacional o publicación académica.

### 6.3. Versionado y Auditoría
Cualquier corrección en un script de transformación o cambio en una fuente se versiona mediante Git. El historial completo de modificaciones permanece público para garantizar la reproducibilidad científica de cualquier gráfico o tarjeta exportada en el pasado.
