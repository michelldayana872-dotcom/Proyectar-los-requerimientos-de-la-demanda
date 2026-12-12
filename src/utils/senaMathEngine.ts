import {
  SamplingResult,
  StratumInput,
  StratumAllocationResult,
  DescriptiveStatsResult,
  MovingAverageRow,
  LeastSquaresResult,
  LeastSquaresRow,
  PearsonCorrelationResult,
  GrowthProjectionStep,
  SurveyDataset,
  SegmentCriterionAnalysis,
  TableRow,
} from '../types/demand';
import { generateFrequencyTable, normalizeText } from './statisticalEngine';

export const Z_PRESETS: Array<{ confidence: number; z: number; label: string }> = [
  { confidence: 90, z: 1.645, label: '90% (Z = 1.645)' },
  { confidence: 95, z: 1.96, label: '95% (Z = 1.960)' },
  { confidence: 98, z: 2.326, label: '98% (Z = 2.326)' },
  { confidence: 99, z: 2.576, label: '99% (Z = 2.576)' },
];

/**
 * 2. MUESTREO Y TAMAÑO DE LA MUESTRA (SENA)
 */
export function calculateSampleSize(params: {
  populationKnown: boolean;
  populationN: number;
  confidenceLevel: number;
  zScore: number;
  marginErrorPercent: number;
  pPercent: number;
  useStratified: boolean;
  strata: StratumInput[];
}): SamplingResult {
  const Z = Math.max(0.1, params.zScore);
  const e = Math.max(0.001, params.marginErrorPercent / 100);
  const p = Math.min(0.999, Math.max(0.001, params.pPercent / 100));
  const q = Number((1 - p).toFixed(4));
  const N = Math.max(2, Math.round(params.populationN));

  const z2 = Z * Z;
  const e2 = e * e;
  const z2pq = z2 * p * q;

  let nCalculated = 0;
  let formulaText = '';
  let substitutionText = '';
  const stepByStep: string[] = [];

  if (params.populationKnown) {
    const numerator = z2pq * N;
    const denominator = e2 * (N - 1) + z2pq;
    nCalculated = denominator > 0 ? numerator / denominator : 0;

    formulaText = 'n = (Z² × p × q × N) / (e² × (N - 1) + Z² × p × q)';
    substitutionText = `n = (${Z}² × ${p.toFixed(2)} × ${q.toFixed(2)} × ${N}) / (${e.toFixed(4)}² × (${N} - 1) + ${Z}² × ${p.toFixed(2)} × ${q.toFixed(2)})`;
    stepByStep.push(`1. Z² × p × q = ${z2.toFixed(4)} × ${p.toFixed(2)} × ${q.toFixed(2)} = ${z2pq.toFixed(6)}`);
    stepByStep.push(`2. Numerador = ${z2pq.toFixed(6)} × ${N} = ${numerator.toFixed(4)}`);
    stepByStep.push(`3. e² × (N - 1) = ${e2.toFixed(6)} × ${N - 1} = ${(e2 * (N - 1)).toFixed(6)}`);
    stepByStep.push(`4. Denominador = ${(e2 * (N - 1)).toFixed(6)} + ${z2pq.toFixed(6)} = ${denominator.toFixed(6)}`);
    stepByStep.push(`5. n = ${numerator.toFixed(4)} / ${denominator.toFixed(6)} = ${nCalculated.toFixed(2)} ≈ ${Math.ceil(nCalculated)} encuestas`);
  } else {
    nCalculated = z2pq / e2;

    formulaText = 'n = (Z² × p × q) / e²';
    substitutionText = `n = (${Z}² × ${p.toFixed(2)} × ${q.toFixed(2)}) / ${e.toFixed(4)}²`;
    stepByStep.push(`1. Z² × p × q = ${z2.toFixed(4)} × ${p.toFixed(2)} × ${q.toFixed(2)} = ${z2pq.toFixed(6)}`);
    stepByStep.push(`2. e² = ${e.toFixed(4)}² = ${e2.toFixed(6)}`);
    stepByStep.push(`3. n = ${z2pq.toFixed(6)} / ${e2.toFixed(6)} = ${nCalculated.toFixed(2)} ≈ ${Math.ceil(nCalculated)} encuestas`);
  }

  const nRounded = Math.ceil(nCalculated);
  const populationType = params.populationKnown ? 'finita' : 'infinita';
  const samplingMethod = params.useStratified && params.populationKnown && params.strata.length > 0
    ? 'estratificado'
    : 'aleatorio_simple';

  // Stratified allocation nh = (Nh / N) * n
  let strataResults: StratumAllocationResult[] = [];
  if (samplingMethod === 'estratificado') {
    const totalStrataN = params.strata.reduce((acc, s) => acc + Math.max(0, s.populationNh), 0) || N;
    const rawAllocations = params.strata.map(s => {
      const nhPop = Math.max(0, s.populationNh);
      const exact = totalStrataN > 0 ? (nhPop / totalStrataN) * nRounded : 0;
      return {
        id: s.id,
        name: s.name || 'Estrato',
        populationNh: nhPop,
        weightPercent: totalStrataN > 0 ? Number(((nhPop / totalStrataN) * 100).toFixed(2)) : 0,
        sampleNhExact: Number(exact.toFixed(2)),
        floorVal: Math.floor(exact),
        remainder: exact - Math.floor(exact),
      };
    });

    // Hamilton largest remainder method so sum(sampleNhRounded) === nRounded
    let currentSum = rawAllocations.reduce((acc, r) => acc + r.floorVal, 0);
    const sortedByRem = [...rawAllocations].sort((a, b) => b.remainder - a.remainder);
    const boostIds = new Set<string>();
    for (let i = 0; i < Math.max(0, nRounded - currentSum); i++) {
      if (sortedByRem[i]) boostIds.add(sortedByRem[i].id);
    }

    strataResults = rawAllocations.map(r => ({
      id: r.id,
      name: r.name,
      populationNh: r.populationNh,
      weightPercent: r.weightPercent,
      sampleNhExact: r.sampleNhExact,
      sampleNhRounded: r.floorVal + (boostIds.has(r.id) ? 1 : 0),
    }));
  }

  const samplingFraction = params.populationKnown ? Number(((nRounded / N) * 100).toFixed(2)) : null;

  const recommendation =
    populationType === 'finita'
      ? `Corresponde fórmula de población FINITA porque se conoce el marco poblacional exacto (N = ${N.toLocaleString()}). ${
          samplingMethod === 'estratificado'
            ? `Al existir ${strataResults.length} subgrupos o estratos definidos, se aplica muestreo estratificado proporcional (nh = (Nh / N) × n) para garantizar representatividad en cada estrato.`
            : 'Al ser una población homogénea sin subgrupos obligatorios, corresponde muestreo aleatorio simple.'
        }`
      : `Corresponde fórmula de población INFINITA porque no se conoce el tamaño exacto del universo (o supera los 100,000 elementos). Con ${params.confidenceLevel}% de confianza (Z=${Z}) y margen de error de ±${params.marginErrorPercent}%, se requieren mínimo ${nRounded} encuestas.`;

  return {
    populationType,
    samplingMethod,
    zScore: Z,
    confidenceLevel: params.confidenceLevel,
    marginError: params.marginErrorPercent,
    p: params.pPercent,
    q: Number((q * 100).toFixed(2)),
    populationN: params.populationKnown ? N : null,
    nCalculated: Number(nCalculated.toFixed(2)),
    nRounded,
    samplingFraction,
    formulaText,
    substitutionText,
    stepByStep,
    strataResults,
    recommendation,
  };
}

