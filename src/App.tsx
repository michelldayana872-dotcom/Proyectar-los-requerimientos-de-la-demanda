import React, { useState, useMemo, useEffect } from 'react';
import { Header, NavTab } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { UploadView } from './components/UploadView';
import { SamplingView, SamplingConfigState } from './components/SamplingView';
import { TabulationView } from './components/TabulationView';
import { StatisticsView } from './components/StatisticsView';
import { SegmentationView } from './components/SegmentationView';
import { ChartsView } from './components/ChartsView';
import { DemandAnalysisView, DemandBalanceConfig } from './components/DemandAnalysisView';
import { ProjectionsView, GrowthProjectionConfig } from './components/ProjectionsView';
import { AcademicReportView } from './components/AcademicReportView';
import { AIAssistantModal } from './components/AIAssistantModal';
import { ManualModal } from './components/ManualModal';
import { ShareQRModal } from './components/ShareQRModal';

import { ATTACHED_SURVEY_CSV } from './data/surveyDataset';
import {
  parseCSVString,
  processSurveyDataset,
  calculateDemandIndicators,
  downloadAllTablesExcel,
} from './utils/statisticalEngine';
import {
  getInitialTabFromUrl,
  getSnapshotIdFromUrl,
} from './utils/shareLink';
import {
  SurveyDataset,
  ProcessedQuestion,
  HistoricalPeriodInput,
} from './types/demand';

const INITIAL_SAMPLING_CONFIG: SamplingConfigState = {
  populationKnown: true,
  populationN: 1000,
  confidenceLevel: 95,
  zScore: 1.96,
  marginErrorPercent: 5,
  pPercent: 50,
  useStratified: false,
  strata: [
    { id: 's1', name: 'Aprendices / Estudiantes', populationNh: 600 },
    { id: 's2', name: 'Instructores / Docentes', populationNh: 250 },
    { id: 's3', name: 'Administrativos / Otros', populationNh: 150 },
  ],
};

// Zeroed by default so no fabricated historical series is presented as real survey data
const INITIAL_HISTORICAL_PERIODS: HistoricalPeriodInput[] = [
  { id: 'p1', label: 'Período 1', value: 0 },
  { id: 'p2', label: 'Período 2', value: 0 },
  { id: 'p3', label: 'Período 3', value: 0 },
  { id: 'p4', label: 'Período 4', value: 0 },
];

const INITIAL_GROWTH_CONFIG: GrowthProjectionConfig = {
  initialPopulationPi: 1000,
  fixedRatePercent: 12,
  horizonPeriods: 3,
  variableRates: [10, 12, 15],
};

const INITIAL_BALANCE_CONFIG: DemandBalanceConfig = {
  targetPopulationP: 1000,
  perCapitaConsumptionC: 4,
  availableSupply: 300,
  projectedGrowthPercent: 12,
};

