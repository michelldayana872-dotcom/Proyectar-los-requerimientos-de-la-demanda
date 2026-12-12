import React, { useState } from 'react';
import {
  PieChart,
  BarChart3,
  BarChart2,
  Sparkles,
  Layers,
  Activity,
  CircleDot,
} from 'lucide-react';
import { SurveyDataset, ProcessedQuestion, HistoricalPeriodInput } from '../types/demand';
import {
  SimpleBarChart,
  SimpleDoughnutChart,
  SimplePieChart,
  SimpleLineChart,
  ComparativeBarChart,
} from './StatCharts';
import { calculateLeastSquares } from '../utils/senaMathEngine';

type ChartMode = 'bar' | 'horizontal_bar' | 'pie' | 'doughnut' | 'line';

interface ChartsViewProps {
  dataset: SurveyDataset;
  historicalPeriods: HistoricalPeriodInput[];
  onOpenAIQuestion: (question: ProcessedQuestion) => void;
}

export const ChartsView: React.FC<ChartsViewProps> = ({
  dataset,
  historicalPeriods,
  onOpenAIQuestion,
}) => {
  const [chartModes, setChartModes] = useState<Record<string, ChartMode>>({});

  const getChartMode = (q: ProcessedQuestion): ChartMode => {
    return chartModes[q.id] || q.chartTypeDefault;
  };

  const setQuestionMode = (qId: string, mode: ChartMode) => {
    setChartModes(prev => ({ ...prev, [qId]: mode }));
  };

  const p2 = dataset.questions.find(q => q.id === 'p2_frecuencia');
  const p3 = dataset.questions.find(q => q.id === 'p3_necesidad');
  const p4 = dataset.questions.find(q => q.id === 'p4_si_desaparece');
  const p5 = dataset.questions.find(q => q.id === 'p5_uso_excesivo');

  const leastSquares = calculateLeastSquares(
    historicalPeriods.map(p => ({ label: p.label, value: p.value })),
    3
  );

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <PieChart className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">
              Gráficos Estadísticos, Comparativos y Tendencias
            </h2>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Visualización sincronizada con las tablas reales: barras, circulares (torta), anillos, líneas, comparativos y proyecciones.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
          <Layers className="w-4 h-4 text-blue-600" />
          <span>{dataset.questions.length} variables graficadas dinámicamente</span>
        </div>
      </div>

      {/* Grid of Question Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {dataset.questions.map((q, idx) => {
          const currentMode = getChartMode(q);

          return (
            <div
              key={q.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between space-y-4 hover:shadow-md transition"
            >
              {/* Question Chart Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[11px] font-mono font-bold text-blue-600">
                    Dimensión {idx + 1} · N={q.validResponses}
                  </span>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 mt-0.5 line-clamp-2" title={q.title}>
                    {q.shortTitle}
                  </h3>
                </div>

                {/* Chart Toggle Buttons */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg flex-shrink-0 self-start sm:self-auto">
                  <button
                    onClick={() => setQuestionMode(q.id, 'horizontal_bar')}
                    className={`p-1.5 rounded text-xs transition cursor-pointer ${
                      currentMode === 'horizontal_bar'
                        ? 'bg-white shadow text-blue-600 font-semibold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                    title="Barras Horizontales"
                  >
                    <BarChart2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setQuestionMode(q.id, 'bar')}
                    className={`p-1.5 rounded text-xs transition cursor-pointer ${
                      currentMode === 'bar'
                        ? 'bg-white shadow text-blue-600 font-semibold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                    title="Barras Verticales"
                  >
                    <BarChart3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setQuestionMode(q.id, 'pie')}
                    className={`p-1.5 rounded text-xs transition cursor-pointer ${
                      currentMode === 'pie'
                        ? 'bg-white shadow text-blue-600 font-semibold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                    title="Gráfico Circular (Torta)"
                  >
                    <PieChart className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setQuestionMode(q.id, 'doughnut')}
                    className={`p-1.5 rounded text-xs transition cursor-pointer ${
                      currentMode === 'doughnut'
                        ? 'bg-white shadow text-blue-600 font-semibold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                    title="Gráfico de Anillo / Dona"
                  >
                    <CircleDot className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setQuestionMode(q.id, 'line')}
                    className={`p-1.5 rounded text-xs transition cursor-pointer ${
                      currentMode === 'line'
                        ? 'bg-white shadow text-blue-600 font-semibold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                    title="Gráfico de Líneas"
                  >
                    <Activity className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Multi-response denominator clarification */}
              {q.isMultiResponse && (
                <div className="px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-900">
                  <strong>Selección múltiple:</strong> % calculado sobre <strong>N={q.validResponses}</strong> encuestados (no sobre el total de menciones ∑fi = {q.table.reduce((a, b) => a + b.count, 0)}), igual que en Tabulación y Diagnóstico.
                </div>
              )}

              {/* Chart Render Body */}
              <div className="py-4 flex-1 flex items-center justify-center min-h-[260px]">
                {currentMode === 'horizontal_bar' && (
                  <SimpleBarChart data={q.table} horizontal={true} />
                )}
                {currentMode === 'bar' && (
                  <SimpleBarChart data={q.table} horizontal={false} />
                )}
                {currentMode === 'pie' && <SimplePieChart data={q.table} size={215} />}
                {currentMode === 'doughnut' && (
                  <SimpleDoughnutChart data={q.table} size={215} />
                )}
                {currentMode === 'line' && (
                  <SimpleLineChart
                    labels={q.table.map(r => r.category)}
                    series={[
                      {
                        name: 'Porcentaje (%)',
                        color: '#0284c7',
                        values: q.table.map(r => r.percentage),
                      },
                    ]}
                    yAxisLabel="%"
                  />
                )}
              </div>

              {/* Chart Interpretation Footer */}
              <div className="pt-3 border-t border-slate-100 bg-slate-50/70 -mx-6 -mb-6 p-4 rounded-b-xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    Lectura Estadística y Demanda:
                  </span>
                  <button
                    onClick={() => onOpenAIQuestion(q)}
                    className="text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-sky-500" />
                    <span>Ampliar con IA</span>
                  </button>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{q.interpretation}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparative & Trend Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Comparative Key Dimensions */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-slate-900">
              Gráfico Comparativo de Dimensiones de Demanda (%)
            </h3>
            <p className="text-xs text-slate-500">
              Comparación directa de categorías líderes vs. secundarias sobre N={dataset.totalRecords}
            </p>
          </div>
          <ComparativeBarChart
            valueSuffix="%"
            groups={[
              ...(p2
                ? [
                    {
                      label: 'Frecuencia de Uso (P2)',
                      bars: [
                        { name: 'Uso Diario', value: p2.table.find(r => r.category.includes('diario'))?.percentage || 0, color: '#1e3a8a' },
                        { name: 'Ocasional', value: p2.table.find(r => r.category.includes('A veces'))?.percentage || 0, color: '#0284c7' },
                      ],
                    },
                  ]
                : []),
              ...(p3
                ? [
                    {
                      label: 'Necesidad Percibida (P3)',
                      bars: [
                        { name: 'Muy Necesaria', value: p3.table.find(r => r.category.includes('Muy'))?.percentage || 0, color: '#1e3a8a' },
                        { name: 'Moderada', value: p3.table.find(r => r.category.includes('Moderada'))?.percentage || 0, color: '#0284c7' },
                      ],
                    },
                  ]
                : []),
              ...(p4
                ? [
                    {
                      label: 'Impacto por Desaparición (P4)',
                      bars: [
                        { name: 'Severo', value: p4.table.find(r => r.category.includes('Severo'))?.percentage || 0, color: '#1e3a8a' },
                        { name: 'Moderado', value: p4.table.find(r => r.category.includes('Moderado'))?.percentage || 0, color: '#0284c7' },
                      ],
                    },
                  ]
                : []),
              ...(p5
                ? [
                    {
                      label: 'Fricción Ética (P5)',
                      bars: [
                        { name: 'Sí percibe', value: p5.table.find(r => r.category.includes('Sí'))?.percentage || 0, color: '#1e3a8a' },
                        { name: 'No / Mixta', value: Number((100 - (p5.table.find(r => r.category.includes('Sí'))?.percentage || 0)).toFixed(1)), color: '#0284c7' },
                      ],
                    },
                  ]
                : []),
            ]}
          />
        </div>

        {/* Trend & Future Projection Line Chart */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-slate-900">
              Tendencia Histórica y Proyección Lineal ({leastSquares.equationText})
            </h3>
            <p className="text-xs text-slate-500">
              Sincronizado con la serie histórica ingresada en Estadística y Proyecciones
            </p>
          </div>

          {leastSquares.rows.length >= 2 && historicalPeriods.some(p => p.value > 0) ? (
            <SimpleLineChart
              labels={[
                ...leastSquares.rows.map(r => r.periodLabel),
                ...leastSquares.futureProjections.map(f => `Proy. X=${f.x}`),
              ]}
              series={[
                {
                  name: 'Histórico Real',
                  color: '#1e3a8a',
                  values: [
                    ...leastSquares.rows.map(r => r.y),
                    ...leastSquares.futureProjections.map(() => null),
                  ],
                },
                {
                  name: 'Tendencia / Proyección Futura',
                  color: '#0284c7',
                  dashed: true,
                  values: [
                    ...leastSquares.rows.map(r => r.yHat),
                    ...leastSquares.futureProjections.map(f => f.projectedY),
                  ],
                },
              ]}
            />
          ) : (
            <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-slate-200">
              Ingrese una serie histórica en la pestaña <strong>Estadística</strong> o <strong>Proyecciones</strong> para visualizar la curva de tendencia histórica y proyección futura.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
