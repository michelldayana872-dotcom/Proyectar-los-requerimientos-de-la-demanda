import React, { useState, useMemo, useRef } from 'react';
import {
  Printer,
  Copy,
  Check,
  FileSpreadsheet,
  BookOpen,
  FileText,
  Smartphone,
} from 'lucide-react';
import { SurveyDataset, DemandIndicators, HistoricalPeriodInput } from '../types/demand';
import { downloadAllTablesExcel } from '../utils/statisticalEngine';
import {
  calculateSampleSize,
  extractSurveyNumericVariables,
  calculateDescriptiveStats,
  calculateMovingAverages,
  calculateLeastSquares,
  calculatePearsonCorrelation,
  calculateFixedRateProjection,
  calculateVariableRateProjection,
  analyzeMarketSegmentation,
} from '../utils/senaMathEngine';
import { SimpleBarChart, SimpleLineChart } from './StatCharts';
import { QRCodeDisplay } from './QRCodeDisplay';
import { resolveMobileBaseUrl, buildShareUrl } from '../utils/shareLink';
import { SamplingConfigState } from './SamplingView';
import { DemandBalanceConfig } from './DemandAnalysisView';
import { GrowthProjectionConfig } from './ProjectionsView';

interface AcademicReportViewProps {
  dataset: SurveyDataset;
  indicators: DemandIndicators;
  samplingConfig: SamplingConfigState;
  historicalPeriods: HistoricalPeriodInput[];
  movingAvgWindow: number;
  growthConfig: GrowthProjectionConfig;
  balanceConfig: DemandBalanceConfig;
}

