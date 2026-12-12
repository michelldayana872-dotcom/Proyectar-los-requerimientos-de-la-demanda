import React, { useState, useMemo } from 'react';
import {
  Sigma,
  TrendingUp,
  Activity,
  GitCommitHorizontal,
  Plus,
  Trash2,
  AlertCircle,
  Info,
} from 'lucide-react';
import { SurveyDataset, HistoricalPeriodInput } from '../types/demand';
import {
  extractSurveyNumericVariables,
  calculateDescriptiveStats,
  calculateMovingAverages,
  calculateLeastSquares,
  calculatePearsonCorrelation,
  detectDatasetTemporalStructure,
} from '../utils/senaMathEngine';
import { SimpleLineChart } from './StatCharts';

interface StatisticsViewProps {
  dataset: SurveyDataset;
  historicalPeriods: HistoricalPeriodInput[];
  onChangeHistoricalPeriods: (next: HistoricalPeriodInput[]) => void;
  movingAvgWindow: number;
  onChangeMovingAvgWindow: (k: number) => void;
}

export const StatisticsView: React.FC<StatisticsViewProps> = ({
  dataset,
  historicalPeriods,
  onChangeHistoricalPeriods,
  movingAvgWindow,
  onChangeMovingAvgWindow,
}) => {
  const numericVars = useMemo(() => extractSurveyNumericVariables(dataset), [dataset]);
  const temporalInfo = useMemo(() => detectDatasetTemporalStructure(dataset), [dataset]);

  const [pearsonVarXId, setPearsonVarXId] = useState<string>('necessity_score');
  const [pearsonVarYId, setPearsonVarYId] = useState<string>('frequency_score');
  const [pearsonSource, setPearsonSource] = useState<'encuesta' | 'serie_historica'>('encuesta');

  const descriptiveList = useMemo(
    () => numericVars.map(v => calculateDescriptiveStats(v.values, v.label)),
    [numericVars]
  );

  // Use real CSV time-series if multi-date, otherwise user-supplied historicalPeriods
  const activeSeries = useMemo(() => {
    if (!temporalInfo.isCrossSectional && temporalInfo.dateSeries.length >= 3) {
      return temporalInfo.dateSeries;
    }
    return historicalPeriods.map(p => ({ label: p.label, value: p.value }));
  }, [temporalInfo, historicalPeriods]);

  const hasValidSeries = activeSeries.length >= 2 && activeSeries.some(s => s.value > 0);

  const movingAvgResult = useMemo(
    () => calculateMovingAverages(activeSeries, movingAvgWindow),
    [activeSeries, movingAvgWindow]
  );

  const leastSquaresResult = useMemo(
    () => calculateLeastSquares(activeSeries, 3),
    [activeSeries]
  );

  const pearsonResult = useMemo(() => {
    if (pearsonSource === 'serie_historica') {
      const xs = activeSeries.map((_, idx) => idx + 1);
      const ys = activeSeries.map(s => s.value);
      return calculatePearsonCorrelation(xs, ys, 'Período (X)', 'Demanda Histórica (Y)');
    }
    const vx = numericVars.find(v => v.id === pearsonVarXId) || numericVars[0];
    const vy = numericVars.find(v => v.id === pearsonVarYId) || numericVars[1] || numericVars[0];
    if (!vx || !vy) {
      return calculatePearsonCorrelation([], [], 'Variable X', 'Variable Y');
    }
    return calculatePearsonCorrelation(vx.values, vy.values, vx.label, vy.label);
  }, [pearsonSource, activeSeries, numericVars, pearsonVarXId, pearsonVarYId]);

  const handleUpdatePeriod = (id: string, field: 'label' | 'value', val: string) => {
    const updated = historicalPeriods.map(p => {
      if (p.id !== id) return p;
      if (field === 'label') return { ...p, label: val };
      return { ...p, value: Math.max(0, Number(val) || 0) };
    });
    onChangeHistoricalPeriods(updated);
  };

  const handleAddPeriod = () => {
    const nextNum = historicalPeriods.length + 1;
    onChangeHistoricalPeriods([
      ...historicalPeriods,
      { id: `per_${Date.now()}`, label: `Período ${nextNum}`, value: 0 },
    ]);
  };

  const handleRemovePeriod = (id: string) => {
    if (historicalPeriods.length <= 2) return;
    onChangeHistoricalPeriods(historicalPeriods.filter(p => p.id !== id));
  };

  const handleLoadPracticeSeries = () => {
    onChangeHistoricalPeriods([
      { id: 'p1', label: '2022', value: 120 },
      { id: 'p2', label: '2023', value: 165 },
      { id: 'p3', label: '2024', value: 210 },
      { id: 'p4', label: '2025', value: 275 },
      { id: 'p5', label: '2026', value: 340 },
    ]);
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sigma className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">
              Medidas y Métodos Estadísticos Aplicados
            </h2>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Promedios descriptivos sobre la encuesta real, promedios móviles, mínimos cuadrados (Y = a + bX) y correlación de Pearson (r).
          </p>
        </div>

        <div className="text-xs text-slate-600 bg-slate-50 px-3.5 py-2 rounded-lg border border-slate-200 font-mono tabular-nums">
          Variables numéricas/ordinales de encuesta: <strong>{numericVars.length}</strong>
        </div>
      </div>

      {/* SECTION 1: PROMEDIOS SOBRE DATOS REALES DE LA ENCUESTA */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-bold text-base text-slate-900">
            1. Promedios y Medidas de Tendencia Central (Encuesta Activa: N = {dataset.totalRecords})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Cálculo automático sobre las {dataset.totalRecords} respuestas reales (codificación ordinal y conteo discreto de herramientas).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                <th className="py-2.5 px-3 font-bold border border-slate-200">Variable Analizada</th>
                <th className="py-2.5 px-3 font-bold text-right border border-slate-200 font-mono">n</th>
                <th className="py-2.5 px-3 font-bold text-right border border-slate-200 font-mono">Promedio (x̄)</th>
                <th className="py-2.5 px-3 font-bold text-right border border-slate-200 font-mono">Mediana</th>
                <th className="py-2.5 px-3 font-bold text-right border border-slate-200 font-mono">Moda</th>
                <th className="py-2.5 px-3 font-bold text-right border border-slate-200 font-mono">Desv. Est. (s)</th>
                <th className="py-2.5 px-3 font-bold text-right border border-slate-200 font-mono">Mín / Máx</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {descriptiveList.map((stat, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 border border-slate-200">
                    <div className="font-semibold text-slate-900">{stat.variableName}</div>
                    <div className="text-[11px] text-slate-500">{numericVars[idx]?.scaleDescription}</div>
                  </td>
                  <td className="py-2.5 px-3 border border-slate-200 text-right font-mono tabular-nums">
                    {stat.n}
                  </td>
                  <td className="py-2.5 px-3 border border-slate-200 text-right font-mono tabular-nums font-bold text-blue-900">
                    {stat.mean.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 border border-slate-200 text-right font-mono tabular-nums">
                    {stat.median.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 border border-slate-200 text-right font-mono tabular-nums">
                    {stat.mode !== null ? stat.mode : 'N/A'}
                  </td>
                  <td className="py-2.5 px-3 border border-slate-200 text-right font-mono tabular-nums">
                    {stat.stdDev.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 border border-slate-200 text-right font-mono tabular-nums text-slate-600">
                    {stat.min} / {stat.max}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {descriptiveList.slice(0, 4).map((stat, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed">
              {stat.interpretation}
            </div>
          ))}
        </div>
      </div>

      {/* HISTORICAL SERIES INPUT BAR (NO FABRICATED SERIES) */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-base text-slate-900">
              Serie Histórica para Promedios Móviles y Mínimos Cuadrados
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">{temporalInfo.explanation}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadPracticeSeries}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium transition cursor-pointer"
            >
              Cargar ejemplo didáctico editable
            </button>
            <button
              type="button"
              onClick={handleAddPeriod}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar período</span>
            </button>
          </div>
        </div>

        {temporalInfo.isCrossSectional && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <span>
              <strong>Sin datos históricos inventados:</strong> La encuesta de Google Forms actual se aplicó en una sola fecha. Para calcular Promedios Móviles y Mínimos Cuadrados temporales, ingrese sus períodos históricos reales observados (ventas, usuarios o consultas por mes/año) en la tabla inferior o utilice el ejemplo didáctico editable para practicar en clase.
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {historicalPeriods.map(p => (
            <div key={p.id} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <input
                  type="text"
                  value={p.label}
                  onChange={e => handleUpdatePeriod(p.id, 'label', e.target.value)}
                  className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded px-2 py-1"
                />
                <button
                  type="button"
                  onClick={() => handleRemovePeriod(p.id)}
                  disabled={historicalPeriods.length <= 2}
                  className="text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                  title="Eliminar período"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                type="number"
                value={p.value}
                onChange={e => handleUpdatePeriod(p.id, 'value', e.target.value)}
                placeholder="Valor Y"
                className="w-full text-sm font-mono tabular-nums font-bold text-blue-900 bg-white border border-slate-300 rounded px-2 py-1"
              />
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 2: PROMEDIOS MÓVILES */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <span>2. Promedios Móviles: PM = (∑ valores de los k períodos) / k</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Seleccione el número de períodos k para suavizar la serie y estimar el período siguiente.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-700">Períodos (k):</span>
            {[2, 3, 4, 5].map(k => (
              <button
                key={k}
                type="button"
                onClick={() => onChangeMovingAvgWindow(k)}
                disabled={k > activeSeries.length}
                className={`px-3 py-1.5 rounded-lg font-mono font-semibold border transition cursor-pointer disabled:opacity-40 ${
                  movingAvgWindow === k
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                k={k}
              </button>
            ))}
          </div>
        </div>

        {!hasValidSeries ? (
          <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-slate-200">
            Ingrese valores históricos mayores a 0 arriba para calcular la tabla de promedios móviles.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                    <th className="py-2 px-3 font-bold border border-slate-200">Período</th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Valor Real (Y)</th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">
                      Promedio Móvil (k={movingAvgWindow})
                    </th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Error (Y - PM)</th>
                    <th className="py-2 px-3 font-bold border border-slate-200">Procedimiento / Fórmula</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {movingAvgResult.rows.map(r => (
                    <tr key={r.periodIndex} className="hover:bg-slate-50">
                      <td className="py-2 px-3 border border-slate-200 font-medium text-slate-900">
                        {r.periodLabel}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums font-semibold">
                        {r.observedY.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums font-bold text-blue-900">
                        {r.movingAverage !== null ? r.movingAverage.toLocaleString() : '-'}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums text-slate-600">
                        {r.error !== null ? r.error.toLocaleString() : '-'}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 font-mono text-[11px] text-slate-600">
                        {r.calculationDetail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <strong>Pronóstico Próximo Período:</strong>{' '}
                <span className="font-mono">{movingAvgResult.nextCalculationDetail}</span>
              </div>
              {movingAvgResult.mad !== null && (
                <div className="font-mono font-semibold">
                  Error Medio Absoluto (MAD): {movingAvgResult.mad}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* SECTION 3: MÉTODO DE MÍNIMOS CUADRADOS */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-5">
        <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span>3. Método de Mínimos Cuadrados (Y = a + bX)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cálculo completo de sumatorias (∑X, ∑Y, ∑XY, ∑X²), pendiente (b), intercepto (a), ecuación de la recta y gráfico de tendencia.
            </p>
          </div>
          {hasValidSeries && (
            <code className="px-3 py-1.5 rounded-lg bg-slate-900 text-sky-300 font-mono text-xs font-bold">
              {leastSquaresResult.equationText}
            </code>
          )}
        </div>

        {!hasValidSeries ? (
          <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-slate-200">
            Ingrese al menos 2 períodos históricos válidos arriba para calcular la recta de mínimos cuadrados.
          </div>
        ) : (
          <>
            {/* Sums & Formula Substitution */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 font-mono">
                <div className="font-sans font-bold text-slate-900">Parámetros y Sustitución:</div>
                <div>b = [n·∑XY - (∑X)(∑Y)] / [n·∑X² - (∑X)²]</div>
                <div className="text-blue-900 break-all">{leastSquaresResult.formulaBSubstitution}</div>
                <div className="pt-1">a = Ȳ - b·X̄</div>
                <div className="text-blue-900">{leastSquaresResult.formulaASubstitution}</div>
                <div className="pt-1 font-bold text-slate-900">
                  Ecuación: {leastSquaresResult.equationText} (R² = {(leastSquaresResult.rSquared * 100).toFixed(1)}%)
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">Proyecciones de la Recta:</div>
                <div className="space-y-1.5">
                  {leastSquaresResult.futureProjections.map(fp => (
                    <div key={fp.x} className="flex justify-between font-mono border-b border-slate-200 pb-1">
                      <span>{fp.periodLabel}</span>
                      <strong className="text-blue-900">{fp.projectedY.toLocaleString()}</strong>
                    </div>
                  ))}
                </div>
                <p className="text-slate-600 pt-1 leading-relaxed">{leastSquaresResult.interpretation}</p>
              </div>
            </div>

            {/* Least Squares Calculation Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                    <th className="py-2 px-3 font-bold border border-slate-200">Período</th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">X</th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Y (Real)</th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">X · Y</th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">X²</th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Ŷ = a + bX</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {leastSquaresResult.rows.map(r => (
                    <tr key={r.x} className="hover:bg-slate-50">
                      <td className="py-2 px-3 border border-slate-200 font-medium">{r.periodLabel}</td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">{r.x}</td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums font-semibold">
                        {r.y.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                        {r.xy.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">{r.x2}</td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums font-bold text-sky-700">
                        {r.yHat.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-400">
                    <td className="py-2 px-3 border border-slate-200">SUMATORIAS (∑)</td>
                    <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                      {leastSquaresResult.sumX}
                    </td>
                    <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                      {leastSquaresResult.sumY.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                      {leastSquaresResult.sumXY.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                      {leastSquaresResult.sumX2}
                    </td>
                    <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums text-slate-500">
                      -
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Trend Chart */}
            <div className="pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
                Gráfico de Tendencia: Serie Observada vs. Recta de Mínimos Cuadrados y Proyección
              </h4>
              <SimpleLineChart
                labels={[
                  ...leastSquaresResult.rows.map(r => r.periodLabel),
                  ...leastSquaresResult.futureProjections.map(f => `Proy. X=${f.x}`),
                ]}
                series={[
                  {
                    name: 'Demanda Observada (Y)',
                    color: '#1e3a8a',
                    values: [
                      ...leastSquaresResult.rows.map(r => r.y),
                      ...leastSquaresResult.futureProjections.map(() => null),
                    ],
                  },
                  {
                    name: `Tendencia Lineal (${leastSquaresResult.equationText})`,
                    color: '#0284c7',
                    dashed: true,
                    values: [
                      ...leastSquaresResult.rows.map(r => r.yHat),
                      ...leastSquaresResult.futureProjections.map(f => f.projectedY),
                    ],
                  },
                  {
                    name: `Promedio Móvil (k=${movingAvgWindow})`,
                    color: '#10b981',
                    values: [
                      ...movingAvgResult.rows.map(r => r.movingAverage),
                      ...leastSquaresResult.futureProjections.map(() => null),
                    ],
                  },
                ]}
              />
            </div>
          </>
        )}
      </div>

      {/* SECTION 4: CORRELACIÓN DE PEARSON */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-5">
        <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <GitCommitHorizontal className="w-4 h-4 text-blue-600" />
              <span>4. Coeficiente de Correlación de Pearson (r)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Evalúa dirección e intensidad de la relación lineal entre variables sin confundir correlación con causalidad.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setPearsonSource('encuesta')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${
                pearsonSource === 'encuesta' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Variables de la Encuesta (N={dataset.totalRecords})
            </button>
            <button
              type="button"
              onClick={() => setPearsonSource('serie_historica')}
              className={`px-3 py-1.5 rounded-md font-medium transition cursor-pointer ${
                pearsonSource === 'serie_historica' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Serie Histórica (Tiempo vs Y)
            </button>
          </div>
        </div>

        {pearsonSource === 'encuesta' && numericVars.length >= 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Variable Independiente / X:</label>
              <select
                value={pearsonVarXId}
                onChange={e => setPearsonVarXId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs"
              >
                {numericVars.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Variable Y:</label>
              <select
                value={pearsonVarYId}
                onChange={e => setPearsonVarYId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs"
              >
                {numericVars.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="p-5 rounded-xl bg-slate-900 text-white text-center space-y-1">
            <span className="text-xs text-slate-400">Coeficiente de Pearson (r)</span>
            <div className="text-4xl font-extrabold font-mono tabular-nums text-sky-300">
              {pearsonResult.r.toFixed(4)}
            </div>
            <div className="text-xs text-slate-300">
              Dirección:{' '}
              <strong>
                {pearsonResult.direction === 'positiva'
                  ? 'Positiva'
                  : pearsonResult.direction === 'negativa'
                  ? 'Negativa'
                  : 'Cercana a cero'}
              </strong>{' '}
              · Intensidad: <strong>{pearsonResult.strength.replace(/_/g, ' ')}</strong>
            </div>
          </div>

          <div className="md:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="font-semibold text-slate-900">Sustitución Matemática (n = {pearsonResult.n}):</div>
            <code className="block p-2.5 rounded bg-white border border-slate-200 font-mono text-slate-800 overflow-x-auto">
              {pearsonResult.substitutionText}
            </code>
            <p className="text-slate-700 leading-relaxed">{pearsonResult.interpretation}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