/**
 * Extracts real numeric/ordinal vectors per survey participant for Averages and Pearson Correlation
 */
export interface SurveyNumericVariable {
  id: string;
  label: string;
  scaleDescription: string;
  values: number[];
}

export function extractSurveyNumericVariables(dataset: SurveyDataset): SurveyNumericVariable[] {
  const vars: SurveyNumericVariable[] = [];
  const rows = dataset.rawRows;
  if (rows.length === 0) return vars;

  const colP2 = dataset.columns.find(c => {
    const l = normalizeText(c);
    return l.includes('frecuencia') || l.includes('diario') || l.includes('veces');
  });
  const colP1 = dataset.columns.find(c => {
    const l = normalizeText(c);
    return (
      !l.includes('frecuencia') &&
      !l.includes('diario') &&
      (l.includes('conoce') || l.includes('nombrar') || l.includes('herramienta'))
    );
  });
  const colP3 = dataset.columns.find(c => {
    const l = normalizeText(c);
    return l.includes('necesaria') || l.includes('quehacer') || l.includes('importante');
  });
  const colP4 = dataset.columns.find(c => {
    const l = normalizeText(c);
    return l.includes('dejara de existir') || l.includes('manana') || l.includes('cambiaria');
  });
  const colP5 = dataset.columns.find(c => {
    const l = normalizeText(c);
    return l.includes('excesivo') || l.includes('irresponsable') || l.includes('alrededor');
  });

  if (colP1) {
    const values = rows.map(r => {
      const raw = normalizeText(r[colP1] || '');
      if (!raw) return 0;
      if (/\bsolo\s+esas\b|\btodas\s+las\s+anteriores\b|^todas$/.test(raw)) return 4;
      let count = 0;
      if (/\bchat\s*gpt\b/.test(raw)) count++;
      if (/\bgeminis?\b/.test(raw)) count++;
      if (/\bcopilot\b/.test(raw)) count++;
      if (/\btraductor(es|res)?\b|\bdeepl\b|\btranslate\b/.test(raw)) count++;
      if (/\bmeta(\s+ai)?\b/.test(raw)) count++;
      if (/\bclaude\b/.test(raw)) count++;
      if (/\bdeepseek\b/.test(raw)) count++;
      if (/\bgamma\b|\bprezi\b|\bcanva(s)?\b|\bcapcu[tp]\b|\bdall/.test(raw)) count++;
      if (/\balexa\b|\bsiri\b|\bbixby\b|\bdola\b/.test(raw)) count++;
      if (/\bbots?\b|\bsofia\b|\bgrok\b/.test(raw)) count++;
      return count > 0 ? count : 1;
    });
    vars.push({
      id: 'tools_count',
      label: 'Número de herramientas de IA conocidas por participante',
      scaleDescription: 'Conteo discreto (0 a 10 categorías mencionadas)',
      values,
    });
  }

  if (colP2) {
    const values = rows.map(r => {
      const raw = normalizeText(r[colP2] || '');
      if (/\b(a\s+diario|diario|siempre|todos\s+los\s+dias)\b/.test(raw)) return 4;
      if (/\b(a\s*veces|aveces|aveses|ocasional)\b/.test(raw)) return 3;
      if (/\b(pocas?\s+veces|rara\s+vez)\b/.test(raw)) return 2;
      if (/\bnunca\b/.test(raw)) return 1;
      return 2; // respuesta atípica codificada neutralmente o excluyendo
    });
    vars.push({
      id: 'frequency_score',
      label: 'Índice ordinal de frecuencia de uso',
      scaleDescription: 'Escala ordinal: 1=Nunca, 2=Pocas veces/Atípica, 3=A veces, 4=A diario/Siempre',
      values,
    });
  }

  if (colP3) {
    const values = rows.map(r => {
      const raw = normalizeText(r[colP3] || '');
      if (
        /\bno\s+la\s+considero\b|\bno\s+indispensable\b|\bni\s+tan\b|\bno\s+tan\s+necesaria\b|\bun\s+poquito\b|\besfuerzo\s+fisic[oa]\b/.test(
          raw
        )
      ) {
        return 1;
      }
      if (
        /\bmuy\s+necesari[oa]\b|\bbastante\s+necesari[oa]\b|\bmuy\s+importante\b|\bmuchisimo\b|\bayuda\s+mucho\b|\bmucho\b/.test(
          raw
        )
      ) {
        return 3;
      }
      return 2;
    });
    vars.push({
      id: 'necessity_score',
      label: 'Índice ordinal de necesidad percibida',
      scaleDescription: 'Escala ordinal: 1=Poco necesaria, 2=Moderadamente necesaria, 3=Muy necesaria',
      values,
    });
  }

  if (colP4) {
    const values = rows.map(r => {
      const raw = normalizeText(r[colP4] || '');
      const isNoImpact =
        raw === 'no' ||
        raw === 'nada' ||
        raw === 'no mucho' ||
        /\bno\s+cambiar[io]a\s+nada\b|\btodo\s+seguir[ia]a\s+igual\b|\ben\s+realidad\s+nada\b/.test(raw);
      if (isNoImpact) return 1;
      const isSevere =
        /\bdoble\b|\bdemoraria\b|\btardaria\s+mas\b|\bmas\s+tiempo\b|\bmas\s+lento\b|\bmas\s+complicad[oa]\b|\bmas\s+dificultades\b|\bcostaria\s+mas\b/.test(
          raw
        );
      return isSevere ? 3 : 2;
    });
    vars.push({
      id: 'impact_score',
      label: 'Índice ordinal de impacto si desaparece la IA',
      scaleDescription: 'Escala ordinal: 1=Sin impacto, 2=Impacto moderado, 3=Impacto severo',
      values,
    });
  }

  if (colP5) {
    const values = rows.map(r => {
      const raw = normalizeText(r[colP5] || '');
      const isMixed = /\bsi\s+y\s+no\b|\bpues\s+nos\s+ayuda.*muy\s+poco\b/.test(raw);
      const isExplicitNo =
        !isMixed && (/^(no+|noo\s+creo|no\s+creo)\b/.test(raw) || /\bno\s*,\s*por\s*que\s+ayuda/.test(raw));
      if (isExplicitNo) return 1;
      if (isMixed) return 2;
      return 3;
    });
    vars.push({
      id: 'ethics_score',
      label: 'Índice de percepción de uso excesivo / irresponsable',
      scaleDescription: 'Escala ordinal: 1=No percibe, 2=Mixta/Condicional, 3=Sí percibe riesgo',
      values,
    });
  }

  // Also detect any numeric columns from custom uploaded CSVs
  dataset.columns.forEach((col, idx) => {
    const lower = normalizeText(col);
    if (
      lower.includes('timestamp') ||
      lower.includes('marca temporal') ||
      lower.includes('nombre')
    ) {
      return;
    }
    const nums = rows.map(r => Number(String(r[col] || '').replace(/,/g, '.').trim()));
    const validNums = nums.filter(v => !Number.isNaN(v) && Number.isFinite(v));
    if (validNums.length >= Math.max(3, Math.floor(rows.length * 0.7))) {
      vars.push({
        id: `num_col_${idx}`,
        label: col,
        scaleDescription: 'Variable numérica directa del archivo cargado',
        values: nums.map(v => (Number.isNaN(v) ? 0 : v)),
      });
    }
  });

  return vars;
}

