export interface TableRow {
  category: string;
  count: number; // fi (Frecuencia absoluta)
  relativeFreq: number; // hi (Frecuencia relativa)
  percentage: number; // % (Porcentaje)
  cumulativeFreq: number; // Fi (Frecuencia acumulada)
  cumulativePercent: number; // % Acumulado
}

export interface ThematicCluster {
  theme: string;
  count: number;
  percentage: number;
  sentiment: 'favorable' | 'moderado' | 'critico' | 'neutral';
  keywords: string[];
  sampleQuotes: string[];
}

export type QuestionFormatType = 'cerrada' | 'abierta' | 'mixta' | 'seleccion_multiple';

export interface ProcessedQuestion {
  id: string;
  originalIndex: number;
  title: string;
  shortTitle: string;
  variableName: string;
  questionFormat: QuestionFormatType;
  isMultiResponse?: boolean;
  type: 'frequency' | 'tools_multi' | 'open_text' | 'yes_no' | 'general';
  validResponses: number;
  emptyResponses: number;
  invalidResponses: number;
  table: TableRow[];
  clusters?: ThematicCluster[];
  chartTypeDefault: 'bar' | 'pie' | 'doughnut' | 'horizontal_bar';
  interpretation: string;
  demandImplication: string;
}

export interface DataQualityIssue {
  rowIndex: number;
  type: 'vacia' | 'duplicada' | 'invalida';
  participantLabel: string;
  detail: string;
}

export interface DataQualityReport {
  totalRawRows: number;
  validRowsCount: number;
  emptyRowsRemoved: number;
  duplicateRowsRemoved: number;
  invalidCellsCount: number;
  emptyCellsCount: number;
  cleaningApplied: boolean;
  issues: DataQualityIssue[];
  openQuestionsCount: number;
  closedQuestionsCount: number;
  mixedOrMultiQuestionsCount: number;
}

export interface SurveyDataset {
  name: string;
  fileName: string;
  loadedAt: string;
  totalRecords: number;
  columns: string[];
  rawRows: Record<string, string>[];
  uncleanedRows: Record<string, string>[];
  qualityReport: DataQualityReport;
  questions: ProcessedQuestion[];
}

export interface DemandIndicators {
  totalParticipants: number;
  dailyUsageRate: number; // % diario
  occasionalUsageRate: number; // % a veces + pocas veces
  adoptionRate: number; // % total que usa IA
  inactiveOrInvalidRate: number;
  topTool: { name: string; percentage: number; mentions: number };
  secondTool: { name: string; percentage: number; mentions: number };
  highNecessityRate: number; // % considera muy necesario
  moderateNecessityRate: number;
  lowNecessityRate: number;
  substitutionImpactRate: number; // % impacto severo si desaparece
  totalNegativeImpactRate: number; // % impacto severo + moderado si desaparece
  noImpactRate: number;
  ethicalConcernRate: number; // % percibe uso irresponsable o excesivo
  mixedEthicsRate: number;
  noEthicsConcernRate: number;
  netDemandScore: number; // Índice sintético de demanda 0-100
}

export interface ProjectionScenario {
  name: string;
  annualGrowth: number;
  marketShare: number;
  year1: number;
  year2: number;
  year3: number;
  description: string;
}

export interface DemandProjectionConfig {
  tamPopulation: number; // Mercado total disponible
  samSegmentPercent: number; // Segmento alcanzable %
  adoptionConversionRate: number; // Conversión esperada %
  currentSampleDemandRate: number; // Demanda observada en la encuesta
  scenarios: ProjectionScenario[];
}

export type ForecastCategory =
  | 'cualitativos'
  | 'series_estacionarias'
  | 'series_tendencia'
  | 'series_estacionales'
  | 'modelos_causales';

export interface MethodForecastModel {
  id: string;
  name: string;
  category: ForecastCategory;
  categoryLabel: string;
  subType: string;
  suitabilityScore: number; // 0-100 rating based on the interview data structure
  verdictRank: number; // 1 = highest accuracy/fit
  isBestFit: boolean;
  formula: string;
  dataRequirements: string;
  whyFitsOrFails: string;
  projections: {
    year1: number;
    year2: number;
    year3: number;
  };
  metrics?: {
    rSquared?: number;
    alpha?: number;
    beta?: number;
    gamma?: number;
    slope?: number;
    intercept?: number;
    notes?: string;
  };
}

/**
 * SENA Sampling Types
 */
export interface StratumInput {
  id: string;
  name: string;
  populationNh: number;
}

export interface StratumAllocationResult {
  id: string;
  name: string;
  populationNh: number;
  weightPercent: number;
  sampleNhExact: number;
  sampleNhRounded: number;
}

export interface SamplingResult {
  populationType: 'finita' | 'infinita';
  samplingMethod: 'estratificado' | 'aleatorio_simple';
  zScore: number;
  confidenceLevel: number;
  marginError: number;
  p: number;
  q: number;
  populationN: number | null;
  nCalculated: number;
  nRounded: number;
  samplingFraction: number | null;
  formulaText: string;
  substitutionText: string;
  stepByStep: string[];
  strataResults: StratumAllocationResult[];
  recommendation: string;
}

/**
 * SENA Statistical Methods Types
 */
export interface DescriptiveStatsResult {
  variableName: string;
  n: number;
  sum: number;
  mean: number;
  median: number;
  mode: number | null;
  min: number;
  max: number;
  stdDev: number;
  interpretation: string;
}

export interface MovingAverageRow {
  periodIndex: number;
  periodLabel: string;
  observedY: number;
  movingAverage: number | null;
  error: number | null;
  absError: number | null;
  calculationDetail: string;
}

export interface LeastSquaresRow {
  periodIndex: number;
  periodLabel: string;
  x: number;
  y: number;
  xy: number;
  x2: number;
  y2: number;
  yHat: number;
  residual: number;
}

export interface LeastSquaresResult {
  n: number;
  rows: LeastSquaresRow[];
  sumX: number;
  sumY: number;
  sumXY: number;
  sumX2: number;
  sumY2: number;
  meanX: number;
  meanY: number;
  slopeB: number;
  interceptA: number;
  rSquared: number;
  equationText: string;
  formulaBSubstitution: string;
  formulaASubstitution: string;
  futureProjections: { periodLabel: string; x: number; projectedY: number }[];
  interpretation: string;
}

export interface PearsonCorrelationResult {
  xLabel: string;
  yLabel: string;
  n: number;
  r: number;
  rSquared: number;
  direction: 'positiva' | 'negativa' | 'cercana_a_cero';
  strength: 'muy_fuerte' | 'fuerte' | 'moderada' | 'debil' | 'nula_o_muy_debil';
  sumX: number;
  sumY: number;
  sumXY: number;
  sumX2: number;
  sumY2: number;
  substitutionText: string;
  interpretation: string;
}

export interface HistoricalPeriodInput {
  id: string;
  label: string;
  value: number;
}

export interface GrowthProjectionStep {
  step: number;
  periodLabel: string;
  ratePercent: number;
  projectedValue: number;
  substitution: string;
}

/**
 * SENA Market Segmentation Types
 */
export type SegmentationCriterionKey =
  | 'geografica'
  | 'demografica'
  | 'socioeconomica'
  | 'preferencias'
  | 'comportamiento'
  | 'frecuencia_uso'
  | 'necesidades';

export interface SegmentCriterionAnalysis {
  key: SegmentationCriterionKey;
  title: string;
  collectedInSurvey: boolean;
  sourceColumnName: string | null;
  statusNote: string;
  segments: TableRow[];
  interpretation: string;
}