export default function App() {
  // Initialize with real attached survey responses
  const [dataset, setDataset] = useState<SurveyDataset>(() => {
    return parseCSVString(ATTACHED_SURVEY_CSV, 'Untitled_form__Responses__b74c237b.csv');
  });
  const [isDefaultDataset, setIsDefaultDataset] = useState<boolean>(true);

  // Lifted academic configurations synced across Sampling, Statistics, Demand, Projections, and 14-section Report
  const [samplingConfig, setSamplingConfig] = useState<SamplingConfigState>(INITIAL_SAMPLING_CONFIG);
  const [historicalPeriods, setHistoricalPeriods] = useState<HistoricalPeriodInput[]>(
    INITIAL_HISTORICAL_PERIODS
  );
  const [movingAvgWindow, setMovingAvgWindow] = useState<number>(3);
  const [growthConfig, setGrowthConfig] = useState<GrowthProjectionConfig>(INITIAL_GROWTH_CONFIG);
  const [balanceConfig, setBalanceConfig] = useState<DemandBalanceConfig>(INITIAL_BALANCE_CONFIG);

  const [activeTab, setActiveTabState] = useState<NavTab>(() => getInitialTabFromUrl());
  const [isAIModalOpen, setIsAIModalOpen] = useState<boolean>(false);
  const [isManualOpen, setIsManualOpen] = useState<boolean>(false);
  const [isShareQROpen, setIsShareQROpen] = useState<boolean>(false);
  const [aiTargetQuestion, setAiTargetQuestion] = useState<ProcessedQuestion | null>(null);

  const setActiveTab = (tab: NavTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (tab === 'inicio') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', tab);
      }
      window.history.replaceState(null, '', url.toString());
    }
  };

  // Load shared snapshot if opened from a custom QR link (?s=...)
  useEffect(() => {
    const snapshotId = getSnapshotIdFromUrl();
    if (!snapshotId) return;

    fetch(`/api/share-snapshot/${encodeURIComponent(snapshotId)}`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data?.success && Array.isArray(data.rawRows) && data.rawRows.length > 0) {
          const loaded = processSurveyDataset(data.rawRows, data.fileName);
          setDataset(loaded);
          setIsDefaultDataset(false);
        }
      })
      .catch(() => {
        // Fallback silently to default dataset
      });
  }, []);

  // Dynamic indicators recalculation
  const indicators = useMemo(() => {
    return calculateDemandIndicators(dataset);
  }, [dataset]);

  const handleResetData = () => {
    const original = parseCSVString(ATTACHED_SURVEY_CSV, 'Untitled_form__Responses__b74c237b.csv');
    setDataset(original);
    setIsDefaultDataset(true);
  };

  const handleOpenGlobalAI = () => {
    setAiTargetQuestion(null);
    setIsAIModalOpen(true);
  };

  const handleOpenQuestionAI = (question: ProcessedQuestion) => {
    setAiTargetQuestion(question);
    setIsAIModalOpen(true);
  };

  const handleExportExcel = () => {
    downloadAllTablesExcel(dataset);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      {/* Top Navigation Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        datasetName={dataset.fileName}
        totalRecords={dataset.totalRecords}
        onOpenAI={handleOpenGlobalAI}
        onResetData={handleResetData}
        onExportExcel={handleExportExcel}
        onOpenManual={() => setIsManualOpen(true)}
        onOpenShareQR={() => setIsShareQROpen(true)}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'inicio' && (
          <DashboardView
            indicators={indicators}
            dataset={dataset}
            setActiveTab={setActiveTab}
            onOpenAI={handleOpenGlobalAI}
            onOpenShareQR={() => setIsShareQROpen(true)}
          />
        )}

        {activeTab === 'cargar-datos' && (
          <UploadView
            dataset={dataset}
            onDatasetLoaded={newDs => {
              setDataset(newDs);
              setIsDefaultDataset(false);
            }}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'muestreo' && (
          <SamplingView
            config={samplingConfig}
            onChangeConfig={setSamplingConfig}
            actualSurveyN={dataset.totalRecords}
          />
        )}

        {activeTab === 'tabulacion' && (
          <TabulationView
            dataset={dataset}
            onOpenAIQuestion={handleOpenQuestionAI}
          />
        )}

        {activeTab === 'estadistica' && (
          <StatisticsView
            dataset={dataset}
            historicalPeriods={historicalPeriods}
            onChangeHistoricalPeriods={setHistoricalPeriods}
            movingAvgWindow={movingAvgWindow}
            onChangeMovingAvgWindow={setMovingAvgWindow}
          />
        )}

        {activeTab === 'segmentacion' && (
          <SegmentationView dataset={dataset} />
        )}

        {activeTab === 'graficos' && (
          <ChartsView
            dataset={dataset}
            historicalPeriods={historicalPeriods}
            onOpenAIQuestion={handleOpenQuestionAI}
          />
        )}

        {activeTab === 'analisis-demanda' && (
          <DemandAnalysisView
            dataset={dataset}
            indicators={indicators}
            balanceConfig={balanceConfig}
            onChangeBalanceConfig={setBalanceConfig}
            onOpenAI={handleOpenGlobalAI}
          />
        )}

        {activeTab === 'proyecciones' && (
          <ProjectionsView
            indicators={indicators}
            dataset={dataset}
            historicalPeriods={historicalPeriods}
            onChangeHistoricalPeriods={setHistoricalPeriods}
            movingAvgWindow={movingAvgWindow}
            growthConfig={growthConfig}
            onChangeGrowthConfig={setGrowthConfig}
          />
        )}

        {activeTab === 'informe-final' && (
          <AcademicReportView
            dataset={dataset}
            indicators={indicators}
            samplingConfig={samplingConfig}
            historicalPeriods={historicalPeriods}
            movingAvgWindow={movingAvgWindow}
            growthConfig={growthConfig}
            balanceConfig={balanceConfig}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="no-print bg-slate-900 text-slate-400 border-t border-slate-800 py-6 text-xs mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-200">
              Sistema Inteligente de Análisis de la Demanda
            </span>
            <span>·</span>
            <span>SENA · Estadística, Mercados y Google Forms Analytics</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-slate-500">
            <span>Muestra activa: {dataset.totalRecords} participantes</span>
            <span>·</span>
            <button
              onClick={() => setActiveTab('informe-final')}
              className="text-sky-400 hover:text-sky-300 font-medium cursor-pointer"
            >
              Informe 14 Secciones
            </button>
            <span>·</span>
            <button
              onClick={handleExportExcel}
              className="text-emerald-400 hover:text-emerald-300 font-medium cursor-pointer"
            >
              Descargar Excel
            </button>
            <span>·</span>
            <button
              onClick={() => setIsManualOpen(true)}
              className="text-sky-300 hover:text-white font-medium cursor-pointer"
            >
              Manual de Usuario
            </button>
            <span>·</span>
            <button
              onClick={() => setIsShareQROpen(true)}
              className="text-emerald-300 hover:text-white font-medium cursor-pointer"
            >
              Código QR
            </button>
          </div>
        </div>
      </footer>

      {/* AI Assistant Modal */}
      <AIAssistantModal
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        dataset={dataset}
        selectedQuestion={aiTargetQuestion}
      />

      {/* Role-based Manual Modal */}
      <ManualModal
        isOpen={isManualOpen}
        onClose={() => setIsManualOpen(false)}
      />

      {/* QR Code & Mobile Share Link Modal */}
      <ShareQRModal
        isOpen={isShareQROpen}
        onClose={() => setIsShareQROpen(false)}
        currentTab={activeTab}
        dataset={dataset}
        isDefaultDataset={isDefaultDataset}
      />
    </div>
  );
}