/**
 * 4A. PROMEDIOS Y MEDIDAS DE TENDENCIA CENTRAL
 */
export function calculateDescriptiveStats(
  values: number[],
  variableName: string
): DescriptiveStatsResult {
  const n = values.length;
  if (n === 0) {
    return {
      variableName,
      n: 0,
      sum: 0,
      mean: 0,
      median: 0,
      mode: null,
      min: 0,
      max: 0,
      stdDev: 0,
      interpretation: 'No hay datos numéricos suficientes para calcular promedios.',
    };
  }

  const sum = values.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(n / 2);
  const median = n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

  const freqMap: Record<number, number> = {};
  values.forEach(v => {
    freqMap[v] = (freqMap[v] || 0) + 1;
  });
  let maxFreq = 0;
  let mode: number | null = null;
  Object.entries(freqMap).forEach(([k, c]) => {
    if (c > maxFreq) {
      maxFreq = c;
      mode = Number(k);
    }
  });
  if (maxFreq <= 1) mode = null;

  const variance =
    n > 1 ? values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1) : 0;
  const stdDev = Math.sqrt(variance);

  const interpretation = `Para "${variableName}" (n=${n}), el promedio aritmético es ${mean.toFixed(
    2
  )}, la mediana es ${median.toFixed(2)}${
    mode !== null ? ` y la moda es ${mode} (con ${maxFreq} ocurrencias)` : ' (sin moda única)'
  }. La desviación estándar muestral de ${stdDev.toFixed(2)} indica ${
    stdDev / (mean || 1) < 0.25 ? 'alta homogeneidad en las respuestas' : 'dispersión moderada entre participantes'
  }.`;

  return {
    variableName,
    n,
    sum: Number(sum.toFixed(4)),
    mean: Number(mean.toFixed(4)),
    median: Number(median.toFixed(4)),
    mode,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    stdDev: Number(stdDev.toFixed(4)),
    interpretation,
  };
}

