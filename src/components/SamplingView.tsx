import React from 'react';
import {
  Calculator,
  Users,
  Layers,
  Plus,
  Trash2,
  CheckCircle2,
  Info,
  HelpCircle,
} from 'lucide-react';
import { StratumInput } from '../types/demand';
import { calculateSampleSize, Z_PRESETS } from '../utils/senaMathEngine';

export interface SamplingConfigState {
  populationKnown: boolean;
  populationN: number;
  confidenceLevel: number;
  zScore: number;
  marginErrorPercent: number;
  pPercent: number;
  useStratified: boolean;
  strata: StratumInput[];
}

interface SamplingViewProps {
  config: SamplingConfigState;
  onChangeConfig: (next: SamplingConfigState) => void;
  actualSurveyN: number;
}

export const SamplingView: React.FC<SamplingViewProps> = ({
  config,
  onChangeConfig,
  actualSurveyN,
}) => {
  const result = calculateSampleSize(config);

  const handleConfidencePreset = (confidence: number, z: number) => {
    onChangeConfig({ ...config, confidenceLevel: confidence, zScore: z });
  };

  const handleStratumChange = (id: string, field: 'name' | 'populationNh', val: string) => {
    const updated = config.strata.map(s => {
      if (s.id !== id) return s;
      if (field === 'name') return { ...s, name: val };
      return { ...s, populationNh: Math.max(0, Number(val) || 0) };
    });
    const sumStrata = updated.reduce((acc, s) => acc + s.populationNh, 0);
    onChangeConfig({
      ...config,
      strata: updated,
      populationN: config.useStratified && sumStrata > 0 ? sumStrata : config.populationN,
    });
  };

  const handleAddStratum = () => {
    const nextIdx = config.strata.length + 1;
    const updated = [
      ...config.strata,
      { id: `est_${Date.now()}`, name: `Estrato ${nextIdx}`, populationNh: 100 },
    ];
    const sumStrata = updated.reduce((acc, s) => acc + s.populationNh, 0);
    onChangeConfig({
      ...config,
      strata: updated,
      populationN: config.useStratified ? sumStrata : config.populationN,
    });
  };

  const handleRemoveStratum = (id: string) => {
    if (config.strata.length <= 1) return;
    const updated = config.strata.filter(s => s.id !== id);
    const sumStrata = updated.reduce((acc, s) => acc + s.populationNh, 0);
    onChangeConfig({
      ...config,
      strata: updated,
      populationN: config.useStratified && sumStrata > 0 ? sumStrata : config.populationN,
    });
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">
              Muestreo y Cálculo del Tamaño de la Muestra (Metodología SENA)
            </h2>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Cálculo paso a paso para población finita, población infinita y asignación proporcional en muestreo estratificado.
          </p>
        </div>

        <div className="text-xs text-slate-600 bg-slate-50 px-3.5 py-2 rounded-lg border border-slate-200 font-mono tabular-nums">
          Encuestas cargadas actualmente: <strong className="text-blue-900">n = {actualSurveyN}</strong>
        </div>
      </div>

      {/* Main Split: Parameters Form + Formula & Step-by-Step Result */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Parameters */}
        <div className="lg:col-span-5 bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-5">
          <h3 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-2.5">
            Parámetros del Diseño Muestral
          </h3>

          {/* Population Type Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 block">
              Tipo de Población (¿Se conoce el total N?)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeConfig({ ...config, populationKnown: true })}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  config.populationKnown
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Población Finita (N conocido)
              </button>
              <button
                type="button"
                onClick={() => onChangeConfig({ ...config, populationKnown: false, useStratified: false })}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  !config.populationKnown
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Población Infinita (N desconocido)
              </button>
            </div>
          </div>

          {/* N Input */}
          {config.populationKnown && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Tamaño de la Población (N)
              </label>
              <input
                type="number"
                min={2}
                value={config.populationN}
                onChange={e =>
                  onChangeConfig({
                    ...config,
                    populationN: Math.max(2, Number(e.target.value) || 2),
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          )}

          {/* Confidence Level Z */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 block">
              Nivel de Confianza y Valor Z
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {Z_PRESETS.map(preset => (
                <button
                  key={preset.confidence}
                  type="button"
                  onClick={() => handleConfidencePreset(preset.confidence, preset.z)}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-mono border transition cursor-pointer ${
                    config.confidenceLevel === preset.confidence
                      ? 'bg-sky-600 text-white border-sky-600 font-semibold'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-slate-500">Z personalizado:</span>
              <input
                type="number"
                step="0.001"
                min={0.5}
                max={4}
                value={config.zScore}
                onChange={e =>
                  onChangeConfig({ ...config, zScore: Math.max(0.5, Number(e.target.value) || 1.96) })
                }
                className="w-28 px-2.5 py-1 border border-slate-300 rounded text-xs font-mono tabular-nums"
              />
            </div>
          </div>

          {/* Margin of Error e */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label className="font-semibold text-slate-700">Margen de Error (e %)</label>
              <span className="font-mono font-bold text-blue-800">{config.marginErrorPercent}%</span>
            </div>
            <input
              type="range"
              min={1}
              max={15}
              step={0.5}
              value={config.marginErrorPercent}
              onChange={e =>
                onChangeConfig({ ...config, marginErrorPercent: Number(e.target.value) })
              }
              className="w-full accent-blue-600 cursor-pointer"
            />
            <input
              type="number"
              step="0.5"
              min={0.5}
              max={25}
              value={config.marginErrorPercent}
              onChange={e =>
                onChangeConfig({
                  ...config,
                  marginErrorPercent: Math.max(0.5, Math.min(25, Number(e.target.value) || 5)),
                })
              }
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-mono tabular-nums"
            />
          </div>

          {/* p and q */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">
                Prob. Éxito (p %)
              </label>
              <input
                type="number"
                min={1}
                max={99}
                value={config.pPercent}
                onChange={e =>
                  onChangeConfig({
                    ...config,
                    pPercent: Math.max(1, Math.min(99, Number(e.target.value) || 50)),
                  })
                }
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">
                Prob. Fracaso (q = 1 - p)
              </label>
              <div className="w-full px-3 py-1.5 border border-slate-200 bg-slate-50 rounded-lg text-sm font-mono tabular-nums text-slate-700">
                {(100 - config.pPercent).toFixed(1)}% ({((100 - config.pPercent) / 100).toFixed(2)})
              </div>
            </div>
          </div>

          {/* Stratified Toggle */}
          {config.populationKnown && (
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.useStratified}
                  onChange={e => {
                    const checked = e.target.checked;
                    const sumStrata = config.strata.reduce((acc, s) => acc + s.populationNh, 0);
                    onChangeConfig({
                      ...config,
                      useStratified: checked,
                      populationN: checked && sumStrata > 0 ? sumStrata : config.populationN,
                    });
                  }}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Aplicar Muestreo Estratificado Proporcional (nh = (Nh / N) × n)</span>
              </label>

              {config.useStratified && (
                <div className="space-y-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Estratos y Población (Nh)</span>
                    <button
                      type="button"
                      onClick={handleAddStratum}
                      className="text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar estrato</span>
                    </button>
                  </div>

                  {config.strata.map(s => (
                    <div key={s.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={s.name}
                        onChange={e => handleStratumChange(s.id, 'name', e.target.value)}
                        placeholder="Nombre del estrato"
                        className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
                      />
                      <input
                        type="number"
                        min={1}
                        value={s.populationNh}
                        onChange={e => handleStratumChange(s.id, 'populationNh', e.target.value)}
                        className="w-24 px-2.5 py-1.5 border border-slate-300 rounded text-xs font-mono tabular-nums bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveStratum(s.id)}
                        disabled={config.strata.length <= 1}
                        className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-40 cursor-pointer"
                        title="Eliminar estrato"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Procedure, Formula, Substitution & Verdict */}
        <div className="lg:col-span-7 space-y-6">
          {/* Verdict Banner */}
          <div className="bg-slate-900 text-white rounded-xl p-6 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs text-sky-300 font-medium">
                  Identificación Metodológica
                </div>
                <h3 className="text-lg font-bold text-white">
                  Población {result.populationType === 'finita' ? 'Finita' : 'Infinita'} · Muestreo{' '}
                  {result.samplingMethod === 'estratificado' ? 'Estratificado' : 'Aleatorio Simple'}
                </h3>
              </div>
              <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-center">
                <div className="text-[11px] text-slate-400">Tamaño de Muestra (n)</div>
                <div className="text-3xl font-extrabold font-mono tabular-nums text-sky-300">
                  {result.nRounded}
                </div>
                <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                  exacto: {result.nCalculated}
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {result.recommendation}
            </p>

            {/* Sample Adequacy Comparison with loaded CSV */}
            <div className="p-3 rounded-lg bg-slate-800/80 border border-slate-700 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                Comparación frente a la encuesta cargada (<strong>{actualSurveyN}</strong> registros):
              </span>
              <span className="font-mono font-semibold text-sky-300">
                {actualSurveyN >= result.nRounded
                  ? `Muestra suficiente (+${actualSurveyN - result.nRounded} sobre n requerido)`
                  : `Estudio piloto / exploratorio (faltan ${result.nRounded - actualSurveyN} para n=${result.nRounded})`}
              </span>
            </div>
          </div>

          {/* Formula, Substitution & Step-by-Step */}
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-2">
              Fórmula, Sustitución y Procedimiento Matemático
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <span className="font-semibold text-slate-700 block mb-1">1. Fórmula Aplicada:</span>
                <code className="block p-3 rounded-lg bg-slate-900 text-sky-300 font-mono overflow-x-auto">
                  {result.formulaText}
                </code>
              </div>

              <div>
                <span className="font-semibold text-slate-700 block mb-1">2. Sustitución de Valores:</span>
                <code className="block p-3 rounded-lg bg-slate-100 text-slate-900 border border-slate-200 font-mono overflow-x-auto">
                  {result.substitutionText}
                </code>
              </div>

              <div>
                <span className="font-semibold text-slate-700 block mb-1">3. Desarrollo Paso a Paso:</span>
                <div className="space-y-1.5 bg-slate-50 p-3.5 rounded-lg border border-slate-200 font-mono text-slate-800">
                  {result.stepByStep.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Stratified Allocation Table */}
          {result.strataResults.length > 0 && (
            <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-600" />
                    <span>Distribución por Estratos (nh = (Nh / N) × n)</span>
                  </h3>
                </div>
                <span className="text-xs font-mono text-slate-600">
                  Total n = {result.nRounded}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                      <th className="py-2.5 px-3 font-bold border border-slate-200">Estrato</th>
                      <th className="py-2.5 px-3 font-bold text-right border border-slate-200 font-mono">
                        Población (Nh)
                      </th>
                      <th className="py-2.5 px-3 font-bold text-right border border-slate-200 font-mono">
                        Peso (%)
                      </th>
                      <th className="py-2.5 px-3 font-bold text-right border border-slate-200 font-mono">
                        nh Exacto
                      </th>
                      <th className="py-2.5 px-3 font-bold text-right border border-slate-200 font-mono">
                        Muestra Asignada (nh)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {result.strataResults.map(st => (
                      <tr key={st.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 border border-slate-200 font-medium text-slate-900">
                          {st.name}
                        </td>
                        <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                          {st.populationNh.toLocaleString()}
                        </td>
                        <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                          {st.weightPercent}%
                        </td>
                        <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums text-slate-500">
                          {st.sampleNhExact}
                        </td>
                        <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums font-bold text-blue-900">
                          {st.sampleNhRounded}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-400">
                      <td className="py-2 px-3 border border-slate-200">TOTAL (Σ)</td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                        {result.strataResults.reduce((a, b) => a + b.populationNh, 0).toLocaleString()}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                        100.0%
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                        {result.nRounded}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums text-blue-900">
                        {result.strataResults.reduce((a, b) => a + b.sampleNhRounded, 0)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
