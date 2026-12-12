# MANUAL DE USUARIO Y GUÍA PEDAGÓGICA (SENA)
## SISTEMA INTELIGENTE DE ANÁLISIS DE LA DEMANDA
### Estadística, Análisis de Mercados, Muestreo, Segmentación y Proyecciones a partir de Google Forms / Excel

---

## 1. INTRODUCCIÓN Y PROPÓSITO DEL SISTEMA

El **Sistema Inteligente de Análisis de la Demanda** es una herramienta académica y analítica diseñada para transformar encuestas recopiladas mediante **Google Forms**, **Google Sheets** o **Microsoft Excel** (`.csv` y `.xlsx`) en un estudio estadístico y de mercado completo.

Todos los cálculos, tablas, gráficos, segmentaciones, correlaciones, balances de demanda y el informe final de 14 secciones se calculan **dinámicamente** a partir de los registros activos cargados en el sistema (incluida la encuesta base adjunta de 28 registros reales).

---

## 2. ARQUITECTURA DE LOS 10 MÓDULOS DE LA APLICACIÓN

1. **Inicio:** Panel ejecutivo con indicadores dinámicos (tamaño de muestra $N$, conocimiento/uso, uso frecuente, nivel de necesidad, alerta ética y embudo de demanda), además de enlace y código QR móvil.
2. **Cargar datos:** Importación de archivos `.csv` y `.xlsx`, auditoría de **limpieza de datos** (filas vacías, registros duplicados, celdas vacías y respuestas atípicas), identificación de preguntas abiertas vs. cerradas y previsualización de respuestas reales.
3. **Muestreo:** Calculadora interactiva de tamaño de muestra para **población finita**, **población infinita** y **muestreo estratificado proporcional** ($n_h = (N_h/N)\times n$), mostrando fórmula, sustitución de valores, procedimiento y resultado.
4. **Tabulación:** Tablas estadísticas automáticas con frecuencia absoluta ($f_i$), frecuencia relativa ($h_i = f_i/N$), porcentaje ($\%$), frecuencia acumulada ($F_i$), porcentaje acumulado ($\%_{acum}$) y clústeres temáticos dinámicos para preguntas abiertas.
5. **Estadística:** Medidas de tendencia central y dispersión (media, mediana, moda, desviación estándar), tabla de **Promedios Móviles** ($k$ períodos), **Mínimos Cuadrados** ($Y = a + bX$ con sumatorias $\sum X, \sum Y, \sum XY, \sum X^2$) y **Correlación de Pearson** ($r$) con interpretación sin confundir correlación con causalidad.
6. **Segmentación:** Evaluación automática de criterios geográficos, demográficos, socioeconómicos, preferencias, comportamiento, frecuencia de uso y necesidades del consumidor a partir de las columnas reales del archivo, más cruce **Frecuencia de Uso × Nivel de Necesidad**.
7. **Gráficos:** Diagramas de barras verticales, barras horizontales, circulares (pie), donas, líneas, comparativos agrupados y gráfico de tendencia de serie histórica.
8. **Análisis de demanda:** Necesidades detectadas, demanda per cápita ($D = P \times C$), cálculo de demanda actual, potencial, oferta disponible, demanda insatisfecha y matriz FODA dinámica.
9. **Proyecciones:** Proyección de población y demanda con **tasa fija** ($P_f = P_i(1+r)^t$), **tasas variables** ($P_f = P_i\prod(1+r_i)$), promedios móviles, mínimos cuadrados, simulador TAM/SAM/SOM y evaluación de métodos de pronóstico, diferenciando respuestas observadas de estimaciones proyectadas.
10. **Informe final:** Documento académico de **14 secciones** (Portada, Título, Objetivos, Metodología, Población y muestra, Instrumento, Tabulación, Gráficos, Análisis estadístico, Segmentación, Análisis de demanda, Proyecciones, Conclusiones y Recomendaciones) exportable a **Word (`.doc`)**, **PDF / Impresión**, **Markdown** y **Excel (`.xlsx`)**.

---

## 3. GUÍA PARA EL ROL DE INSTRUCTOR

- **Control de Calidad de Datos:** En *Cargar datos*, revise con los aprendices el reporte de limpieza para distinguir entre registros válidos, respuestas vacías, duplicadas o atípicas (como respuestas que no responden a la escala solicitada).
- **Verificación de Fórmulas de Muestreo:** En *Muestreo*, solicite al grupo ajustar $N$, nivel de confianza ($Z$), margen de error ($e$), $p$ y $q$, comprobando si aplica fórmula finita o infinita y cómo se asignan los estratos.
- **Validación de Tabulación y Regresión:** En *Tabulación* y *Estadística*, verifique que $\sum f_i = N$, $\sum h_i = 1.0000$, $\sum \% = 100.0\%$, y compruebe paso a paso las sumatorias de mínimos cuadrados ($\sum X, \sum Y, \sum XY, \sum X^2$) y la interpretación correcta de Pearson ($r$).
- **Rigor en Proyecciones y Segmentación:** Recalque que el sistema nunca inventa series históricas ni variables demográficas inexistentes en la encuesta; si faltan datos, deben declararse explícitamente o ingresarse como serie observada real antes de proyectar.

---

## 4. GUÍA PARA EL ROL DE APRENDIZ

1. **Importe o revise su encuesta:** Cargue su archivo `.csv` o `.xlsx` desde Google Forms o use la muestra base real de 28 registros en *Cargar datos*.
2. **Calcule su muestra:** Defina su población objetivo y margen de error en *Muestreo* y compare la muestra teórica contra los encuestados efectivos.
3. **Analice tablas y gráficos:** Explore *Tabulación*, *Segmentación* y *Gráficos* para identificar frecuencias, porcentajes acumulados, citas reales y el cruce entre uso y necesidad.
4. **Modele demanda y proyecciones:** Ingrese sus parámetros reales en *Análisis de demanda* ($D = P \times C$, oferta disponible) y en *Proyecciones* (tasa fija, tasas variables o períodos históricos reales).
5. **Exporte su entrega final:** Abra *Informe final*, personalice centro de formación, autores e instructor, y descargue su documento en Word (`.doc`), PDF o Excel (`.xlsx`).

---

## 5. GUÍA PARA EL ROL DE COORDINADOR ACADÉMICO

- **Diagnóstico Institucional:** Consulte en *Inicio* y *Análisis de demanda* los indicadores calculados en tiempo real sobre adopción, necesidad y alerta ética.
- **Balance Oferta vs. Demanda Insatisfecha:** Utilice la estimación de demanda actual, potencial y oferta disponible para sustentar decisiones de capacitación, infraestructura y lineamientos éticos.
- **Auditoría Metodológica y QR:** Verifique en *Informe final* que los proyectos formativos cumplan las 14 secciones exigidas y utilice el módulo de **Código QR** para compartir y revisar análisis desde dispositivos móviles.

---

## 6. ASISTENCIA CON INTELIGENCIA ARTIFICIAL Y COMPARTICIÓN MÓVIL

- **Análisis IA:** Disponible en el encabezado y en tablas/gráficos mediante conexión segura en el servidor (`@google/genai`) con respaldo heurístico dinámico sobre las cifras reales del archivo activo.
- **Código QR y Enlace Móvil:** Permite generar un enlace directo (con instantánea opcional en servidor para archivos subidos) para abrir cualquier módulo desde la cámara del teléfono.

---

*Manual actualizado del proyecto "Sistema Inteligente de Análisis de la Demanda – SENA".*