/**
 * 4B. PROMEDIOS MÓVILES: PM = (suma de los k períodos anteriores) / k
 */
export function calculateMovingAverages(
  periods: { label: string; value: number }[],
  k: number
): {
  rows: MovingAverageRow[];
  nextPeriodForecast: number | null;
  mad: number | null;
  nextCalculationDetail: string;
} {
  const windowSize = Math.max(2, Math.min(k, Math.max(2, periods.length)));
  const rows: MovingAverageRow[] = periods.map((p, idx) => {
    if (idx < windowSize) {
      return {
        periodIndex: idx + 1,
        periodLabel: p.label,
        observedY: p.value,
        movingAverage: null,
        error: null,
        absError: null,
        calculationDetail: `Requiere ${windowSize} períodos previos`,
      };
    }

    const slice = periods.slice(idx - windowSize, idx);
    const sum = slice.reduce((acc, s) => acc + s.value, 0);
    const pm = sum / windowSize;
    const error = p.value - pm;
    return {
      periodIndex: idx + 1,
      periodLabel: p.label,
      observedY: p.value,
      movingAverage: Number(pm.toFixed(2)),
      error: Number(error.toFixed(2)),
      absError: Number(Math.abs(error).toFixed(2)),
      calculationDetail: `(${slice.map(s => s.value).join(' + ')}) / ${windowSize} = ${sum.toFixed(2)} / ${windowSize} = ${pm.toFixed(2)}`,
    };
  });

  const validErrors = rows.filter(r => r.absError !== null).map(r => r.absError as number);
  const mad =
    validErrors.length > 0
      ? Number((validErrors.reduce((a, b) => a + b, 0) / validErrors.length).toFixed(2))
      : null;

  let nextPeriodForecast: number | null = null;
  let nextCalculationDetail = 'Datos insuficientes para el tamaño de ventana seleccionado.';
  if (periods.length >= windowSize) {
    const lastSlice = periods.slice(periods.length - windowSize);
    const sum = lastSlice.reduce((acc, s) => acc + s.value, 0);
    nextPeriodForecast = Number((sum / windowSize).toFixed(2));
    nextCalculationDetail = `PM(${periods.length + 1}) = (${lastSlice
      .map(s => s.value)
      .join(' + ')}) / ${windowSize} = ${nextPeriodForecast}`;
  }

  return { rows, nextPeriodForecast, mad, nextCalculationDetail };
}

/**
 * 4C. MÉTODO DE MÍNIMOS CUADRADOS: Y = a + bX
 */
