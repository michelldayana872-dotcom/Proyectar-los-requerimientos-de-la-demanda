import React, { useState } from 'react';
import {
  Users,
  TrendingUp,
  Clock,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Target,
  BrainCircuit,
  ArrowUpRight,
  QrCode,
  Smartphone,
  Copy,
  Check,
  ExternalLink,
  Download,
} from 'lucide-react';
import { DemandIndicators, SurveyDataset } from '../types/demand';
import { SimpleBarChart } from './StatCharts';
import { NavTab } from './Header';
import { QRCodeDisplay, downloadQRPng } from './QRCodeDisplay';
import { resolveMobileBaseUrl, buildShareUrl, SHARE_DESTINATIONS } from '../utils/shareLink';

interface DashboardViewProps {
  indicators: DemandIndicators;
  dataset: SurveyDataset;
  setActiveTab: (tab: NavTab) => void;
  onOpenAI: () => void;
  onOpenShareQR: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  indicators,
  dataset,
  setActiveTab,
  onOpenAI,
  onOpenShareQR,
}) => {
  const [qrTab, setQrTab] = useState<NavTab>('inicio');
  const [copiedQrLink, setCopiedQrLink] = useState(false);

  const mobileBaseUrl = resolveMobileBaseUrl();
  const qrShareUrl = buildShareUrl(mobileBaseUrl, qrTab);

  const handleCopyQrUrl = async () => {
    try {
      await navigator.clipboard.writeText(qrShareUrl);
      setCopiedQrLink(true);
      setTimeout(() => setCopiedQrLink(false), 2000);
    } catch {
      setCopiedQrLink(false);
    }
  };

  const p1 = dataset.questions.find(q => q.id === 'p1_herramientas');
  const p2 = dataset.questions.find(q => q.id === 'p2_frecuencia');
  const p3 = dataset.questions.find(q => q.id === 'p3_necesidad');
  const p4 = dataset.questions.find(q => q.id === 'p4_si_desaparece');

  const activeUsersCount =
    (p2?.table.find(r => r.category.includes('diario'))?.count || 0) +
    (p2?.table.find(r => r.category.includes('A veces'))?.count || 0) +
    (p2?.table.find(r => r.category.includes('Pocas veces'))?.count || 0);

  const dailyUsersCount = p2?.table.find(r => r.category.includes('diario'))?.count || 0;
  const severeImpactCount = p4?.table.find(r => r.category.includes('Severo'))?.count || 0;
  const atypicalP2Count = p2?.invalidResponses || 0;

  const validP2Total = p2?.validResponses || indicators.totalParticipants;
  const validP4Total = p4?.validResponses || indicators.totalParticipants;
  const topNeedTheme = p3?.clusters?.[0];

  const umbrellaToolsCount =
    (p1?.table.find(r => r.category.includes('"Todas'))?.count || 0) +
    (p1?.table.find(r => r.category.includes('"Solo esas'))?.count || 0);

  const sampleMarginError =
    indicators.totalParticipants > 0
      ? Number((1.96 * Math.sqrt(0.25 / indicators.totalParticipants) * 100).toFixed(1))
      : 0;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Hero Welcome Card */}
      <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 rounded-2xl p-6 sm:p-8 text-white border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 text-sky-300 text-xs font-semibold mb-3">
            <BrainCircuit className="w-4 h-4" />
            <span>Diagnóstico Estadístico y Análisis de Mercado · SENA</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-3">
            Sistema Inteligente de Análisis de la Demanda
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-6">
            Procesamiento estadístico, muestreo, segmentación de mercados y proyecciones sobre datos reales de Google Forms. Muestra unificada en todos los módulos:{' '}
            <strong className="text-white">{indicators.totalParticipants} encuestados válidos</strong>{' '}
            <span className="text-sky-300 text-xs sm:text-sm">
              (margen de error muestral estimado: ±{sampleMarginError}% al 95% de confianza)
            </span>.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveTab('tabulacion')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-md transition cursor-pointer"
            >
              <span>Ver Tabulaciones</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab('muestreo')}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs sm:text-sm font-medium border border-slate-700 flex items-center gap-2 transition cursor-pointer"
            >
              <Target className="w-4 h-4 text-sky-400" />
              <span>Calcular Muestreo</span>
            </button>
            <button
              onClick={onOpenAI}
              className="px-4 py-2 bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 rounded-lg text-xs sm:text-sm font-medium border border-sky-500/40 flex items-center gap-2 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-sky-300" />
              <span>Análisis IA</span>
            </button>
            <button
              onClick={onOpenShareQR}
              className="px-4 py-2 bg-emerald-600/90 hover:bg-emerald-500 text-white rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-md transition cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-emerald-100" />
              <span>Código QR Móvil</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid (100% Dynamic) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Muestra Procesada
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums mb-1">
            {indicators.totalParticipants}
          </div>
          <p className="text-xs text-slate-500 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {dataset.qualityReport.duplicateRowsRemoved} duplicados y {dataset.qualityReport.emptyRowsRemoved} vacías depuradas
            </span>
          </p>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Adopción Activa (P2)
            </span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums mb-1">
            {indicators.adoptionRate}%
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-1">
            <div className="bg-sky-600 h-full rounded-full" style={{ width: `${indicators.adoptionRate}%` }} />
          </div>
          <p className="text-xs text-slate-500">
            {indicators.dailyUsageRate}% a diario · {indicators.occasionalUsageRate}% ocasional
          </p>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Necesidad Alta (P3)
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums mb-1">
            {indicators.highNecessityRate}%
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-1">
            <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${indicators.highNecessityRate}%` }} />
          </div>
          <p className="text-xs text-slate-500">
            Consideran la IA muy necesaria o imprescindible
          </p>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Fricción Ética (P5)
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums mb-1">
            {indicators.ethicalConcernRate}%
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-1">
            <div className="bg-amber-600 h-full rounded-full" style={{ width: `${indicators.ethicalConcernRate}%` }} />
          </div>
          <p className="text-xs text-slate-500">
            Perciben uso excesivo o irresponsable
          </p>
        </div>
      </div>

      {/* Main Charts & Funnel Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Preferencia de Mercado y Herramientas Conocidas (Pregunta 1 · Selección Múltiple)
              </h2>
              <p className="text-xs text-slate-500">
                Porcentaje sobre N={p1?.validResponses || indicators.totalParticipants} encuestados válidos (1 persona puede mencionar varias herramientas)
              </p>
            </div>
            <button
              onClick={() => setActiveTab('graficos')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
            >
              <span>Ver Gráficos</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {p1 && (
            <div className="pt-2">
              <SimpleBarChart data={p1.table.slice(0, 7)} horizontal={true} />
            </div>
          )}

          <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-200/80 text-xs text-slate-700 space-y-1">
            <strong className="text-slate-900 font-semibold block">Diagnóstico Calculado (idéntico a Tabulación y Gráficos):</strong>
            <p>
              <strong className="text-blue-800">{indicators.topTool.name}</strong> obtiene mención explícita del{' '}
              <strong>{indicators.topTool.percentage}%</strong> ({indicators.topTool.mentions} de {p1?.validResponses || indicators.totalParticipants} encuestados), seguido por{' '}
              <strong className="text-sky-800">{indicators.secondTool.name}</strong> con{' '}
              <strong>{indicators.secondTool.percentage}%</strong> ({indicators.secondTool.mentions} de {p1?.validResponses || indicators.totalParticipants} encuestados).
              {umbrellaToolsCount > 0 && (
                <span>
                  {' '}Las {umbrellaToolsCount} respuestas globales ("Todas" / "Solo esas") se muestran por separado para no inflar ni duplicar marcas específicas.
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Right Column: Dynamic Funnel */}
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              Embudo de Madurez de la Demanda
            </h2>
            <p className="text-xs text-slate-500">
              Misma muestra base N={indicators.totalParticipants} participantes en todas las etapas
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex justify-between items-center mb-1 text-xs font-medium">
                <span className="text-slate-700">1. Participantes Válidos en la Muestra</span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {p1?.validResponses || 0} / {indicators.totalParticipants} (100%)
                </span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-blue-600 h-full"
                  style={{
                    width: `${
                      indicators.totalParticipants > 0
                        ? ((p1?.validResponses || 0) / indicators.totalParticipants) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex justify-between items-center mb-1 text-xs font-medium">
                <span className="text-slate-700">2. Uso Activo (Diario + Ocasional)</span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {indicators.adoptionRate}%
                </span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                <div className="bg-sky-500 h-full" style={{ width: `${indicators.adoptionRate}%` }} />
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">
                {activeUsersCount} de {validP2Total} encuestados
                {atypicalP2Count > 0 ? ` (${validP2Total - atypicalP2Count} en escala + ${atypicalP2Count} atípica)` : ''}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex justify-between items-center mb-1 text-xs font-medium">
                <span className="text-slate-700">3. Uso Intensivo Diario</span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {indicators.dailyUsageRate}%
                </span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full" style={{ width: `${indicators.dailyUsageRate}%` }} />
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">
                {dailyUsersCount} de {validP2Total} encuestados
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex justify-between items-center mb-1 text-xs font-medium">
                <span className="text-slate-700">4. Impacto Severo sin IA</span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {indicators.substitutionImpactRate}%
                </span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                <div className="bg-amber-500 h-full" style={{ width: `${indicators.substitutionImpactRate}%` }} />
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">
                {severeImpactCount} de {validP4Total} encuestados
              </span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-blue-50 border border-blue-100 text-xs text-blue-900 space-y-1">
            <span className="font-semibold block">Índice Sintético de Demanda (NDS):</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums text-blue-900">
                {indicators.netDemandScore}
              </span>
              <span className="text-slate-600">/ 100 pts (muestra N={indicators.totalParticipants})</span>
            </div>
            <p className="text-[10px] text-blue-800 font-mono">
              NDS = 0.30({indicators.adoptionRate}) + 0.40({indicators.highNecessityRate}) + 0.30({indicators.dailyUsageRate})
            </p>
          </div>
        </div>
      </div>

      {/* Strategic Insights Cards (100% Dynamic & Prudent) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-2">
          <h3 className="font-bold text-sm text-slate-900">1. Motivador Principal en la Muestra (P3)</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {topNeedTheme
              ? `El ${topNeedTheme.percentage}% (${topNeedTheme.count} de ${p3?.validResponses}) señala como motivo principal: ${topNeedTheme.theme.toLowerCase()}.`
              : 'Motivación calculada dinámicamente según las respuestas cargadas.'}
          </p>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-2">
          <h3 className="font-bold text-sm text-slate-900">2. Sensibilidad a la Sustitución (P4)</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            En los {validP4Total} participantes, un <strong>{indicators.totalNegativeImpactRate}%</strong> reporta impacto severo o moderado si la IA desapareciera ({indicators.substitutionImpactRate}% severo), y un <strong>{indicators.noImpactRate}%</strong> indica que nada cambiaría.
          </p>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm space-y-2">
          <h3 className="font-bold text-sm text-slate-900">3. Indicadores de Fricción Ética (P5)</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            El <strong>{indicators.ethicalConcernRate}%</strong> de la muestra percibe uso excesivo o irresponsable, un <strong>{indicators.mixedEthicsRate}%</strong> mantiene postura matizada y el <strong>{indicators.noEthicsConcernRate}%</strong> no percibe riesgo.
          </p>
        </div>
      </div>

      {/* Mobile QR Code Panel */}
      <div className="bg-white rounded-2xl p-6 border border-blue-200 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-4 flex flex-col items-center justify-center bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2.5">
            <QRCodeDisplay value={qrShareUrl} size={180} alt="Código QR para abrir en el teléfono" />
            <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-blue-600" />
              <span>Escanea con la cámara de tu teléfono</span>
            </span>
          </div>

          <div className="md:col-span-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">
                Abre las Tabulaciones, Gráficas y Análisis en tu Teléfono
              </h2>

              <button
                onClick={onOpenShareQR}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer transition"
              >
                <Download className="w-3.5 h-3.5 text-sky-400" />
                <span>Ampliar / Descargar QR</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {SHARE_DESTINATIONS.map(dest => (
                <button
                  key={dest.id}
                  onClick={() => setQrTab(dest.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    qrTab === dest.id
                      ? 'bg-blue-600 text-white font-semibold shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {dest.shortLabel}
                </button>
              ))}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <a
                href={qrShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-blue-700 hover:text-blue-900 underline break-all"
              >
                {qrShareUrl}
              </a>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={handleCopyQrUrl}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  {copiedQrLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-200" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => downloadQRPng(qrShareUrl, `qr-${qrTab}.png`)}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG</span>
                </button>
                <a
                  href={qrShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
