import React, { useState } from 'react';
import {
  TrendingUp,
  Users,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Compass,
  ShieldCheck,
  Zap,
  Calculator,
  Scale,
} from 'lucide-react';
import { SurveyDataset, DemandIndicators } from '../types/demand';

export interface DemandBalanceConfig {
  targetPopulationP: number;
  perCapitaConsumptionC: number;
  availableSupply: number;
  projectedGrowthPercent: number;
}

interface DemandAnalysisViewProps {
  dataset: SurveyDataset;
  indicators: DemandIndicators;
  balanceConfig: DemandBalanceConfig;
  onChangeBalanceConfig: (next: DemandBalanceConfig) => void;
  onOpenAI: () => void;
}

export const DemandAnalysisView: React.FC<DemandAnalysisViewProps> = ({
  dataset,
  indicators,
  balanceConfig,
  onChangeBalanceConfig,
  onOpenAI,
}) => {
  const p3 = dataset.questions.find(q => q.id === 'p3_necesidad');
  const p4 = dataset.questions.find(q => q.id === 'p4_si_desaparece');
  const p5 = dataset.questions.find(q => q.id === 'p5_uso_excesivo');

  const topNeedsClusters = p3?.clusters || [];
  const inactivePct = indicators.inactiveOrInvalidRate;

  // 7. SENA Demand Balance & Per Capita Demand: D = P x C
  const perCapitaDemandD =
    balanceConfig.targetPopulationP * balanceConfig.perCapitaConsumptionC;
  const currentEffectiveDemand = Math.round(
    balanceConfig.targetPopulationP * (indicators.adoptionRate / 100)
  );
  const potentialDemand = Math.round(
    balanceConfig.targetPopulationP *
      ((indicators.adoptionRate + indicators.inactiveOrInvalidRate) / 100)
  );
  const unsatisfiedDemand = Math.max(
    0,
    currentEffectiveDemand - balanceConfig.availableSupply
  );
  const projectedDemandNext = Math.round(
    currentEffectiveDemand * (1 + balanceConfig.projectedGrowthPercent / 100)
  );

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Banner */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">
              Análisis Integral de la Demanda y Balance de Mercado
            </h2>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Resultados observados en la encuesta (N={indicators.totalParticipants}) diferenciados de las estimaciones de demanda per cápita (D = P × C), oferta disponible y demanda insatisfecha.
          </p>
        </div>

        <button
          onClick={onOpenAI}
          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-sm transition flex-shrink-0 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-sky-200" />
          <span>Generar Diagnóstico con IA</span>
        </button>
      </div>

      {/* OBSERVED VS ESTIMATED DISTINCTION BANNER */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Separación Metodológica Obligatoria:</strong> Las secciones 1, 2 y 3 reflejan exclusivamente <strong>resultados observados</strong> en las {indicators.totalParticipants} encuestas procesadas. La sección 4 calcula <strong>estimaciones teóricas de mercado</strong> mediante parámetros ingresados por el investigador (P, C y Oferta Disponible).
        </p>
      </div>

      {/* 1. Demand Segments (Strictly Dynamic) */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-5">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <span>1. Comportamiento de Uso Observado en la Encuesta</span>
            </h3>
            <p className="text-xs text-slate-500">
              Distribución real de frecuencia de uso e intención en la muestra analizada
            </p>
          </div>
          <span className="text-xs font-mono text-blue-900 font-semibold">
            N = {indicators.totalParticipants} participantes
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Segment A */}
          <div className="p-5 rounded-xl border border-blue-200 bg-blue-50/30 space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  Uso Intensivo
                </span>
                <h4 className="font-bold text-base text-slate-900 mt-0.5">
                  Usuarios Diarios / Permanentes
                </h4>
              </div>
              <span className="text-2xl font-extrabold text-blue-900 font-mono tabular-nums">
                {indicators.dailyUsageRate}%
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Integran herramientas de IA diariamente en su quehacer académico, docente o técnico.
            </p>
            <div className="space-y-1 text-xs text-slate-700 pt-2 border-t border-blue-200">
              <div className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-700" />
                <span>Frecuencia: A diario / Siempre</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <Zap className="w-3.5 h-3.5 text-amber-600" />
                <span>Alta retención de demanda</span>
              </div>
            </div>
          </div>

          {/* Segment B */}
          <div className="p-5 rounded-xl border border-slate-200 bg-white space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
                  Uso Ocasional
                </span>
                <h4 className="font-bold text-base text-slate-900 mt-0.5">
                  Usuarios Intermitentes
                </h4>
              </div>
              <span className="text-2xl font-extrabold text-sky-800 font-mono tabular-nums">
                {indicators.occasionalUsageRate}%
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Utilizan la IA "a veces" o "pocas veces" ante tareas puntuales, consultas o creación de contenido.
            </p>
            <div className="space-y-1 text-xs text-slate-700 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
                <span>Segmento con potencial de conversión</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <Zap className="w-3.5 h-3.5 text-slate-500" />
                <span>Sensible a facilidad de uso y costo</span>
              </div>
            </div>
          </div>

          {/* Segment C */}
          <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  No Uso / Atípico
                </span>
                <h4 className="font-bold text-base text-slate-900 mt-0.5">
                  Sin Uso Declarado / Respuesta Atípica
                </h4>
              </div>
              <span className="text-2xl font-extrabold text-slate-700 font-mono tabular-nums">
                {inactivePct}%
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Porcentaje de encuestados que indicaron "Nunca" o cuya respuesta no especificó frecuencia en la escala solicitada.
            </p>
            <div className="space-y-1 text-xs text-slate-700 pt-2 border-t border-slate-200">
              <div className="flex items-center gap-1.5 font-medium">
                <AlertTriangle className="w-3.5 h-3.5 text-slate-500" />
                <span>Baja o nula recurrencia declarada</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Needs Analysis & Substitution/Ethical Friction (100% Dynamic) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              <span>2. Necesidades Reales Identificadas (Pregunta 3)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Categorización temática calculada automáticamente sobre {p3?.validResponses || 0} respuestas
            </p>
          </div>

          <div className="space-y-3 text-xs">
            {topNeedsClusters.length > 0 ? (
              topNeedsClusters.map((cl, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex justify-between items-center gap-2 font-bold text-slate-900">
                    <span>{cl.theme}</span>
                    <span className="text-blue-700 font-mono tabular-nums flex-shrink-0">
                      {cl.percentage}% ({cl.count})
                    </span>
                  </div>
                  {cl.sampleQuotes[0] && (
                    <p className="text-slate-600 italic">"{cl.sampleQuotes[0]}"</p>
                  )}
                </div>
              ))
            ) : (
              <p className="text-slate-500 text-xs">Sin datos temáticos disponibles en la pregunta de necesidad.</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>3. Sustitución y Fricciones Éticas Observadas</span>
            </h3>
            <p className="text-xs text-slate-500">
              Indicadores calculados directamente de P4 y P5
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-lg bg-amber-50/50 border border-amber-200/80 space-y-1">
              <div className="flex items-center justify-between font-bold text-amber-900">
                <span>Sensibilidad ante Desaparición de la IA (P4)</span>
                <span className="font-mono tabular-nums">{indicators.totalNegativeImpactRate}% afectado</span>
              </div>
              <p className="text-slate-700 leading-relaxed">
                {p4?.interpretation || 'Sin datos de impacto.'}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-red-50/40 border border-red-200 space-y-1">
              <div className="flex items-center justify-between font-bold text-red-900">
                <span>Preocupación por Uso Excesivo o Irresponsable (P5)</span>
                <span className="font-mono tabular-nums">{indicators.ethicalConcernRate}% alerta</span>
              </div>
              <p className="text-slate-700 leading-relaxed">
                {p5?.interpretation || 'Sin datos éticos.'}
              </p>
            </div>

            <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 space-y-1">
              <div className="font-bold text-blue-900">
                Oportunidad de Mercado Derivada:
              </div>
              <p className="text-slate-700 leading-relaxed">
                {p5?.demandImplication || 'Sin implicaciones disponibles.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. SENA PER CAPITA DEMAND (D = P x C) & MARKET BALANCE */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-blue-600" />
              <span>4. Demanda Per Cápita (D = P × C) y Balance Oferta vs. Demanda (Estimaciones)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Ingrese los parámetros reales de su mercado objetivo para estimar demanda actual, potencial, oferta disponible y demanda insatisfecha.
            </p>
          </div>
          <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2.5 py-1 rounded">
            Basado en adopción observada: {indicators.adoptionRate}%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Población Objetivo (P)
            </label>
            <input
              type="number"
              min={1}
              value={balanceConfig.targetPopulationP}
              onChange={e =>
                onChangeBalanceConfig({
                  ...balanceConfig,
                  targetPopulationP: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Consumo Per Cápita (C: usos/mes o licencias)
            </label>
            <input
              type="number"
              min={0.1}
              step={0.5}
              value={balanceConfig.perCapitaConsumptionC}
              onChange={e =>
                onChangeBalanceConfig({
                  ...balanceConfig,
                  perCapitaConsumptionC: Math.max(0.1, Number(e.target.value) || 1),
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Oferta Disponible Actual (cupos/licencias)
            </label>
            <input
              type="number"
              min={0}
              value={balanceConfig.availableSupply}
              onChange={e =>
                onChangeBalanceConfig({
                  ...balanceConfig,
                  availableSupply: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Crecimiento Proyectado (%)
            </label>
            <input
              type="number"
              step={1}
              value={balanceConfig.projectedGrowthPercent}
              onChange={e =>
                onChangeBalanceConfig({
                  ...balanceConfig,
                  projectedGrowthPercent: Number(e.target.value) || 0,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-sm"
            />
          </div>
        </div>

        {/* Formula D = P x C */}
        <div className="p-4 rounded-xl bg-slate-900 text-white text-xs space-y-1.5">
          <div className="font-semibold text-sky-300">Fórmula de Demanda Per Cápita: D = P × C</div>
          <div className="font-mono">
            D = {balanceConfig.targetPopulationP.toLocaleString()} × {balanceConfig.perCapitaConsumptionC} ={' '}
            <strong className="text-lg text-white">
              {perCapitaDemandD.toLocaleString()} unidades/usos totales por período
            </strong>
          </div>
        </div>

        {/* Balance Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block">Demanda Actual Estimada</span>
            <strong className="text-xl font-mono tabular-nums text-slate-900">
              {currentEffectiveDemand.toLocaleString()}
            </strong>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              P × {indicators.adoptionRate}% adopción
            </span>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block">Demanda Potencial</span>
            <strong className="text-xl font-mono tabular-nums text-blue-900">
              {potentialDemand.toLocaleString()}
            </strong>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              P × 100% universo objetivo
            </span>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block">Oferta Disponible</span>
            <strong className="text-xl font-mono tabular-nums text-slate-900">
              {balanceConfig.availableSupply.toLocaleString()}
            </strong>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              Capacidad ofertada actual
            </span>
          </div>

          <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200">
            <span className="text-blue-900 block font-semibold">Demanda Insatisfecha</span>
            <strong className="text-xl font-mono tabular-nums text-blue-900">
              {unsatisfiedDemand.toLocaleString()}
            </strong>
            <span className="text-[11px] text-blue-800 block mt-0.5">
              Demanda Actual − Oferta
            </span>
          </div>

          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200">
            <span className="text-emerald-900 block font-semibold">Demanda Proyectada (+1)</span>
            <strong className="text-xl font-mono tabular-nums text-emerald-900">
              {projectedDemandNext.toLocaleString()}
            </strong>
            <span className="text-[11px] text-emerald-800 block mt-0.5">
              +{balanceConfig.projectedGrowthPercent}% tasa proyectada
            </span>
          </div>
        </div>
      </div>

      {/* 5. SWOT Matrix (100% Dynamic Numbers) */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Compass className="w-4 h-4 text-blue-600" />
            <span>5. Matriz Estratégica FODA Calculada sobre la Muestra</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
            <h4 className="font-bold text-emerald-900">Fortalezas Observadas</h4>
            <ul className="list-disc list-inside text-emerald-950 space-y-1">
              <li>Adopción activa del {indicators.adoptionRate}% en la muestra (N={indicators.totalParticipants}).</li>
              <li>
                Liderazgo claro de {indicators.topTool.name} ({indicators.topTool.percentage}%) y {indicators.secondTool.name} ({indicators.secondTool.percentage}%).
              </li>
              <li>Necesidad alta percibida en el {indicators.highNecessityRate}% de los encuestados.</li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
            <h4 className="font-bold text-blue-900">Oportunidades de Mercado</h4>
            <ul className="list-disc list-inside text-blue-950 space-y-1">
              <li>Demanda insatisfecha estimada de {unsatisfiedDemand.toLocaleString()} unidades frente a la oferta ingresada.</li>
              <li>Creación de programas formativos en uso ético y verificación crítica de respuestas.</li>
              <li>Conversión del segmento ocasional ({indicators.occasionalUsageRate}%) hacia uso especializado.</li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
            <h4 className="font-bold text-amber-900">Debilidades Detectadas</h4>
            <ul className="list-disc list-inside text-amber-950 space-y-1">
              <li>El {indicators.occasionalUsageRate}% mantiene un uso esporádico u ocasional.</li>
              <li>El {indicators.noImpactRate}% manifiesta nulo impacto operativo si la herramienta desapareciera.</li>
              <li>{indicators.lowNecessityRate}% percibe baja o nula necesidad en su labor actual.</li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
            <h4 className="font-bold text-rose-900">Amenazas del Entorno</h4>
            <ul className="list-disc list-inside text-rose-950 space-y-1">
              <li>El {indicators.ethicalConcernRate}% advierte uso excesivo, copia pasiva o riesgos de seguridad.</li>
              <li>Posibles restricciones institucionales por dependencia sin análisis crítico.</li>
              <li>Riesgo de desinformación cuando se aceptan respuestas sin validar fuentes.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