export function calculateLeastSquares(
  periods: { label: string; value: number }[],
  futurePeriodsCount: number = 3
): LeastSquaresResult {
  const n = periods.length;
  if (n < 2) {
    return {
      n,
      rows: [],
      sumX: 0,
      sumY: 0,
      sumXY: 0,
      sumX2: 0,
      sumY2: 0,
      meanX: 0,
      meanY: 0,
      slopeB: 0,
      interceptA: 0,
      rSquared: 0,
      equationText: 'Se requieren al menos 2 períodos históricos.',
      formulaBSubstitution: '-',
      formulaASubstitution: '-',
      futureProjections: [],
      interpretation: 'Ingrese al menos 2 períodos históricos reales para ajustar la recta de mínimos cuadrados.',
    };
  }

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  let sumY2 = 0;

  periods.forEach((p, idx) => {
    const x = idx + 1;
    const y = p.value;
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
    sumY2 += y * y;
  });

  const meanX = sumX / n;
  const meanY = sumY / n;

  const denomB = n * sumX2 - sumX * sumX;
  const numB = n * sumXY - sumX * sumY;
  const slopeB = denomB !== 0 ? numB / denomB : 0;
  const interceptA = meanY - slopeB * meanX;

  const rows: LeastSquaresRow[] = periods.map((p, idx) => {
    const x = idx + 1;
    const y = p.value;
    const yHat = interceptA + slopeB * x;
    return {
      periodIndex: x,
      periodLabel: p.label,
      x,
      y,
      xy: Number((x * y).toFixed(2)),
      x2: x * x,
      y2: Number((y * y).toFixed(2)),
      yHat: Number(yHat.toFixed(2)),
      residual: Number((y - yHat).toFixed(2)),
    };
  });

  // Compute R^2
  const ssTot = periods.reduce((acc, p) => acc + Math.pow(p.value - meanY, 2), 0);
  const ssRes = rows.reduce((acc, r) => acc + Math.pow(r.y - r.yHat, 2), 0);
  const rSquared = ssTot > 0 ? Math.max(0, 1 - ssRes / ssTot) : 0;

  const futureProjections = Array.from({ length: futurePeriodsCount }, (_, i) => {
    const x = n + i + 1;
    return {
      periodLabel: `Período Proyectado ${i + 1} (X=${x})`,
      x,
      projectedY: Number((interceptA + slopeB * x).toFixed(2)),
    };
  });

  const signB = slopeB >= 0 ? '+' : '-';
  const equationText = `Y = ${interceptA.toFixed(4)} ${signB} ${Math.abs(slopeB).toFixed(4)}X`;
  const formulaBSubstitution = `b = [${n}(${sumXY.toFixed(2)}) - (${sumX})(${sumY.toFixed(2)})] / [${n}(${sumX2}) - (${sumX})²] = ${numB.toFixed(2)} / ${denomB.toFixed(2)} = ${slopeB.toFixed(4)}`;
  const formulaASubstitution = `a = ${meanY.toFixed(4)} - (${slopeB.toFixed(4)} × ${meanX.toFixed(4)}) = ${interceptA.toFixed(4)}`;

  const trendDir = slopeB > 0.0001 ? 'creciente' : slopeB < -0.0001 ? 'decreciente' : 'estacionaria';
  const interpretation = `La recta ajustada por mínimos cuadrados (${equationText}) revela una tendencia ${trendDir} con variación promedio de ${slopeB.toFixed(
    2
  )} unidades por período y un coeficiente de determinación R² = ${(rSquared * 100).toFixed(
    1
  )}% del ajuste lineal sobre los ${n} períodos ingresados.`;

  return {
    n,
    rows,
    sumX: Number(sumX.toFixed(2)),
    sumY: Number(sumY.toFixed(2)),
    sumXY: Number(sumXY.toFixed(2)),
    sumX2: Number(sumX2.toFixed(2)),
    sumY2: Number(sumY2.toFixed(2)),
    meanX: Number(meanX.toFixed(4)),
    meanY: Number(meanY.toFixed(4)),
    slopeB: Number(slopeB.toFixed(4)),
    interceptA: Number(interceptA.toFixed(4)),
    rSquared: Number(rSquared.toFixed(4)),
    equationText,
    formulaBSubstitution,
    formulaASubstitution,
    futureProjections,
    interpretation,
  };
}

/**
 * 4D. CORRELACIÓN DE PEARSON (r)
 */
