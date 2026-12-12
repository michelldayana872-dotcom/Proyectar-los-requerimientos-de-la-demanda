import React, { useState, useMemo } from 'react';
import {
  Target,
  Calculator,
  ShieldAlert,
  CheckCircle2,
  Award,
  GitFork,
  TrendingUp,
  Plus,
  Trash2,
} from 'lucide-react';
import { DemandIndicators, SurveyDataset, HistoricalPeriodInput } from '../types/demand';
import { calculateAllForecastMethods } from '../utils/forecastMethodsEngine';
import {
  calculateFixedRateProjection,
  calculateVariableRateProjection,
  calculateLeastSquares,
  calculateMovingAverages,
  detectDatasetTemporalStructure,
} from '../utils/senaMathEngine';
import { SimpleLineChart } from './StatCharts';

export interface GrowthProjectionConfig {
  initialPopulationPi: number;
  fixedRatePercent: number;
  horizonPeriods: number;
  variableRates: number[];
}

interface ProjectionsViewProps {
  indicators: DemandIndicators;
  dataset: SurveyDataset;
  historicalPeriods: HistoricalPeriodInput[];
  onChangeHistoricalPeriods: (next: HistoricalPeriodInput[]) => void;
  movingAvgWindow: number;
  growthConfig: GrowthProjectionConfig;
  onChangeGrowthConfig: (next: GrowthProjectionConfig) => void;
}

