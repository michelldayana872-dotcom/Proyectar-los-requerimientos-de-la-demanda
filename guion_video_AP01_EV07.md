# GUION DE VIDEO Y DEMOSTRACIÓN DEL PROTOTIPO
## Evidencia AP01_EV07 – Sistema Inteligente de Análisis de la Demanda (SENA)

**Duración sugerida:** 5 a 7 minutos  
**Formato recomendado:** Grabación de pantalla con cámara o voz en off mostrando la aplicación en vivo en el navegador.

---

## 1. PREPARACIÓN ANTES DE GRABAR (CÓMO DEMOSTRAR EL SISTEMA)

1. Abra la aplicación en pantalla completa y asegúrese de que esté cargada la encuesta base real (`Untitled_form__Responses__b74c237b.csv`) con **28 participantes válidos**.
2. Tenga a la mano (opcional) otro archivo `.csv` o `.xlsx` de prueba para demostrar en vivo en **Cargar datos** que las tablas, gráficas e indicadores se recalculan automáticamente al cambiar el archivo, y luego pulse el botón de **Restaurar encuesta original** para regresar a los 28 registros reales.
3. Siga el recorrido por pestañas en este orden: **Inicio → Cargar datos → Tabulación → Gráficos → Muestreo / Estadística / Segmentación → Análisis de demanda → Proyecciones → Informe final**.

---

## 2. GUION COMPLETO POR ESCENAS

### Escena 1: Presentación del Proyecto y Objetivo (0:00 – 0:50)
**En pantalla:** Pestaña **Inicio** (Hero superior y tarjetas KPI).  
**Qué decir:**
> *"Cordial saludo, instructor. En esta evidencia AP01_EV07 presento el prototipo funcional corregido del **Sistema Inteligente de Análisis de la Demanda**, desarrollado para transformar respuestas reales exportadas desde Google Forms o Excel en información estadística organizada, gráficos sincronizados, cálculo muestral, análisis de demanda y proyecciones académicas.*  
> *El objetivo del proyecto es ayudar a comprender las necesidades, frecuencia de uso, herramientas conocidas y fricciones éticas de los encuestados sin cometer errores manuales ni inconsistencias entre los módulos."*

---

### Escena 2: Verificación de los 28 Encuestados y Limpieza de Datos (0:50 – 1:40)
**En pantalla:** Hacer clic en la pestaña **Cargar datos**, señalar el panel **"Auditoría y Limpieza de Datos"** y la tabla **"Identificación de Preguntas (Abierta vs. Cerrada)"**.  
**Qué decir:**
> *"Para garantizar consistencia total, el sistema audita las filas originales del archivo CSV. Aquí verificamos que la base real contiene **28 filas brutas y 28 registros válidos** (0 filas vacías y 0 registros duplicados). Además, el módulo clasifica cada pregunta como cerrada, abierta o de selección múltiple y detecta 1 respuesta atípica en la pregunta de frecuencia, manteniendo siempre **N = 28 participantes** unificado en todo el prototipo.*  
> *(Demostración en vivo): Si cargo otro archivo CSV o Excel desde este botón, o si activo/desactivo la limpieza, todos los porcentajes, gráficas e indicadores se recalculan automáticamente."*

---

### Escena 3: Tabulaciones y Aclaración de Selección Múltiple (1:40 – 2:45)
**En pantalla:** Ir a la pestaña **Tabulación**, mostrar **P1 (Herramientas)** y **P2 (Frecuencia)**.  
**Qué decir:**
> *"En el módulo de **Tabulación**, cada pregunta se calcula dinámicamente con frecuencia absoluta ($f_i$), frecuencia relativa ($h_i = f_i / N$), porcentaje ($\%$), frecuencia acumulada ($F_i$) y porcentaje acumulado ($\%_{acum}$).*  
> *Es muy importante destacar la corrección en la **Pregunta 1**, que es de **selección múltiple**: sobre N = 28 personas se registraron 73 menciones en total. El porcentaje se calcula como personas que nombraron la herramienta dividido entre 28 encuestados, y por separado se muestran las respuestas globales 'Todas' (3 personas) y 'Solo esas' (1 persona) para no inflar marcas. Así, **ChatGPT obtiene 19 personas (67.9%)** y **Gemini obtiene 17 personas (60.7%)**.*  
> *En la **Pregunta 2**, de los 28 encuestados: 10 la usan a diario (35.7%), 16 a veces (57.1%), 1 pocas veces (3.6%) y 1 dio una respuesta atípica fuera de escala (3.6%), sumando exactamente **28 participantes y 100.0%**."*