export function calculatePearsonCorrelation(
  xValues: number[],
  yValues: number[],
  xLabel: string,
  yLabel: string
): PearsonCorrelationResult {
  const n = Math.min(xValues.length, yValues.length);
  if (n < 3) {
    return {
      xLabel,
      yLabel,
      n,
      r: 0,
      rSquared: 0,
      direction: 'cercana_a_cero',
      strength: 'nula_o_muy_debil',
      sumX: 0,
      sumY: 0,
      sumXY: 0,
      sumX2: 0,
      sumY2: 0,
      substitutionText: 'Se requieren mínimo 3 pares de observaciones.',
      interpretation: 'Datos insuficientes para calcular correlación de Pearson.',
    };
  }

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  let sumY2 = 0;

  for (let i = 0; i < n; i++) {
    const x = xValues[i];
    const y = yValues[i];
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
    sumY2 += y * y;
  }

  const num = n * sumXY - sumX * sumY;
  const denX = n * sumX2 - sumX * sumX;
  const denY = n * sumY2 - sumY * sumY;
  const den = Math.sqrt(Math.max(0, denX * denY));

  const r = den > 0 ? Math.max(-1, Math.min(1, num / den)) : 0;
  const rAbs = Math.abs(r);

  const direction: PearsonCorrelationResult['direction'] =
    r > 0.1 ? 'positiva' : r < -0.1 ? 'negativa' : 'cercana_a_cero';

  let strength: PearsonCorrelationResult['strength'] = 'nula_o_muy_debil';
  if (rAbs >= 0.8) strength = 'muy_fuerte';
  else if (rAbs >= 0.6) strength = 'fuerte';
  else if (rAbs >= 0.4) strength = 'moderada';
  else if (rAbs >= 0.2) strength = 'debil';

  const strengthLabelMap: Record<PearsonCorrelationResult['strength'], string> = {
    muy_fuerte: 'muy fuerte',
    fuerte: 'fuerte',
    moderada: 'moderada',
    debil: 'débil',
    nula_o_muy_debil: 'nula o muy débil',
  };

  const dirLabel =
    direction === 'positiva'
      ? 'positiva (directa)'
      : direction === 'negativa'
      ? 'negativa (inversa)'
      : 'cercana a cero (sin tendencia lineal)';

  const substitutionText = `r = [${n}(${sumXY.toFixed(2)}) - (${sumX.toFixed(2)})(${sumY.toFixed(
    2
  )})] / √[(${denX.toFixed(2)}) × (${denY.toFixed(2)})] = ${r.toFixed(4)}`;

  const interpretation =
    den === 0
      ? `No es posible establecer correlación lineal entre "${xLabel}" y "${yLabel}" porque una de las variables tiene varianza cero (valores constantes).`
      : `El coeficiente de Pearson r = ${r.toFixed(
          4
        )} (R² = ${(r * r * 100).toFixed(
          1
        )}%) indica una asociación lineal ${dirLabel} de intensidad ${strengthLabelMap[strength]} entre "${xLabel}" y "${yLabel}". Nota metodológica: la correlación estadística mide covariación lineal entre variables observadas y NO implica relación de causalidad directa.`;

  return {
    xLabel,
    yLabel,
    n,
    r: Number(r.toFixed(4)),
    rSquared: Number((r * r).toFixed(4)),
    direction,
    strength,
    sumX: Number(sumX.toFixed(2)),
    sumY: Number(sumY.toFixed(2)),
    sumXY: Number(sumXY.toFixed(2)),
    sumX2: Number(sumX2.toFixed(2)),
    sumY2: Number(sumY2.toFixed(2)),
    substitutionText,
    interpretation,
  };
}

/**
 * 5A. PROYECCIÓN CON TASA FIJA: Pf = Pi × (1 + r)^t
 */
export function calculateFixedRateProjection(
  pi: number,
  ratePercent: number,
  periods: number,
  periodUnit: string = 'Período'
): GrowthProjectionStep[] {
  const r = ratePercent / 100;
  const steps: GrowthProjectionStep[] = [];
  for (let t = 1; t <= periods; t++) {
    const pf = pi * Math.pow(1 + r, t);
    steps.push({
      step: t,
      periodLabel: `${periodUnit} ${t}`,
      ratePercent,
      projectedValue: Number(pf.toFixed(2)),
      substitution: `P${t} = ${pi.toLocaleString()} × (1 + ${r.toFixed(4)})^${t} = ${pf.toFixed(2)}`,
    });
  }
  return steps;
}

/**
 * 5B. PROYECCIÓN CON TASAS VARIABLES: Pf = Pi × (1 + r1) × (1 + r2) × ... × (1 + rt)
 */
export function calculateVariableRateProjection(
  pi: number,
  ratesPercent: number[],
  periodUnit: string = 'Período'
): GrowthProjectionStep[] {
  const steps: GrowthProjectionStep[] = [];
  let current = pi;
  const factorChain: string[] = [];

  ratesPercent.forEach((ratePct, idx) => {
    const r = ratePct / 100;
    current = current * (1 + r);
    factorChain.push(`(1 + ${r.toFixed(4)})`);
    steps.push({
      step: idx + 1,
      periodLabel: `${periodUnit} ${idx + 1}`,
      ratePercent: ratePct,
      projectedValue: Number(current.toFixed(2)),
      substitution: `P${idx + 1} = ${pi.toLocaleString()} × ${factorChain.join(' × ')} = ${current.toFixed(2)}`,
    });
  });
  return steps;
}

/**
 * Detects whether the survey timestamps span multiple days/periods (time-series) or single day (cross-sectional)
 */