export const AcademicReportView: React.FC<AcademicReportViewProps> = ({
  dataset,
  indicators,
  samplingConfig,
  historicalPeriods,
  movingAvgWindow,
  growthConfig,
  balanceConfig,
}) => {
  const [copied, setCopied] = useState(false);
  const [institutionName, setInstitutionName] = useState('Servicio Nacional de Aprendizaje – SENA');
  const [authorName, setAuthorName] = useState('Equipo de Investigación de Mercados');
  const [instructorName, setInstructorName] = useState('Instructor Área de Estadística y Mercados');
  const reportRef = useRef<HTMLDivElement>(null);

  const samplingResult = useMemo(() => calculateSampleSize(samplingConfig), [samplingConfig]);
  const numericVars = useMemo(() => extractSurveyNumericVariables(dataset), [dataset]);
  const descriptiveList = useMemo(
    () => numericVars.map(v => calculateDescriptiveStats(v.values, v.label)),
    [numericVars]
  );

  const activeSeries = useMemo(
    () => historicalPeriods.map(p => ({ label: p.label, value: p.value })),
    [historicalPeriods]
  );
  const movingAvg = useMemo(
    () => calculateMovingAverages(activeSeries, movingAvgWindow),
    [activeSeries, movingAvgWindow]
  );
  const leastSquares = useMemo(
    () => calculateLeastSquares(activeSeries, growthConfig.horizonPeriods),
    [activeSeries, growthConfig.horizonPeriods]
  );

  const freqVar = numericVars.find(v => v.id === 'frequency_score');
  const needVar = numericVars.find(v => v.id === 'necessity_score');
  const pearsonFreqNeed = useMemo(
    () =>
      freqVar && needVar
        ? calculatePearsonCorrelation(needVar.values, freqVar.values, needVar.label, freqVar.label)
        : null,
    [freqVar, needVar]
  );

  const segmentation = useMemo(() => analyzeMarketSegmentation(dataset), [dataset]);
  const fixedSteps = useMemo(
    () =>
      calculateFixedRateProjection(
        growthConfig.initialPopulationPi,
        growthConfig.fixedRatePercent,
        growthConfig.horizonPeriods,
        'Año'
      ),
    [growthConfig]
  );
  const variableSteps = useMemo(
    () =>
      calculateVariableRateProjection(
        growthConfig.initialPopulationPi,
        growthConfig.variableRates,
        'Año'
      ),
    [growthConfig]
  );

  const perCapitaD = balanceConfig.targetPopulationP * balanceConfig.perCapitaConsumptionC;
  const currentDemand = Math.round(balanceConfig.targetPopulationP * (indicators.adoptionRate / 100));
  const potentialDemand = balanceConfig.targetPopulationP;
  const unsatisfiedDemand = Math.max(0, currentDemand - balanceConfig.availableSupply);
  const projectedDemandNext = Math.round(currentDemand * (1 + balanceConfig.projectedGrowthPercent / 100));

  const buildMarkdownReport = () => {
    let md = `# INFORME ACADÉMICO DE ANÁLISIS DE LA DEMANDA (SENA)
**Institución:** ${institutionName}
**Autores:** ${authorName}
**Instructor:** ${instructorName}
**Archivo fuente:** ${dataset.fileName}
**Fecha:** ${dataset.loadedAt}
**Muestra válida:** N = ${dataset.totalRecords} participantes

---

## 1. Portada y Ficha Técnica
- Proyecto: Sistema Inteligente de Análisis de la Demanda
- Instrumento: Encuesta estructurada en Google Forms (${dataset.questions.length} variables analizadas)

## 2. Introducción
El presente informe sistematiza las respuestas reales de ${dataset.totalRecords} participantes recolectadas mediante Google Forms para evaluar el conocimiento, frecuencia de uso, necesidad percibida, sensibilidad a la sustitución e implicaciones éticas de la demanda.

## 3. Objetivos
- **Objetivo General:** Analizar cuantitativa y cualitativamente la demanda a partir de resultados reales de encuesta y herramientas estadísticas.
- **Objetivos Específicos:** Depurar los datos recolectados, determinar el tamaño de muestra requerido, tabular frecuencias absolutas y relativas, aplicar promedios, mínimos cuadrados y correlación de Pearson, segmentar el mercado y formular proyecciones diferenciando observaciones de estimaciones.

## 4. Descripción de la Población y Muestra
- Tipo de población configurada: **${samplingResult.populationType.toUpperCase()}** (${samplingResult.populationN ? `N = ${samplingResult.populationN}` : 'N desconocido'})
- Fórmula aplicada: \`${samplingResult.formulaText}\`
- Sustitución: \`${samplingResult.substitutionText}\`
- Tamaño de muestra requerido (n): **${samplingResult.nRounded} encuestas** (exacto: ${samplingResult.nCalculated})
- Encuestas reales válidas procesadas: **${dataset.totalRecords}**

## 5. Metodología de Recolección y Limpieza
- Filas brutas originales: ${dataset.qualityReport.totalRawRows}
- Filas vacías eliminadas: ${dataset.qualityReport.emptyRowsRemoved}
- Duplicados eliminados: ${dataset.qualityReport.duplicateRowsRemoved}
- Respuestas atípicas detectadas: ${dataset.qualityReport.invalidCellsCount}
- Clasificación del cuestionario: ${dataset.qualityReport.closedQuestionsCount} cerrada(s), ${dataset.qualityReport.openQuestionsCount} abierta(s), ${dataset.qualityReport.mixedOrMultiQuestionsCount} mixta(s)/múltiple(s).

## 6. Tabulación Estadística
`;

    dataset.questions.forEach((q, i) => {
      md += `\n### Tabla ${i + 1}: ${q.title} (N=${q.validResponses})\n`;
      md += `| Categoría | fi | hi | % | Fi | % Acum |\n| :--- | :---: | :---: | :---: | :---: | :---: |\n`;
      q.table.forEach(r => {
        md += `| ${r.category} | ${r.count} | ${r.relativeFreq.toFixed(4)} | ${r.percentage}% | ${r.cumulativeFreq} | ${r.cumulativePercent}% |\n`;
      });
      md += `\n*Interpretación:* ${q.interpretation}\n`;
    });

    md += `
## 7. Análisis Estadístico (Promedios, Promedios Móviles, Mínimos Cuadrados y Pearson)
${descriptiveList.map(d => `- ${d.interpretation}`).join('\n')}
- **Mínimos Cuadrados:** ${leastSquares.equationText} (R² = ${(leastSquares.rSquared * 100).toFixed(1)}%)
- **Promedio Móvil (k=${movingAvgWindow}) próximo período:** ${movingAvg.nextPeriodForecast ?? 'N/A'}
${pearsonFreqNeed ? `- **Correlación de Pearson (Necesidad vs. Frecuencia):** r = ${pearsonFreqNeed.r} (${pearsonFreqNeed.interpretation})` : ''}

## 8. Segmentación de Mercados
${segmentation.criteria.map(c => `- **${c.title}:** ${c.collectedInSurvey ? c.interpretation : c.statusNote}`).join('\n')}

## 9. Gráficos y Tendencias
Representación visual interactiva sincronizada en la aplicación web y disponible en versión imprimible.

## 10. Análisis de la Demanda
- **Observado en la encuesta:** Adopción activa ${indicators.adoptionRate}% (${indicators.dailyUsageRate}% diario, ${indicators.occasionalUsageRate}% ocasional); Necesidad alta ${indicators.highNecessityRate}%; Afectación si desaparece ${indicators.totalNegativeImpactRate}%; Fricción ética ${indicators.ethicalConcernRate}%.
- **Estimaciones (D = P × C):** P = ${balanceConfig.targetPopulationP.toLocaleString()}, C = ${balanceConfig.perCapitaConsumptionC} -> D = ${perCapitaD.toLocaleString()} unidades.
- **Balance de Mercado:** Demanda Actual = ${currentDemand.toLocaleString()} | Demanda Potencial = ${potentialDemand.toLocaleString()} | Oferta Disponible = ${balanceConfig.availableSupply.toLocaleString()} | Demanda Insatisfecha = ${unsatisfiedDemand.toLocaleString()} | Demanda Proyectada (+${balanceConfig.projectedGrowthPercent}%) = ${projectedDemandNext.toLocaleString()}.

## 11. Proyecciones
- **Tasa Fija (${growthConfig.fixedRatePercent}%):** ${fixedSteps.map(s => `${s.periodLabel}: ${s.projectedValue}`).join(' | ')}
- **Tasas Variables:** ${variableSteps.map(s => `${s.periodLabel} (${s.ratePercent}%): ${s.projectedValue}`).join(' | ')}

## 12. Interpretación Integral
Los resultados observados confirman una adopción de ${indicators.adoptionRate}% liderada por ${indicators.topTool.name} (${indicators.topTool.percentage}%). Debe diferenciarse estrictamente el comportamiento observado en esta muestra frente a cualquier proyección futura, la cual depende de series históricas y supuestos del investigador.

## 13. Conclusiones
1. El ${indicators.adoptionRate}% de la muestra utiliza IA activamente (${indicators.dailyUsageRate}% diario).
2. ${indicators.topTool.name} (${indicators.topTool.percentage}%) y ${indicators.secondTool.name} (${indicators.secondTool.percentage}%) lideran el reconocimiento.
3. Un ${indicators.totalNegativeImpactRate}% reporta afectación moderada o severa si desapareciera la IA.
4. El ${indicators.ethicalConcernRate}% advierte uso excesivo o irresponsable en su entorno.

## 14. Recomendaciones
1. Implementar formación en verificación crítica de fuentes y uso ético.
2. Completar encuestas futuras con variables demográficas y socioeconómicas si se requiere segmentación de precios.
3. Registrar series históricas periódicas reales antes de proyectar ventas a largo plazo.
`;
    return md;
  };

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(buildMarkdownReport());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadWord = () => {
    if (!reportRef.current) return;
    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset="utf-8" />
        <title>Informe Académico SENA - Análisis de la Demanda</title>
        <style>
          body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #0f172a; line-height: 1.45; }
          h1 { font-size: 18pt; color: #1e3a8a; }
          h2 { font-size: 14pt; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 18px; }
          h3 { font-size: 12pt; color: #1e3a8a; margin-top: 12px; }
          table { border-collapse: collapse; width: 100%; margin: 10px 0; font-size: 9.5pt; }
          th, td { border: 1px solid #94a3b8; padding: 5px 8px; text-align: left; }
          th { background-color: #f1f5f9; font-weight: bold; }
          .num { text-align: right; font-family: Consolas, monospace; }
        </style>
      </head>
      <body>
        ${reportRef.current.innerHTML}
      </body>
      </html>
    `;
    const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Informe_Demanda_SENA_${dataset.fileName.replace(/[^a-zA-Z0-9]/g, '_')}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const qrUrl = buildShareUrl(resolveMobileBaseUrl(), 'informe-final');

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Toolbar */}
      <div className="no-print bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              <span>Informe Final Académico (14 Secciones · Metodología SENA)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Personalice los datos de portada y exporte a PDF, Word (.doc), Excel (.xlsx) o Markdown.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / PDF</span>
            </button>

            <button
              onClick={handleDownloadWord}
              className="px-3.5 py-2 bg-sky-700 hover:bg-sky-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Descargar Word (.doc)</span>
            </button>

            <button
              onClick={handleCopyMarkdown}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
              <span>{copied ? 'Copiado' : 'Markdown'}</span>
            </button>

            <button
              onClick={() => downloadAllTablesExcel(dataset)}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel (.xlsx)</span>
            </button>
          </div>
        </div>

        {/* Cover Customization Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
          <div>
            <label className="text-slate-600 font-semibold block mb-1">Institución / Programa:</label>
            <input
              type="text"
              value={institutionName}
              onChange={e => setInstitutionName(e.target.value)}
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="text-slate-600 font-semibold block mb-1">Aprendiz / Autores:</label>
            <input
              type="text"
              value={authorName}
              onChange={e => setAuthorName(e.target.value)}
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="text-slate-600 font-semibold block mb-1">Instructor Evaluador:</label>
            <input
              type="text"
              value={instructorName}
              onChange={e => setInstructorName(e.target.value)}
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* 14-SECTION REPORT DOCUMENT */}
      <div
        ref={reportRef}
        className="print-container bg-white rounded-2xl border border-slate-200 shadow-lg p-8 sm:p-12 text-slate-900 max-w-5xl mx-auto space-y-8"
      >
        {/* 1. PORTADA */}
        <section className="border-b-2 border-slate-900 pb-8 space-y-3 text-center sm:text-left">
          <div className="text-xs font-mono uppercase tracking-wider text-blue-800 font-bold">
            1. Portada · {institutionName}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 leading-tight">
            SISTEMA INTELIGENTE DE ANÁLISIS DE LA DEMANDA: ESTUDIO ESTADÍSTICO, SEGMENTACIÓN Y PROYECCIONES
          </h1>
          <p className="text-sm text-slate-700 font-medium">
            Procesamiento analítico de resultados reales recolectados mediante Google Forms
          </p>
          <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 border-t border-slate-200">
            <div><strong>Presentado por:</strong> {authorName}</div>
            <div><strong>Dirigido a:</strong> {instructorName}</div>
            <div><strong>Archivo de Datos:</strong> {dataset.fileName}</div>
            <div><strong>Muestra Válida Analizada:</strong> N = {dataset.totalRecords} participantes ({dataset.loadedAt})</div>
          </div>
        </section>

        {/* 2. INTRODUCCIÓN */}
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            2. Introducción
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed text-justify">
            El análisis riguroso de la demanda exige transformar datos primarios recolectados en campo en información estadística verificable. Este informe procesa las <strong>{dataset.totalRecords}</strong> respuestas reales válidas obtenidas a través de Google Forms, aplicando criterios académicos de depuración, diseño muestral, tabulación de frecuencias, medidas de tendencia central, mínimos cuadrados, correlación de Pearson, segmentación de mercados y modelación de proyecciones.
          </p>
        </section>

        {/* 3. OBJETIVOS */}
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            3. Objetivos del Estudio
          </h2>
          <div className="text-xs sm:text-sm text-slate-700 space-y-1.5">
            <p>
              <strong>Objetivo General:</strong> Analizar la demanda, preferencias, frecuencia de uso y necesidades de los encuestados mediante procedimientos estadísticos y proyecciones fundamentadas.
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Ejecutar limpieza y clasificación de preguntas abiertas y cerradas sobre el archivo importado.</li>
              <li>Calcular el tamaño muestral requerido según población finita, infinita y estratificada.</li>
              <li>Tabular frecuencias absolutas, relativas, porcentajes y distribuciones acumuladas.</li>
              <li>Aplicar promedios, promedios móviles, mínimos cuadrados, Pearson, segmentación y proyecciones de demanda diferenciando observación de estimación.</li>
            </ul>
          </div>
        </section>

        {/* 4. DESCRIPCIÓN DE LA POBLACIÓN Y MUESTRA */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            4. Descripción de la Población y Muestra
          </h2>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
            <div>
              <strong>Tipo de población y muestreo identificado:</strong> Población{' '}
              <span className="uppercase font-bold">{samplingResult.populationType}</span> · Muestreo{' '}
              <span className="uppercase font-bold">{samplingResult.samplingMethod.replace('_', ' ')}</span>
            </div>
            <div className="font-mono">Fórmula: {samplingResult.formulaText}</div>
            <div className="font-mono text-blue-900">Sustitución: {samplingResult.substitutionText}</div>
            <div>
              <strong>Resultado tamaño teórico de muestra:</strong> n = {samplingResult.nRounded} encuestas (exacto: {samplingResult.nCalculated}, confianza {samplingResult.confidenceLevel}%, error ±{samplingResult.marginError}%).
            </div>
            <div>
              <strong>Muestra efectiva recolectada en Google Forms:</strong> {dataset.totalRecords} participantes válidos.
            </div>
          </div>
        </section>

        {/* 5. METODOLOGÍA DE RECOLECCIÓN */}
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            5. Metodología de Recolección y Limpieza de Datos
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            La información fue recolectada mediante formulario digital en Google Forms y sometida a auditoría automatizada: de {dataset.qualityReport.totalRawRows} filas brutas se validaron <strong>{dataset.qualityReport.validRowsCount}</strong> registros (depurando {dataset.qualityReport.emptyRowsRemoved} filas vacías y {dataset.qualityReport.duplicateRowsRemoved} duplicados; detectando {dataset.qualityReport.invalidCellsCount} respuesta(s) atípica(s)). El instrumento consta de {dataset.qualityReport.closedQuestionsCount} pregunta(s) cerrada(s), {dataset.qualityReport.openQuestionsCount} abierta(s) y {dataset.qualityReport.mixedOrMultiQuestionsCount} mixta(s)/múltiple(s).
          </p>
        </section>

        {/* 6. TABULACIÓN */}
        <section className="space-y-5">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            6. Tabulación Estadística de Resultados
          </h2>

          {dataset.questions.map((q, idx) => (
            <div key={q.id} className="space-y-2">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                Tabla {idx + 1}: {q.title} (N = {q.validResponses} · {q.questionFormat.replace('_', ' ')})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-slate-300">
                  <thead className="bg-slate-100 font-bold text-slate-900">
                    <tr>
                      <th className="py-1.5 px-2.5 border border-slate-300">Categoría</th>
                      <th className="py-1.5 px-2.5 text-right border border-slate-300 font-mono">fi</th>
                      <th className="py-1.5 px-2.5 text-right border border-slate-300 font-mono">hi</th>
                      <th className="py-1.5 px-2.5 text-right border border-slate-300 font-mono">%</th>
                      <th className="py-1.5 px-2.5 text-right border border-slate-300 font-mono">Fi</th>
                      <th className="py-1.5 px-2.5 text-right border border-slate-300 font-mono">% Acum</th>
                    </tr>
                  </thead>
                  <tbody>
                    {q.table.map((r, rIdx) => (
                      <tr key={rIdx}>
                        <td className="py-1.5 px-2.5 border border-slate-200">{r.category}</td>
                        <td className="py-1.5 px-2.5 text-right font-mono tabular-nums border border-slate-200">{r.count}</td>
                        <td className="py-1.5 px-2.5 text-right font-mono tabular-nums border border-slate-200">{r.relativeFreq.toFixed(4)}</td>
                        <td className="py-1.5 px-2.5 text-right font-mono tabular-nums font-bold border border-slate-200">{r.percentage}%</td>
                        <td className="py-1.5 px-2.5 text-right font-mono tabular-nums border border-slate-200">{r.cumulativeFreq}</td>
                        <td className="py-1.5 px-2.5 text-right font-mono tabular-nums border border-slate-200">{r.cumulativePercent}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-600">{q.interpretation}</p>
            </div>
          ))}
        </section>

        {/* 7. ANÁLISIS ESTADÍSTICO */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            7. Análisis Estadístico (Promedios, Promedios Móviles, Mínimos Cuadrados y Pearson)
          </h2>
          <div className="space-y-2 text-xs text-slate-700">
            {descriptiveList.map((d, i) => (
              <p key={i}>• {d.interpretation}</p>
            ))}
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 font-mono space-y-1">
              <div>Mínimos Cuadrados: {leastSquares.equationText} (R² = {(leastSquares.rSquared * 100).toFixed(1)}%)</div>
              <div>Promedio Móvil (k={movingAvgWindow}) próximo período: {movingAvg.nextPeriodForecast ?? 'N/A'}</div>
              {pearsonFreqNeed && (
                <div>
                  Correlación de Pearson (Necesidad vs. Frecuencia): r = {pearsonFreqNeed.r} (sin confundir correlación con causalidad)
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 8. SEGMENTACIÓN */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            8. Segmentación de Mercados
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {segmentation.criteria.map(c => (
              <div key={c.key} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900">
                  {c.title} ({c.collectedInSurvey ? 'Recolectada' : 'No recolectada'})
                </div>
                <p className="text-slate-600">
                  {c.collectedInSurvey ? c.interpretation : c.statusNote}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 9. GRÁFICOS */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            9. Gráficos y Tendencias
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {dataset.questions[0] && (
              <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="text-xs font-bold text-slate-800">{dataset.questions[0].shortTitle}</div>
                <SimpleBarChart data={dataset.questions[0].table.slice(0, 6)} horizontal={true} />
              </div>
            )}
            {leastSquares.rows.length >= 2 && (
              <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="text-xs font-bold text-slate-800">Tendencia Mínimos Cuadrados ({leastSquares.equationText})</div>
                <SimpleLineChart
                  labels={[
                    ...leastSquares.rows.map(r => r.periodLabel),
                    ...leastSquares.futureProjections.map(f => `X=${f.x}`),
                  ]}
                  series={[
                    {
                      name: 'Histórico',
                      color: '#1e3a8a',
                      values: [
                        ...leastSquares.rows.map(r => r.y),
                        ...leastSquares.futureProjections.map(() => null),
                      ],
                    },
                    {
                      name: 'Recta Ajustada',
                      color: '#0284c7',
                      dashed: true,
                      values: [
                        ...leastSquares.rows.map(r => r.yHat),
                        ...leastSquares.futureProjections.map(f => f.projectedY),
                      ],
                    },
                  ]}
                />
              </div>
            )}
          </div>
        </section>

        {/* 10. ANÁLISIS DE LA DEMANDA */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            10. Análisis de la Demanda (Observado vs. Estimaciones)
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <strong>[Datos Reales Observados · N={dataset.totalRecords}]:</strong> En el grupo encuestado se registra una adopción activa del {indicators.adoptionRate}% ({indicators.dailyUsageRate}% diario y {indicators.occasionalUsageRate}% ocasional); {indicators.highNecessityRate}% considera la IA muy necesaria; {indicators.totalNegativeImpactRate}% reporta afectación si dejara de existir y {indicators.ethicalConcernRate}% advierte uso irresponsable. Margen de error teórico de esta muestra (p=q=50%, 95% conf.): <strong>±{Number((1.96 * Math.sqrt(0.25 / Math.max(1, dataset.totalRecords)) * 100).toFixed(1))}%</strong>.
          </p>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono space-y-1">
            <div>[Estimación con Supuestos] Demanda Per Cápita (D = P × C): D = {balanceConfig.targetPopulationP.toLocaleString()} × {balanceConfig.perCapitaConsumptionC} = {perCapitaD.toLocaleString()}</div>
            <div>[Estimación] Demanda Actual: {currentDemand.toLocaleString()} | Demanda Potencial: {potentialDemand.toLocaleString()} | Oferta Ingresada: {balanceConfig.availableSupply.toLocaleString()} | Demanda Insatisfecha: {unsatisfiedDemand.toLocaleString()}</div>
          </div>
        </section>

        {/* 11. PROYECCIONES */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            11. Proyecciones de Población y Demanda (Estimaciones bajo Supuestos)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-slate-300">
              <thead className="bg-slate-100 font-bold">
                <tr>
                  <th className="py-1.5 px-2.5 border border-slate-300">Período</th>
                  <th className="py-1.5 px-2.5 text-right border border-slate-300 font-mono">Tasa Fija ({growthConfig.fixedRatePercent}%)</th>
                  <th className="py-1.5 px-2.5 text-right border border-slate-300 font-mono">Tasas Variables</th>
                  <th className="py-1.5 px-2.5 text-right border border-slate-300 font-mono">Mínimos Cuadrados</th>
                </tr>
              </thead>
              <tbody>
                {fixedSteps.map((s, idx) => (
                  <tr key={s.step}>
                    <td className="py-1.5 px-2.5 border border-slate-200">{s.periodLabel}</td>
                    <td className="py-1.5 px-2.5 text-right font-mono tabular-nums border border-slate-200">{s.projectedValue.toLocaleString()}</td>
                    <td className="py-1.5 px-2.5 text-right font-mono tabular-nums border border-slate-200">
                      {variableSteps[idx] ? `${variableSteps[idx].projectedValue.toLocaleString()} (${variableSteps[idx].ratePercent}%)` : '-'}
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-mono tabular-nums border border-slate-200">
                      {leastSquares.futureProjections[idx]?.projectedY.toLocaleString() ?? '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-amber-900 bg-amber-50 p-3 rounded border border-amber-200">
            <strong>Advertencia Metodológica y Margen de Error:</strong> Con N={dataset.totalRecords} encuestados, el margen de error asciende a ±{Number((1.96 * Math.sqrt(0.25 / Math.max(1, dataset.totalRecords)) * 100).toFixed(1))}% (95% confianza). Además, una encuesta de preferencias no equivale a demanda monetaria real; los escenarios proyectados dependen exclusivamente de los supuestos ingresados y no representan cifras censales del mercado total.
          </p>
        </section>

        {/* 12. INTERPRETACIÓN */}
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            12. Interpretación Integral
          </h2>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed text-justify">
            Dentro de la muestra analizada (N={dataset.totalRecords}), se observa una adopción activa del {indicators.adoptionRate}%, destacando en mención múltiple explícita {indicators.topTool.name} ({indicators.topTool.percentage}% de los encuestados) y {indicators.secondTool.name} ({indicators.secondTool.percentage}%). El principal valor reportado corresponde a la agilización de tareas y resolución de dudas, mientras el principal factor de fricción es la preocupación ética ({indicators.ethicalConcernRate}%). Estas proporciones describen exclusivamente al grupo participante y deben interpretarse considerando su margen de error (±{Number((1.96 * Math.sqrt(0.25 / Math.max(1, dataset.totalRecords)) * 100).toFixed(1))}%).
          </p>
        </section>

        {/* 13. CONCLUSIONES */}
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            13. Conclusiones
          </h2>
          <ol className="list-decimal list-inside text-xs sm:text-sm text-slate-800 space-y-1.5">
            <li>Se procesaron de manera consistente {dataset.totalRecords} registros válidos en todos los módulos del sistema tras verificar duplicados, vacíos y respuestas atípicas.</li>
            <li>En el grupo evaluado, la adopción activa es del {indicators.adoptionRate}% ({indicators.dailyUsageRate}% uso diario y {indicators.occasionalUsageRate}% ocasional); por el tamaño muestral (n={dataset.totalRecords}), este resultado no se generaliza automáticamente a toda la población.</li>
            <li>En la pregunta de selección múltiple, {indicators.topTool.name} ({indicators.topTool.percentage}%) y {indicators.secondTool.name} ({indicators.secondTool.percentage}%) concentran la mayor frecuencia de mención explícita entre los encuestados, manteniéndose separadas las respuestas globales ("Todas" / "Solo esas").</li>
            <li>El {indicators.totalNegativeImpactRate}% de los participantes reportó afectación moderada o severa si dejara de usar IA, lo cual evidencia percepción de utilidad funcional en la muestra.</li>
            <li>El {indicators.ethicalConcernRate}% advierte un uso excesivo o irresponsable en su entorno, señalando la necesidad de formación ética y validación crítica.</li>
          </ol>
        </section>

        {/* 14. RECOMENDACIONES */}
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 border-b border-slate-200 pb-1">
            14. Recomendaciones
          </h2>
          <ul className="list-disc list-inside text-xs sm:text-sm text-slate-800 space-y-1.5">
            <li>Ampliar la muestra conforme al cálculo estadístico del módulo de Muestreo si se desea reducir el margen de error por debajo de ±5% y generalizar a una población amplia.</li>
            <li>Diseñar programas formativos sobre uso ético, validación de fuentes y pensamiento crítico en IA.</li>
            <li>Incorporar variables geográficas, demográficas, socioeconómicas y disposición de pago en futuras encuestas para sustentar segmentaciones y proyecciones TAM/SAM/SOM con datos primarios reales.</li>
            <li>Mantener registro histórico periódico real para calibrar modelos de mínimos cuadrados y promedios móviles.</li>
          </ul>
        </section>

        {/* QR Annex */}
        <section className="pt-6 border-t border-slate-200">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
            <QRCodeDisplay value={qrUrl} size={104} alt="QR de acceso al informe" />
            <div className="space-y-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Smartphone className="w-4 h-4 text-blue-600" />
                <span>Anexo Digital Interactivo (Código QR Móvil)</span>
              </div>
              <p className="text-xs text-slate-600">
                Escanee el código QR para explorar tabulaciones, gráficos, muestreo, estadística y proyecciones en tiempo real.
              </p>
              <a
                href={qrUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-[11px] font-mono text-blue-700 underline break-all"
              >
                {qrUrl}
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
