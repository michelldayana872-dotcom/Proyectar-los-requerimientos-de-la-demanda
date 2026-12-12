import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Send,
  Copy,
  Check,
  Loader2,
  BrainCircuit,
  TrendingUp,
  ShieldAlert,
  Lightbulb,
} from 'lucide-react';
import { SurveyDataset, ProcessedQuestion } from '../types/demand';
import { calculateDemandIndicators } from '../utils/statisticalEngine';

interface AIAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  dataset: SurveyDataset;
  selectedQuestion?: ProcessedQuestion | null;
}

export const AIAssistantModal: React.FC<AIAssistantModalProps> = ({
  isOpen,
  onClose,
  dataset,
  selectedQuestion,
}) => {
  const [prompt, setPrompt] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [response, setResponse] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  if (!isOpen) return null;

  const generateLocalHeuristicAnalysis = (userPrompt: string) => {
    const ind = calculateDemandIndicators(dataset);
    const p1 = dataset.questions.find(q => q.id === 'p1_herramientas');
    const p3 = dataset.questions.find(q => q.id === 'p3_necesidad');
    const p4 = dataset.questions.find(q => q.id === 'p4_si_desaparece');
    const p5 = dataset.questions.find(q => q.id === 'p5_uso_excesivo');

    const isP1 = userPrompt.toLowerCase().includes('herramienta') || selectedQuestion?.id === 'p1_herramientas';
    const isEthics = userPrompt.toLowerCase().includes('etico') || userPrompt.toLowerCase().includes('irresponsable') || selectedQuestion?.id === 'p5_uso_excesivo';
    const isSubstitution = userPrompt.toLowerCase().includes('desaparece') || userPrompt.toLowerCase().includes('sustitut') || selectedQuestion?.id === 'p4_si_desaparece';

    let output = '';

    if (selectedQuestion && !isP1 && !isEthics && !isSubstitution) {
      const topRow = selectedQuestion.table[0];
      output = `### ANÁLISIS DE VARIABLE: ${selectedQuestion.shortTitle}
**Diagnóstico Cuantitativo (N = ${selectedQuestion.validResponses}):**
${selectedQuestion.interpretation}
${topRow ? `- Categoría líder: **${topRow.category}** con **${topRow.percentage}%** (${topRow.count} respuestas).` : ''}

**Implicación de Demanda:**
${selectedQuestion.demandImplication}`;
    } else if (isP1) {
      output = `### ANÁLISIS DE HERRAMIENTAS DE IA (N = ${p1?.validResponses || dataset.totalRecords})
**Diagnóstico Cuantitativo:**
${p1?.interpretation || ''}

**Hallazgos Principales:**
1. **Liderazgo de Ecosistema:** ${ind.topTool.name} alcanza ${ind.topTool.percentage}% (${ind.topTool.mentions} menciones explícitas) y ${ind.secondTool.name} logra ${ind.secondTool.percentage}% (${ind.secondTool.mentions} menciones).
2. **Transparencia Metodológica:** Las respuestas globales ("Todas" / "Solo esas") se separan en su categoría para evitar duplicidades artificiales.

**Recomendación:**
${p1?.demandImplication || ''}`;
    } else if (isEthics) {
      output = `### DIAGNÓSTICO DE FRICCIÓN ÉTICA Y USO RESPONSABLE (N = ${p5?.validResponses || dataset.totalRecords})
**Diagnóstico Cuantitativo:**
- Percibe uso excesivo o irresponsable: **${ind.ethicalConcernRate}%**
- Postura matizada / condicional: **${ind.mixedEthicsRate}%**
- No percibe uso excesivo: **${ind.noEthicsConcernRate}%**

**Temas Detectados en Respuestas Abiertas:**
${(p5?.clusters || []).map(c => `- **${c.theme}:** ${c.percentage}% (${c.count} respuestas)`).join('\n')}

**Implicación para la Demanda:**
${p5?.demandImplication || ''}`;
    } else if (isSubstitution) {
      output = `### ANÁLISIS DE SUSTITUCIÓN Y COSTO DE OPORTUNIDAD (N = ${p4?.validResponses || dataset.totalRecords})
**Diagnóstico Cuantitativo:**
- Afectación total (severa + moderada) si desaparece la IA: **${ind.totalNegativeImpactRate}%** (Impacto severo: **${ind.substitutionImpactRate}%**)
- Sin impacto / Todo seguiría igual: **${ind.noImpactRate}%**

**Clusters Temáticos Observados:**
${(p4?.clusters || []).map(c => `- **${c.theme}:** ${c.percentage}% (${c.count} respuestas)`).join('\n')}

**Implicación Económica:**
${p4?.demandImplication || ''}`;
    } else {
      output = `### SÍNTESIS GLOBAL DEL ANÁLISIS DE LA DEMANDA (N = ${dataset.totalRecords})
**1. Penetración y Frecuencia de Uso:**
El **${ind.adoptionRate}%** utiliza IA activamente (**${ind.dailyUsageRate}%** a diario y **${ind.occasionalUsageRate}%** de forma ocasional).

**2. Liderazgo y Necesidad Percibida:**
- Herramienta líder: **${ind.topTool.name}** (${ind.topTool.percentage}%), seguida de **${ind.secondTool.name}** (${ind.secondTool.percentage}%).
- Necesidad alta percibida: **${ind.highNecessityRate}%**.
${p3?.clusters?.[0] ? `- Motivo principal observado: ${p3.clusters[0].theme} (${p3.clusters[0].percentage}%).` : ''}

**3. Costo de Sustitución y Fricción Ética:**
- Un **${ind.totalNegativeImpactRate}%** reporta afectación si desapareciera la IA (**${ind.substitutionImpactRate}%** impacto severo).
- Un **${ind.ethicalConcernRate}%** advierte uso excesivo o irresponsable.

**4. Advertencia Metodológica:**
Los resultados reflejan las respuestas observadas en esta muestra de N=${dataset.totalRecords} participantes; las estimaciones futuras requieren supuestos explícitos o series históricas reales.`;
    }

    setResponse(output);
  };

  const handleRunAnalysis = async (userPrompt: string) => {
    setLoading(true);
    setResponse(null);

    const contextData = {
      totalRecords: dataset.totalRecords,
      fileName: dataset.fileName,
      indicators: calculateDemandIndicators(dataset),
      questionContext: selectedQuestion
        ? {
            title: selectedQuestion.title,
            table: selectedQuestion.table,
            clusters: selectedQuestion.clusters,
          }
        : dataset.questions.map(q => ({
            id: q.id,
            title: q.title,
            table: q.table,
            clusters: q.clusters,
          })),
    };

    try {
      const res = await fetch('/api/ai-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: userPrompt,
          context: contextData,
        }),
      });

      const data = await res.json();
      if (data.success && data.analysis) {
        setResponse(data.analysis);
      } else {
        generateLocalHeuristicAnalysis(userPrompt);
      }
    } catch {
      generateLocalHeuristicAnalysis(userPrompt);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!response) return;
    navigator.clipboard.writeText(response);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const presetQueries = [
    {
      title: 'Síntesis ejecutiva de la demanda global',
      prompt: `Genera una síntesis ejecutiva del estado de la demanda a partir de las ${dataset.totalRecords} respuestas reales.`,
      icon: <BrainCircuit className="w-3.5 h-3.5 text-blue-500" />,
    },
    {
      title: 'Elasticidad de sustitución y costos de tiempo',
      prompt: 'Analiza el impacto que tendría la desaparición de la IA y la sustitución por métodos tradicionales.',
      icon: <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />,
    },
    {
      title: 'Diagnóstico de fricciones éticas y uso irresponsable',
      prompt: 'Analiza la percepción de uso excesivo o irresponsable observada en los datos.',
      icon: <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />,
    },
    {
      title: 'Recomendaciones académicas basadas en evidencia',
      prompt: 'Propón recomendaciones fundamentadas únicamente en los datos observados de la muestra.',
      icon: <Lightbulb className="w-3.5 h-3.5 text-sky-500" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center shadow">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                Análisis Inteligente de la Demanda con IA
              </h3>
              <p className="text-xs text-slate-300">
                {selectedQuestion
                  ? `Analizando: "${selectedQuestion.shortTitle}"`
                  : `Analizando ${dataset.totalRecords} respuestas válidas`}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
              Consultas Rápidas Sugeridas:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {presetQueries.map((pq, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setPrompt(pq.prompt);
                    handleRunAnalysis(pq.prompt);
                  }}
                  className="p-2.5 rounded-lg border border-slate-200 hover:border-blue-400 bg-slate-50 hover:bg-blue-50/50 text-left text-xs font-medium text-slate-700 flex items-center gap-2 transition cursor-pointer"
                >
                  {pq.icon}
                  <span className="truncate">{pq.title}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Escribe una pregunta analítica sobre la encuesta..."
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && prompt.trim()) {
                    handleRunAnalysis(prompt);
                  }
                }}
                className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                disabled={loading || !prompt.trim()}
                onClick={() => handleRunAnalysis(prompt)}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition shadow cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Analizar</span>
              </button>
            </div>
          </div>

          {loading && (
            <div className="p-8 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
              <p className="text-xs text-slate-600 font-medium">
                Procesando tabulaciones reales de la muestra...
              </p>
            </div>
          )}

          {response && !loading && (
            <div className="rounded-xl border border-blue-200 bg-slate-50 overflow-hidden shadow-sm">
              <div className="bg-blue-900 text-white px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold flex items-center gap-1.5">
                  <BrainCircuit className="w-4 h-4 text-sky-300" />
                  Interpretación Generada
                </span>
                <button
                  onClick={handleCopy}
                  className="px-2.5 py-1 rounded bg-blue-800 hover:bg-blue-700 text-sky-200 text-[11px] flex items-center gap-1 transition cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>

              <div className="p-5 text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed font-sans">
                {response}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
          <span>Basado en {dataset.totalRecords} respuestas válidas de Google Forms</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