export function detectDatasetTemporalStructure(dataset: SurveyDataset): {
  isCrossSectional: boolean;
  distinctDatesCount: number;
  dateSeries: { label: string; value: number }[];
  explanation: string;
} {
  const tsCol = dataset.columns.find(c => {
    const l = normalizeText(c);
    return l.includes('timestamp') || l.includes('marca temporal') || l.includes('fecha');
  });

  if (!tsCol) {
    return {
      isCrossSectional: true,
      distinctDatesCount: 0,
      dateSeries: [],
      explanation:
        'El archivo cargado no incluye columna de fecha o marca temporal, por lo que corresponde a una medición de corte transversal.',
    };
  }

  const countsByDay: Record<string, number> = {};
  dataset.rawRows.forEach(r => {
    const rawTs = (r[tsCol] || '').trim();
    if (!rawTs) return;
    const datePart = rawTs.split(' ')[0];
    countsByDay[datePart] = (countsByDay[datePart] || 0) + 1;
  });

  const keys = Object.keys(countsByDay);
  const isCrossSectional = keys.length <= 1;

  return {
    isCrossSectional,
    distinctDatesCount: keys.length,
    dateSeries: keys.map(k => ({ label: k, value: countsByDay[k] })),
    explanation: isCrossSectional
      ? `Todas las ${dataset.totalRecords} respuestas fueron recolectadas en una única fecha (${keys[0] || 'corte único'}). Es un estudio de CORTE TRANSVERSAL sin serie histórica longitudinal propia.`
      : `Se detectaron ${keys.length} fechas distintas de recolección en el archivo cargado.`,
  };
}

/**
 * 6. SEGMENTACIÓN DE MERCADOS (SENA)
 * Evalúa estrictamente las variables recolectadas vs. no recolectadas sin inventar datos.
 */
