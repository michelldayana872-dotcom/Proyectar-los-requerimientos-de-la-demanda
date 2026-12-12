import React, { useMemo } from 'react';
import { Layers, CheckCircle2, AlertCircle, Users, PieChart } from 'lucide-react';
import { SurveyDataset } from '../types/demand';
import { analyzeMarketSegmentation } from '../utils/senaMathEngine';
import { SimpleBarChart, ComparativeBarChart } from './StatCharts';

interface SegmentationViewProps {
  dataset: SurveyDataset;
}

export const SegmentationView: React.FC<SegmentationViewProps> = ({ dataset }) => {
  const { criteria, crossTabFreqVsNecessity } = useMemo(
    () => analyzeMarketSegmentation(dataset),
    [dataset]
  );

  const collectedCount = criteria.filter(c => c.collectedInSurvey).length;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">
              Segmentación de Mercados (Análisis por Criterios Disponibles)
            </h2>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Evaluación de variables geográficas, demográficas, socioeconómicas, preferencias, comportamiento, frecuencia de uso y necesidades directamente sobre las respuestas reales.
          </p>
        </div>

        <div className="text-xs text-slate-700 bg-slate-50 px-3.5 py-2 rounded-lg border border-slate-200 font-mono tabular-nums">
          Criterios recolectados: <strong>{collectedCount} / {criteria.length}</strong>
        </div>
      </div>

      {/* Transparency Banner */}
      <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-blue-700 flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Principio de Integridad de Datos:</strong> El sistema verifica automáticamente qué variables existen en las columnas del archivo importado. Cuando el formulario de Google Forms no recolectó datos geográficos, demográficos o socioeconómicos, se reporta explícitamente como <em>Variable no recolectada</em> sin inventar cifras ni perfiles ficticios.
        </p>
      </div>

      {/* 7 Segmentation Criteria Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {criteria.map(crit => (
          <div
            key={crit.key}
            className={`rounded-xl p-6 border shadow-sm space-y-4 ${
              crit.collectedInSurvey
                ? 'bg-white border-slate-200'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">{crit.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{crit.statusNote}</p>
              </div>
              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded flex-shrink-0 ${
                  crit.collectedInSurvey
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {crit.collectedInSurvey ? 'Recolectada' : 'No recolectada'}
              </span>
            </div>

            {crit.collectedInSurvey && crit.segments.length > 0 ? (
              <>
                <SimpleBarChart data={crit.segments.slice(0, 6)} horizontal={true} />

                <div className="overflow-x-auto pt-2">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                        <th className="py-1.5 px-2.5 font-bold border border-slate-200">Segmento</th>
                        <th className="py-1.5 px-2.5 font-bold text-right border border-slate-200 font-mono">fi</th>
                        <th className="py-1.5 px-2.5 font-bold text-right border border-slate-200 font-mono">%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {crit.segments.map((seg, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-1.5 px-2.5 border border-slate-200 text-slate-800">{seg.category}</td>
                          <td className="py-1.5 px-2.5 border border-slate-200 text-right font-mono tabular-nums">
                            {seg.count}
                          </td>
                          <td className="py-1.5 px-2.5 border border-slate-200 text-right font-mono tabular-nums font-bold text-blue-900">
                            {seg.percentage}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="p-4 rounded-lg bg-white border border-slate-200 text-xs text-slate-600">
                No existen columnas de este criterio en <strong>{dataset.fileName}</strong>.
              </div>
            )}

            <p className="text-xs text-slate-700 leading-relaxed pt-1 border-t border-slate-100">
              <strong>Interpretación:</strong> {crit.interpretation}
            </p>
          </div>
        ))}
      </div>

      {/* Cross-Tabulation: Usage Frequency x Perceived Necessity */}
      {crossTabFreqVsNecessity.rows.some(r => r.total > 0) && (
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Tabulación Cruzada de Segmentos: Frecuencia de Uso × Necesidad Percibida</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Cruce real entre variables recolectadas para identificar intensidad de demanda por perfil de uso
              </p>
            </div>
            <span className="text-xs font-mono text-slate-600">N = {dataset.totalRecords}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                    <th className="py-2 px-3 font-bold border border-slate-200">Segmento (Frecuencia)</th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Muy Necesaria</th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Moderada</th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Poco Necesaria</th>
                    <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {crossTabFreqVsNecessity.rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-2 px-3 border border-slate-200 font-semibold text-slate-900">
                        {row.frequencyLabel}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums text-blue-900 font-bold">
                        {row.muyNecesaria}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                        {row.moderada}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                        {row.pocoNecesaria}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums font-bold">
                        {row.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ComparativeBarChart
              groups={crossTabFreqVsNecessity.rows.map(r => ({
                label: r.frequencyLabel,
                bars: [
                  { name: 'Muy Necesaria', value: r.muyNecesaria, color: '#1e3a8a' },
                  { name: 'Moderada', value: r.moderada, color: '#0284c7' },
                  { name: 'Poco Necesaria', value: r.pocoNecesaria, color: '#94a3b8' },
                ],
              }))}
            />
          </div>
        </div>
      )}
    </div>
  );
};