export const ProjectionsView: React.FC<ProjectionsViewProps> = ({
  indicators,
  dataset,
  historicalPeriods,
  onChangeHistoricalPeriods,
  movingAvgWindow,
  growthConfig,
  onChangeGrowthConfig,
}) => {
  const [tamPopulation, setTamPopulation] = useState<number>(5000);
  const [samPercent, setSamPercent] = useState<number>(65);
  const [selectedMethodId, setSelectedMethodId] = useState<string>('causal_multiple_regression');

  const temporalInfo = useMemo(() => detectDatasetTemporalStructure(dataset), [dataset]);

  const activeSeries = useMemo(() => {
    if (!temporalInfo.isCrossSectional && temporalInfo.dateSeries.length >= 3) {
      return temporalInfo.dateSeries;
    }
    return historicalPeriods.map(p => ({ label: p.label, value: p.value }));
  }, [temporalInfo, historicalPeriods]);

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

  const leastSquares = useMemo(
    () => calculateLeastSquares(activeSeries, growthConfig.horizonPeriods),
    [activeSeries, growthConfig.horizonPeriods]
  );

  const movingAvg = useMemo(
    () => calculateMovingAverages(activeSeries, movingAvgWindow),
    [activeSeries, movingAvgWindow]
  );

  const { methods, bestFitMethod } = calculateAllForecastMethods(
    dataset,
    indicators,
    tamPopulation,
    samPercent
  );
  const activeMethod = methods.find(m => m.id === selectedMethodId) || bestFitMethod;

  const handleVariableRateChange = (idx: number, val: string) => {
    const nextRates = [...growthConfig.variableRates];
    nextRates[idx] = Number(val) || 0;
    onChangeGrowthConfig({ ...growthConfig, variableRates: nextRates });
  };

  const handleAddPeriod = () => {
    const nextNum = historicalPeriods.length + 1;
    onChangeHistoricalPeriods([
      ...historicalPeriods,
      { id: `per_${Date.now()}`, label: `Período ${nextNum}`, value: 0 },
    ]);
  };

  const handleUpdatePeriod = (id: string, field: 'label' | 'value', val: string) => {
    onChangeHistoricalPeriods(
      historicalPeriods.map(p =>
        p.id === id
          ? { ...p, [field]: field === 'value' ? Math.max(0, Number(val) || 0) : val }
          : p
      )
    );
  };

  const handleRemovePeriod = (id: string) => {
    if (historicalPeriods.length <= 2) return;
    onChangeHistoricalPeriods(historicalPeriods.filter(p => p.id !== id));
  };

  const hasValidHistory = activeSeries.length >= 2 && activeSeries.some(p => p.value > 0);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">
              Proyecciones de Población y Demanda (Métodos Matemáticos SENA)
            </h2>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Tasa fija, tasas variables, promedios móviles, mínimos cuadrados lineales y comparación con la taxonomía de pronósticos sobre N={dataset.totalRecords}.
          </p>
        </div>

        <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-1.5 flex-shrink-0">
          <Award className="w-4 h-4 text-emerald-600" />
          <span>Datos observados separados de estimaciones</span>
        </div>
      </div>

      {/* Mandatory Caveat */}
      <div className="p-4 rounded-xl bg-amber-50 border-2 border-amber-300 text-amber-950 space-y-1 text-xs shadow-sm">
        <div className="flex items-center gap-2 font-bold text-amber-900">
          <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>ADVERTENCIA METODOLÓGICA: OBSERVACIÓN VS. PROYECCIÓN</span>
        </div>
        <p className="leading-relaxed">
          Una encuesta de preferencias (N={dataset.totalRecords}) refleja percepciones en un momento dado y <strong>no equivale por sí sola a demanda transaccional real</strong>. Las proyecciones matemáticas a futuro dependen de supuestos de tasa de crecimiento o de series históricas reales ingresadas por el investigador.
        </p>
      </div>

      {/* 1. PROYECCIÓN CON TASA FIJA Y TASAS VARIABLES */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-blue-600" />
            <span>1. Proyección de Población / Demanda con Tasa Fija y Tasas Variables</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Fórmula tasa fija: <span className="font-mono">Pf = Pi × (1 + r)^t</span> · Fórmula tasas variables: <span className="font-mono">Pf = Pi × (1 + r₁) × (1 + r₂) × ... × (1 + rₜ)</span>
          </p>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Valor Inicial (Pi)</label>
            <input
              type="number"
              min={1}
              value={growthConfig.initialPopulationPi}
              onChange={e =>
                onChangeGrowthConfig({
                  ...growthConfig,
                  initialPopulationPi: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Tasa Fija (r % por período)</label>
            <input
              type="number"
              step={0.5}
              value={growthConfig.fixedRatePercent}
              onChange={e =>
                onChangeGrowthConfig({
                  ...growthConfig,
                  fixedRatePercent: Number(e.target.value) || 0,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Períodos a Proyectar (t)</label>
            <select
              value={growthConfig.horizonPeriods}
              onChange={e => {
                const nextT = Number(e.target.value);
                const nextVarRates = Array.from({ length: nextT }, (_, i) =>
                  growthConfig.variableRates[i] ?? growthConfig.fixedRatePercent
                );
                onChangeGrowthConfig({
                  ...growthConfig,
                  horizonPeriods: nextT,
                  variableRates: nextVarRates,
                });
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm font-mono"
            >
              {[3, 4, 5, 6].map(t => (
                <option key={t} value={t}>
                  {t} períodos
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Tasas Variables (r₁...rₜ %)</label>
            <div className="flex flex-wrap gap-1.5">
              {growthConfig.variableRates.slice(0, growthConfig.horizonPeriods).map((rate, i) => (
                <input
                  key={i}
                  type="number"
                  step={0.5}
                  value={rate}
                  onChange={e => handleVariableRateChange(i, e.target.value)}
                  title={`Tasa r${i + 1} (%)`}
                  className="w-16 px-2 py-1.5 border border-slate-300 rounded text-xs font-mono tabular-nums"
                />
              ))}
            </div>
          </div>
        </div>

        {/* Comparison Table + Line Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                  <th className="py-2 px-3 font-bold border border-slate-200">Período</th>
                  <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">
                    Tasa Fija ({growthConfig.fixedRatePercent}%)
                  </th>
                  <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">
                    Tasas Variables
                  </th>
                  <th className="py-2 px-3 font-bold border border-slate-200">Sustitución</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr className="bg-slate-50">
                  <td className="py-2 px-3 border border-slate-200 font-semibold">Base (t=0)</td>
                  <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                    {growthConfig.initialPopulationPi.toLocaleString()}
                  </td>
                  <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                    {growthConfig.initialPopulationPi.toLocaleString()}
                  </td>
                  <td className="py-2 px-3 border border-slate-200 font-mono text-[11px] text-slate-500">
                    Pi = {growthConfig.initialPopulationPi.toLocaleString()}
                  </td>
                </tr>
                {fixedSteps.map((step, i) => {
                  const varStep = variableSteps[i];
                  return (
                    <tr key={step.step} className="hover:bg-slate-50">
                      <td className="py-2 px-3 border border-slate-200 font-medium">{step.periodLabel}</td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums font-bold text-blue-900">
                        {step.projectedValue.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums font-bold text-sky-700">
                        {varStep ? `${varStep.projectedValue.toLocaleString()} (${varStep.ratePercent}%)` : '-'}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 font-mono text-[10px] text-slate-600">
                        <div>Fija: {step.substitution}</div>
                        {varStep && <div>Var: {varStep.substitution}</div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h4 className="text-xs font-bold text-slate-800 mb-2">
              Comparación Gráfica: Tasa Fija vs. Tasas Variables
            </h4>
            <SimpleLineChart
              labels={['Base (t=0)', ...fixedSteps.map(s => s.periodLabel)]}
              series={[
                {
                  name: `Tasa Fija (${growthConfig.fixedRatePercent}%)`,
                  color: '#1e3a8a',
                  values: [
                    growthConfig.initialPopulationPi,
                    ...fixedSteps.map(s => s.projectedValue),
                  ],
                },
                {
                  name: 'Tasas Variables',
                  color: '#0284c7',
                  dashed: true,
                  values: [
                    growthConfig.initialPopulationPi,
                    ...variableSteps.slice(0, fixedSteps.length).map(s => s.projectedValue),
                  ],
                },
              ]}
            />
          </div>
        </div>
      </div>

      {/* 2. PROYECCIÓN CON DATOS HISTÓRICOS REALES (MÍNIMOS CUADRADOS & PROMEDIO MÓVIL) */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span>2. Proyecciones Basadas en Serie Histórica (Mínimos Cuadrados y Promedios Móviles)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{temporalInfo.explanation}</p>
          </div>
          <button
            type="button"
            onClick={handleAddPeriod}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar período histórico</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          {historicalPeriods.map(p => (
            <div key={p.id} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <input
                  type="text"
                  value={p.label}
                  onChange={e => handleUpdatePeriod(p.id, 'label', e.target.value)}
                  className="w-full text-xs font-semibold bg-white border border-slate-200 rounded px-2 py-0.5"
                />
                <button
                  type="button"
                  onClick={() => handleRemovePeriod(p.id)}
                  disabled={historicalPeriods.length <= 2}
                  className="text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                type="number"
                value={p.value}
                onChange={e => handleUpdatePeriod(p.id, 'value', e.target.value)}
                className="w-full text-sm font-mono tabular-nums font-bold text-blue-900 bg-white border border-slate-300 rounded px-2 py-1"
              />
            </div>
          ))}
        </div>

        {hasValidHistory ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1 font-mono">
                <div className="font-sans font-bold text-slate-900">Comparativa de Métodos sobre Serie Histórica:</div>
                <div>Recta Mínimos Cuadrados: <strong>{leastSquares.equationText}</strong> (R² = {(leastSquares.rSquared * 100).toFixed(1)}%)</div>
                <div>Promedio Móvil (k={movingAvgWindow}) próximo período: <strong>{movingAvg.nextPeriodForecast ?? 'N/A'}</strong></div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                      <th className="py-2 px-3 font-bold border border-slate-200">Horizonte</th>
                      <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Mínimos Cuadrados</th>
                      <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Tasa Fija</th>
                      <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Tasas Variables</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {leastSquares.futureProjections.map((fp, i) => (
                      <tr key={fp.x} className="hover:bg-slate-50">
                        <td className="py-2 px-3 border border-slate-200 font-medium">{fp.periodLabel}</td>
                        <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums font-bold text-blue-900">
                          {fp.projectedY.toLocaleString()}
                        </td>
                        <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                          {fixedSteps[i]?.projectedValue.toLocaleString() ?? '-'}
                        </td>
                        <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                          {variableSteps[i]?.projectedValue.toLocaleString() ?? '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <SimpleLineChart
              labels={[
                ...leastSquares.rows.map(r => r.periodLabel),
                ...leastSquares.futureProjections.map(f => `X=${f.x}`),
              ]}
              series={[
                {
                  name: 'Histórico Ingresado (Y)',
                  color: '#1e3a8a',
                  values: [
                    ...leastSquares.rows.map(r => r.y),
                    ...leastSquares.futureProjections.map(() => null),
                  ],
                },
                {
                  name: 'Mínimos Cuadrados (Y=a+bX)',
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
        ) : (
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
            Ingrese valores históricos reales mayores a 0 en los cuadros superiores para calcular la proyección lineal por Mínimos Cuadrados y Promedios Móviles.
          </div>
        )}
      </div>

      {/* 3. EVALUACIÓN TAM / SAM / SOM Y TAXONOMÍA DE MÉTODOS DE PRONÓSTICO */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <GitFork className="w-4 h-4 text-blue-600" />
              <span>3. TAM / SAM / SOM con Margen de Error y Taxonomía de Pronósticos (N={dataset.totalRecords})</span>
            </h3>
            <p className="text-xs text-slate-500">
              Distingue claramente entre datos reales observados, supuestos de mercado ingresados y proyecciones con intervalo de error
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5">
              <span className="text-slate-600 font-semibold">Universo (TAM):</span>
              <input
                type="number"
                min={50}
                value={tamPopulation}
                onChange={e => setTamPopulation(Math.max(50, Number(e.target.value) || 50))}
                className="w-24 px-2 py-1 border border-slate-300 rounded font-mono tabular-nums"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-slate-600 font-semibold">SAM (%):</span>
              <input
                type="number"
                min={5}
                max={100}
                value={samPercent}
                onChange={e => setSamPercent(Math.max(5, Math.min(100, Number(e.target.value) || 50)))}
                className="w-16 px-2 py-1 border border-slate-300 rounded font-mono tabular-nums"
              />
            </label>
          </div>
        </div>

        {/* TAM / SAM / SOM + Calculated Margin of Error */}
        {(() => {
          const nObs = Math.max(1, dataset.totalRecords);
          const marginErrorPct = Number((1.96 * Math.sqrt(0.25 / nObs) * 100).toFixed(1));
          const samCount = Math.round(tamPopulation * (samPercent / 100));
          const somCenter = activeMethod.projections.year1;
          const somLower = Math.max(0, Math.round(somCenter * (1 - marginErrorPct / 100)));
          const somUpper = Math.min(samCount, Math.round(somCenter * (1 + marginErrorPct / 100)));

          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                    TAM · [Supuesto Ingresado]
                  </span>
                  <strong className="text-xl font-mono tabular-nums text-slate-900">
                    {tamPopulation.toLocaleString()}
                  </strong>
                  <p className="text-[11px] text-slate-500">
                    Mercado total hipotético definido manualmente (no proviene de la encuesta).
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 block">
                    SAM ({samPercent}%) · [Supuesto Calculado]
                  </span>
                  <strong className="text-xl font-mono tabular-nums text-sky-900">
                    {samCount.toLocaleString()}
                  </strong>
                  <p className="text-[11px] text-slate-500">
                    Mercado disponible: TAM × {samPercent}% (requiere validación externa de cobertura).
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 block">
                    SOM Año 1 · [Proyección Estimada]
                  </span>
                  <strong className="text-xl font-mono tabular-nums text-blue-950">
                    {somCenter.toLocaleString()}
                  </strong>
                  <p className="text-[11px] text-blue-900 font-mono">
                    Rango: {somLower.toLocaleString()} – {somUpper.toLocaleString()}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-300 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 block">
                    Margen de Error · [Dato Real n={nObs}]
                  </span>
                  <strong className="text-xl font-mono tabular-nums text-amber-950">
                    ±{marginErrorPct}%
                  </strong>
                  <p className="text-[11px] text-amber-900 font-mono">
                    e = 1.96 × √(0.25 / {nObs}) · 95% conf.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-1 leading-relaxed">
                <strong>Limitación Metodológica del Tamaño de Muestra (n = {nObs}):</strong>
                <p>
                  Trabajar con una muestra no probabilística de <strong>{nObs} participantes</strong> genera un margen de error estadístico amplio de <strong>±{marginErrorPct}%</strong> (al 95% de confianza, p=q=50%). Además, el formulario no incluye precios, disposición a pagar ni datos censales reales del universo TAM; por tanto, los valores TAM/SAM/SOM son <strong>simulaciones exploratorias</strong> y no deben interpretarse como demanda efectiva garantizada de mercado.
                </p>
              </div>
            </div>
          );
        })()}

        {/* Selected method box */}
        <div className="p-4 rounded-xl bg-slate-900 text-white space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-sm text-white">
              {activeMethod.name} · <span className="text-sky-300">{activeMethod.categoryLabel}</span>
            </div>
            <div className="font-mono font-bold text-emerald-300">
              Idoneidad: {activeMethod.suitabilityScore}%
            </div>
          </div>
          <code className="block p-2.5 rounded bg-slate-800 text-sky-300 font-mono overflow-x-auto">
            {activeMethod.formula}
          </code>
          <p className="text-slate-200 leading-relaxed">{activeMethod.whyFitsOrFails}</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                <th className="py-2 px-3 font-bold border border-slate-200 w-12 text-center">Rank</th>
                <th className="py-2 px-3 font-bold border border-slate-200">Método</th>
                <th className="py-2 px-3 font-bold border border-slate-200">Categoría</th>
                <th className="py-2 px-3 font-bold text-center border border-slate-200 font-mono">Idoneidad</th>
                <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Año 1</th>
                <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Año 2</th>
                <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Año 3</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {methods.map((m, idx) => (
                <tr
                  key={m.id}
                  onClick={() => setSelectedMethodId(m.id)}
                  className={`cursor-pointer transition ${
                    m.id === selectedMethodId ? 'bg-blue-50/70 font-semibold' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2 px-3 text-center font-mono border border-slate-200">#{idx + 1}</td>
                  <td className="py-2 px-3 border border-slate-200 text-slate-900">
                    {m.name} {m.isBestFit ? '★' : ''}
                  </td>
                  <td className="py-2 px-3 border border-slate-200 text-slate-600">{m.categoryLabel}</td>
                  <td className="py-2 px-3 text-center font-mono tabular-nums border border-slate-200">
                    {m.suitabilityScore}%
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums border border-slate-200">
                    {m.projections.year1.toLocaleString()}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums border border-slate-200">
                    {m.projections.year2.toLocaleString()}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-blue-900 border border-slate-200">
                    {m.projections.year3.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