export function analyzeMarketSegmentation(dataset: SurveyDataset): {
  criteria: SegmentCriterionAnalysis[];
  crossTabFreqVsNecessity: {
    rows: Array<{ frequencyLabel: string; muyNecesaria: number; moderada: number; pocoNecesaria: number; total: number }>;
  };
} {
  const cols = dataset.columns;
  const rows = dataset.rawRows;

  const findColByKeywords = (keywords: string[]) =>
    cols.find(c => {
      const l = normalizeText(c);
      return keywords.some(k => l.includes(k));
    }) || null;

  const geoCol = findColByKeywords(['ciudad', 'municipio', 'departamento', 'pais', 'region', 'zona', 'ubicacion', 'barrio']);
  const demoCol = findColByKeywords(['edad', 'genero', 'sexo', 'estado civil', 'rango etario']);
  const socioCol = findColByKeywords(['estrato', 'ingreso', 'salario', 'ocupacion', 'nivel educativo', 'escolaridad', 'profesion', 'cargo']);

  const buildColBreakdown = (colName: string | null): TableRow[] => {
    if (!colName) return [];
    const counts: Record<string, number> = {};
    let valid = 0;
    rows.forEach(r => {
      const val = (r[colName] || '').trim();
      if (!val) return;
      counts[val] = (counts[val] || 0) + 1;
      valid++;
    });
    return generateFrequencyTable(counts, valid);
  };

  const p1 = dataset.questions.find(q => q.id === 'p1_herramientas');
  const p2 = dataset.questions.find(q => q.id === 'p2_frecuencia');
  const p3 = dataset.questions.find(q => q.id === 'p3_necesidad');
  const p4 = dataset.questions.find(q => q.id === 'p4_si_desaparece');
  const p5 = dataset.questions.find(q => q.id === 'p5_uso_excesivo');

  const geoTable = buildColBreakdown(geoCol);
  const demoTable = buildColBreakdown(demoCol);
  const socioTable = buildColBreakdown(socioCol);

  const criteria: SegmentCriterionAnalysis[] = [
    {
      key: 'geografica',
      title: '1. Segmentación Geográfica',
      collectedInSurvey: Boolean(geoCol),
      sourceColumnName: geoCol,
      statusNote: geoCol
        ? `Variable detectada en la columna "${geoCol}".`
        : 'Variable NO recolectada en el formulario de Google Forms actual (no se inventan datos).',
      segments: geoTable,
      interpretation: geoCol && geoTable[0]
        ? `El segmento geográfico predominante es "${geoTable[0].category}" con ${geoTable[0].percentage}% (${geoTable[0].count} encuestados).`
        : 'Para habilitar segmentación geográfica en futuras encuestas, incluya una pregunta cerrada de ciudad, municipio o sede.',
    },
    {
      key: 'demografica',
      title: '2. Segmentación Demográfica',
      collectedInSurvey: Boolean(demoCol),
      sourceColumnName: demoCol,
      statusNote: demoCol
        ? `Variable detectada en la columna "${demoCol}".`
        : 'Variable NO recolectada en el formulario actual (sin edad o género declarados; no se fabrican perfiles).',
      segments: demoTable,
      interpretation: demoCol && demoTable[0]
        ? `El grupo demográfico principal corresponde a "${demoTable[0].category}" con ${demoTable[0].percentage}%.`
        : 'Se recomienda agregar rango de edad y género en el instrumento de recolección cuando el estudio requiera perfil demográfico.',
    },
    {
      key: 'socioeconomica',
      title: '3. Segmentación Socioeconómica',
      collectedInSurvey: Boolean(socioCol),
      sourceColumnName: socioCol,
      statusNote: socioCol
        ? `Variable detectada en la columna "${socioCol}".`
        : 'Variable NO recolectada en el formulario actual (sin estrato socioeconómico, ingresos ni ocupación explícita).',
      segments: socioTable,
      interpretation: socioCol && socioTable[0]
        ? `El estrato/nivel socioeconómico mayoritario es "${socioTable[0].category}" (${socioTable[0].percentage}%).`
        : 'La ausencia de variables de ingreso o estrato impide calcular capacidad de pago directa; debe incorporarse si se evalúa precio.',
    },
    {
      key: 'frecuencia_uso',
      title: '4. Segmentación por Frecuencia de Uso',
      collectedInSurvey: Boolean(p2),
      sourceColumnName: p2?.title || null,
      statusNote: p2 ? `Variable recolectada: "${p2.variableName}" (N=${p2.validResponses}).` : 'No recolectada.',
      segments: p2?.table || [],
      interpretation: p2 ? p2.interpretation : 'Sin datos de frecuencia.',
    },
    {
      key: 'preferencias',
      title: '5. Segmentación por Preferencias de Herramientas',
      collectedInSurvey: Boolean(p1),
      sourceColumnName: p1?.title || null,
      statusNote: p1 ? `Variable recolectada: "${p1.variableName}" (N=${p1.validResponses}, mención múltiple).` : 'No recolectada.',
      segments: p1?.table || [],
      interpretation: p1 ? p1.interpretation : 'Sin datos de preferencias.',
    },
    {
      key: 'comportamiento',
      title: '6. Segmentación por Comportamiento y Sensibilidad al Cambio',
      collectedInSurvey: Boolean(p4 || p5),
      sourceColumnName: p4?.title || p5?.title || null,
      statusNote: p4
        ? `Basada en elasticidad de sustitución ("${p4.variableName}") y postura ética (${p5 ? p5.variableName : 'N/A'}).`
        : 'No recolectada.',
      segments: p4?.table || [],
      interpretation: p4 ? p4.interpretation : 'Sin datos conductuales.',
    },
    {
      key: 'necesidades',
      title: '7. Segmentación por Necesidades y Características del Consumidor',
      collectedInSurvey: Boolean(p3),
      sourceColumnName: p3?.title || null,
      statusNote: p3 ? `Variable recolectada: "${p3.variableName}" (N=${p3.validResponses}).` : 'No recolectada.',
      segments: p3?.table || [],
      interpretation: p3 ? p3.interpretation : 'Sin datos de necesidad.',
    },
  ];

  // Real Cross-tabulation: Frequency (P2) x Necessity (P3)
  const colP2 = cols.find(c => {
    const l = normalizeText(c);
    return l.includes('frecuencia') || l.includes('diario') || l.includes('veces');
  });
  const colP3 = cols.find(c => {
    const l = normalizeText(c);
    return l.includes('necesaria') || l.includes('quehacer') || l.includes('importante');
  });

  const crossMap: Record<
    string,
    { muyNecesaria: number; moderada: number; pocoNecesaria: number; total: number }
  > = {
    'A diario / Siempre': { muyNecesaria: 0, moderada: 0, pocoNecesaria: 0, total: 0 },
    'A veces': { muyNecesaria: 0, moderada: 0, pocoNecesaria: 0, total: 0 },
    'Pocas veces / Atípica': { muyNecesaria: 0, moderada: 0, pocoNecesaria: 0, total: 0 },
  };

  if (colP2 && colP3) {
    rows.forEach(r => {
      const fRaw = normalizeText(r[colP2] || '');
      const nRaw = normalizeText(r[colP3] || '');
      let fKey = 'Pocas veces / Atípica';
      if (/\b(a\s+diario|diario|siempre|todos\s+los\s+dias)\b/.test(fRaw)) fKey = 'A diario / Siempre';
      else if (/\b(a\s*veces|aveces|aveses|ocasional)\b/.test(fRaw)) fKey = 'A veces';

      let nType: 'muyNecesaria' | 'moderada' | 'pocoNecesaria' = 'moderada';
      if (
        /\bno\s+la\s+considero\b|\bno\s+indispensable\b|\bni\s+tan\b|\bno\s+tan\s+necesaria\b|\bun\s+poquito\b|\besfuerzo\s+fisic[oa]\b/.test(
          nRaw
        )
      ) {
        nType = 'pocoNecesaria';
      } else if (
        /\bsi\s+es\s+necesari[oa]\s+y\s+a\s+la\s+misma\s+vez\s+no\b|\balgo\s+necesari[oa]\b|\bnormal\b/.test(nRaw)
      ) {
        nType = 'moderada';
      } else if (
        /\bmuy\s+necesari[oa]\b|\bbastante\s+necesari[oa]\b|\bmuy\s+importante\b|\bmuchisimo\b|\bayuda\s+mucho\b|\bmucho\b/.test(
          nRaw
        )
      ) {
        nType = 'muyNecesaria';
      }

      crossMap[fKey][nType]++;
      crossMap[fKey].total++;
    });
  }

  return {
    criteria,
    crossTabFreqVsNecessity: {
      rows: Object.entries(crossMap).map(([frequencyLabel, counts]) => ({
        frequencyLabel,
        ...counts,
      })),
    },
  };
}