---

### Escena 4: Gráficos Sincronizados, Embudo de Madurez, Índice Sintético y Fricción (2:45 – 4:00)
**En pantalla:** Mostrar brevemente **Gráficos** (cambiando de barras horizontales a circular/líneas) y volver a **Inicio** para señalar el **Embudo de Madurez**, el **Índice Sintético (NDS)** y las tarjetas de **Fricción Ética**.  
**Qué decir:**
> *"En **Gráficos**, las barras y tortas leen exactamente la misma tabla que Tabulación: ChatGPT marca 67.9% y Gemini 60.7%, eliminando por completo las contradicciones anteriores.*  
> *Volviendo a **Inicio**, observamos el **Embudo de Madurez de la Demanda**, ya unificado sobre **N = 28**:*  
> *- Participantes válidos: **28 / 28 (100%)**.*  
> *- Uso activo (diario + ocasional): **96.4%** (27 de 28 encuestados).*  
> *- Uso intensivo diario: **35.7%** (10 de 28).*  
> *- Impacto severo si desaparece la IA: **32.1%** (9 de 28).*  
> *Debajo vemos el **Índice Sintético de Demanda (NDS)**, calculado transparentemente como `0.30(96.4) + 0.40(39.3) + 0.30(35.7) = 55.4 / 100 puntos`.*  
> *Y en las tarjetas inferiores observamos los **Indicadores de Fricción**: un **64.3%** reporta afectación moderada o severa si dejara de existir la IA, y un **78.6%** (22 de 28) advierte un uso excesivo o irresponsable en su entorno."*

---

### Escena 5: Muestreo, Estadística, Segmentación y Análisis de la Demanda (4:00 – 5:00)
**En pantalla:** Recorrido rápido por **Muestreo**, **Estadística**, **Segmentación** y detenerse en **Análisis de demanda** (`D = P × C`).  
**Qué decir:**
> *"El prototipo también incluye cálculo de **Muestreo** (finita, infinita y estratificada), **Estadística** (promedios, promedio móvil, mínimos cuadrados y correlación de Pearson) y **Segmentación** (declarando con honestidad qué variables no fueron recolectadas en la encuesta).*  
> *En **Análisis de demanda** se separan explícitamente los resultados observados en los 28 encuestados de las estimaciones teóricas mediante demanda per cápita ($D = P \times C$), oferta disponible y demanda insatisfecha."*

---

### Escena 6: TAM, SAM, SOM con Margen de Error y Conclusiones Prudentes (5:00 – 6:15)
**En pantalla:** Pestaña **Proyecciones** (tarjetas TAM/SAM/SOM y advertencia de margen de error) y luego pestaña **Informe final** (sección 13 y botones de exportación Word/PDF/Excel/QR).  
**Qué decir:**
> *"En **Proyecciones**, al simular **TAM, SAM y SOM**, el sistema etiqueta qué dato es un supuesto ingresado manualmente, qué dato es real de la encuesta y calcula automáticamente el **margen de error de trabajar con n = 28 personas**, que asciende a **±18.5%** (al 95% de confianza).*  
> *Finalmente, en **Informe final** se consolidan las 14 secciones académicas listas para exportar en Word, PDF o Excel y compartir mediante Código QR. Como **conclusiones prudentes**: los datos muestran dentro de este grupo específico de 28 encuestados una alta adopción de uso (96.4%), preferencia explícita por ChatGPT (67.9%) y Gemini (60.7%) y una preocupación ética importante (78.6%); sin embargo, debido al margen de error (±18.5%) y a que es una muestra exploratoria no probabilística, estos hallazgos no se generalizan como verdad absoluta de toda la población sino que sirven de base para ampliar la muestra en una fase posterior. Muchas gracias."*
