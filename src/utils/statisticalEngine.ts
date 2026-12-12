import {
  ProcessedQuestion,
  TableRow,
  ThematicCluster,
  DemandIndicators,
  DemandProjectionConfig,
  SurveyDataset,
  DataQualityReport,
  DataQualityIssue,
  QuestionFormatType,
} from '../types/demand';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

/**
 * Normalizes string for accent-insensitive matching while preserving spaces
 */
export function normalizeText(str: string): string {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Generates standard statistical table with fi, hi, %, Fi, %acum
 */
export function generateFrequencyTable(
  frequencies: Record<string, number>,
  totalDenominator: number,
  options?: { keepZeroRows?: boolean; isMultiResponse?: boolean }
): TableRow[] {
  const entries = Object.entries(frequencies)
    .filter(([, count]) => (options?.keepZeroRows ? true : count > 0))
    .sort((a, b) => b[1] - a[1]);

  let cumulative = 0;
  const totalMentions = entries.reduce((sum, [, c]) => sum + c, 0);

  return entries.map(([category, count]) => {
    cumulative += count;
    const denom = totalDenominator > 0 ? totalDenominator : 1;
    const rel = totalDenominator > 0 ? count / denom : 0;
    const pct = totalDenominator > 0 ? (count / denom) * 100 : 0;
    const cumDenom = options?.isMultiResponse
      ? totalMentions > 0
        ? totalMentions
        : 1
      : denom;
    const cumPct = cumDenom > 0 ? (cumulative / cumDenom) * 100 : 0;

    return {
      category,
      count,
      relativeFreq: Number(rel.toFixed(4)),
      percentage: Number(pct.toFixed(1)),
      cumulativeFreq: cumulative,
      cumulativePercent: Number(cumPct.toFixed(1)),
    };
  });
}

/**
 * Inspects and cleans raw tabular survey rows:
 * - Detects completely empty rows
 * - Detects duplicate rows (identical response vector across question columns)
 * - Detects empty cells and invalid/off-topic cells
 */
export function inspectAndCleanDataset(
  rawRows: Record<string, string>[],
  applyCleaning: boolean = true
): {
  activeRows: Record<string, string>[];
  uncleanedRows: Record<string, string>[];
  qualityReport: DataQualityReport;
} {
  const normalizedRows = rawRows.map(row => {
    const cleanObj: Record<string, string> = {};
    Object.keys(row).forEach(k => {
      cleanObj[k] = row[k] !== undefined && row[k] !== null ? String(row[k]).trim() : '';
    });
    return cleanObj;
  });

  if (normalizedRows.length === 0) {
    return {
      activeRows: [],
      uncleanedRows: [],
      qualityReport: {
        totalRawRows: 0,
        validRowsCount: 0,
        emptyRowsRemoved: 0,
        duplicateRowsRemoved: 0,
        invalidCellsCount: 0,
        emptyCellsCount: 0,
        cleaningApplied: applyCleaning,
        issues: [],
        openQuestionsCount: 0,
        closedQuestionsCount: 0,
        mixedOrMultiQuestionsCount: 0,
      },
    };
  }

  const columns = Object.keys(normalizedRows[0]);
  const questionCols = columns.filter(col => {
    const lower = normalizeText(col);
    return (
      !lower.includes('timestamp') &&
      !lower.includes('marca temporal') &&
      !lower.includes('hora') &&
      !lower.includes('nombre') &&
      !lower.includes('name') &&
      !lower.includes('correo') &&
      !lower.includes('email')
    );
  });

  const nameCol = columns.find(c => {
    const l = normalizeText(c);
    return l.includes('nombre') || l.includes('name');
  });

  const issues: DataQualityIssue[] = [];
  const seenSignatures = new Set<string>();
  const cleanedRows: Record<string, string>[] = [];
  let emptyRowsRemoved = 0;
  let duplicateRowsRemoved = 0;
  let emptyCellsCount = 0;
  let invalidCellsCount = 0;

  normalizedRows.forEach((row, idx) => {
    const participantLabel = nameCol && row[nameCol] ? row[nameCol] : `Registro #${idx + 1}`;
    const qValues = (questionCols.length > 0 ? questionCols : columns).map(c => row[c] || '');
    const nonEmptyCount = qValues.filter(v => v.trim().length > 0).length;

    if (nonEmptyCount === 0) {
      emptyRowsRemoved++;
      issues.push({
        rowIndex: idx + 1,
        type: 'vacia',
        participantLabel,
        detail: 'Fila completamente vacía sin respuestas en las variables del cuestionario.',
      });
      return;
    }

    // Check empty cells inside valid rows
    qValues.forEach((v, cIdx) => {
      if (v.trim().length === 0) {
        emptyCellsCount++;
        const colName = (questionCols.length > 0 ? questionCols : columns)[cIdx];
        issues.push({
          rowIndex: idx + 1,
          type: 'vacia',
          participantLabel,
          detail: `Celda vacía en "${colName.substring(0, 48)}..."`,
        });
      }
    });

    // Duplicate detection: same participant name + same answers, or exact identical answers across all question cols
    const answerSignature = qValues.map(v => normalizeText(v)).join('||');
    const personSignature = nameCol ? normalizeText(row[nameCol] || '') : '';
    const fullSignature = `${personSignature}::${answerSignature}`;

    const isDuplicate =
      seenSignatures.has(fullSignature) ||
      (answerSignature.replace(/\|/g, '').length > 15 && seenSignatures.has(`ANS::${answerSignature}`));

    if (isDuplicate) {
      duplicateRowsRemoved++;
      issues.push({
        rowIndex: idx + 1,
        type: 'duplicada',
        participantLabel,
        detail: 'Registro duplicado detectado (respuestas idénticas a una fila previa).',
      });
      if (applyCleaning) return;
    }

    seenSignatures.add(fullSignature);
    seenSignatures.add(`ANS::${answerSignature}`);

    // Check invalid/off-topic frequency response if P2 exists
    questionCols.forEach(col => {
      const l = normalizeText(col);
      if (l.includes('frecuencia') || l.includes('diario') || l.includes('veces')) {
        const val = normalizeText(row[col] || '');
        if (
          val.length > 0 &&
          !/\b(diario|siempre|a veces|aveces|aveses|pocas?\s+veces|rara\s+vez|nunca)\b/.test(val)
        ) {
          invalidCellsCount++;
          issues.push({
            rowIndex: idx + 1,
            type: 'invalida',
            participantLabel,
            detail: `Respuesta atípica en frecuencia ("${row[col]}" no corresponde a escala: diario / a veces / nunca).`,
          });
        }
      }
    });

    cleanedRows.push(row);
  });

  const activeRows = applyCleaning
    ? cleanedRows
    : normalizedRows.filter(r => Object.values(r).some(v => v.trim().length > 0));

  return {
    activeRows,
    uncleanedRows: normalizedRows,
    qualityReport: {
      totalRawRows: normalizedRows.length,
      validRowsCount: activeRows.length,
      emptyRowsRemoved,
      duplicateRowsRemoved,
      invalidCellsCount,
      emptyCellsCount,
      cleaningApplied: applyCleaning,
      issues,
      openQuestionsCount: 0,
      closedQuestionsCount: 0,
      mixedOrMultiQuestionsCount: 0,
    },
  };
}

/**
 * Classifies P1: Known/Mentioned AI Tools (Multi-response open-ended question)
 * Fixes the umbrella issue: "Todas / Todas las anteriores" and "Solo esas" are tracked explicitly
 * without silently duplicating/inflating individual named tools.
 */
export function processToolsQuestion(
  answers: string[],
  originalIndex: number,
  title: string
): ProcessedQuestion {
  const toolsMap: Record<string, number> = {
    'ChatGPT (OpenAI)': 0,
    'Google Gemini': 0,
    'Traductores (DeepL / Google Translate)': 0,
    'Microsoft Copilot': 0,
    'Meta AI': 0,
    'Claude (Anthropic)': 0,
    'DeepSeek': 0,
    'Herramientas Creativas (Canva, Gamma, Prezi, CapCut, DALL·E)': 0,
    'Asistentes de Voz / Móviles (Alexa, Siri, Bixby, Dola)': 0,
    'Otras herramientas / Bots (Grok, Sofía, etc.)': 0,
    'Responde "Todas / Todas las anteriores" (refiere al enunciado)': 0,
    'Responde "Solo esas" (refiere exclusivamente al enunciado)': 0,
    'Uso descrito sin marca específica (ej. generar fotos/tareas)': 0,
  };

  let emptyResponses = 0;
  const validAnswers: string[] = [];

  answers.forEach(a => {
    if (a && a.trim().length > 0) {
      validAnswers.push(a.trim());
    } else {
      emptyResponses++;
    }
  });

  validAnswers.forEach(ans => {
    const raw = normalizeText(ans);
    let matchedAny = false;

    const isSoloEsas = /\bsolo\s+esas\b/.test(raw);
    const isTodas = /\btodas\s+las\s+anteriores\b/.test(raw) || raw === 'todas';

    if (isTodas) {
      toolsMap['Responde "Todas / Todas las anteriores" (refiere al enunciado)']++;
      matchedAny = true;
    }
    if (isSoloEsas) {
      toolsMap['Responde "Solo esas" (refiere exclusivamente al enunciado)']++;
      matchedAny = true;
    }

    if (/\bchat\s*gpt\b/.test(raw)) {
      toolsMap['ChatGPT (OpenAI)']++;
      matchedAny = true;
    }
    if (/\bgeminis?\b/.test(raw)) {
      toolsMap['Google Gemini']++;
      matchedAny = true;
    }
    if (/\bcopilot\b/.test(raw)) {
      toolsMap['Microsoft Copilot']++;
      matchedAny = true;
    }
    if (/\btraductor(es|res)?\b|\bdeepl\b|\btranslate\b/.test(raw)) {
      toolsMap['Traductores (DeepL / Google Translate)']++;
      matchedAny = true;
    }
    if (/\bmeta(\s+ai)?\b/.test(raw)) {
      toolsMap['Meta AI']++;
      matchedAny = true;
    }
    if (/\bclaude\b/.test(raw)) {
      toolsMap['Claude (Anthropic)']++;
      matchedAny = true;
    }
    if (/\bdeepseek\b/.test(raw)) {
      toolsMap['DeepSeek']++;
      matchedAny = true;
    }
    if (/\bgamma\b|\bprezi\b|\bcanva(s)?\b|\bcapcu[tp]\b|\bdall/.test(raw)) {
      toolsMap['Herramientas Creativas (Canva, Gamma, Prezi, CapCut, DALL·E)']++;
      matchedAny = true;
    }
    if (/\balexa\b|\bsiri\b|\bbixby\b|\bdola\b/.test(raw)) {
      toolsMap['Asistentes de Voz / Móviles (Alexa, Siri, Bixby, Dola)']++;
      matchedAny = true;
    }
    if (/\bbots?\b|\bsofia\b|\bgrok\b|\bsola\b/.test(raw)) {
      toolsMap['Otras herramientas / Bots (Grok, Sofía, etc.)']++;
      matchedAny = true;
    }

    if (!matchedAny) {
      toolsMap['Uso descrito sin marca específica (ej. generar fotos/tareas)']++;
    }
  });

  const table = generateFrequencyTable(toolsMap, validAnswers.length, {
    keepZeroRows: false,
    isMultiResponse: true,
  });

  const top1 = table[0];
  const top2 = table[1];
  const todasCount = toolsMap['Responde "Todas / Todas las anteriores" (refiere al enunciado)'];
  const soloEsasCount = toolsMap['Responde "Solo esas" (refiere exclusivamente al enunciado)'];
  const umbrellaTotal = todasCount + soloEsasCount;

  const totalMentions = table.reduce((acc, r) => acc + r.count, 0);

  const interpretation =
    validAnswers.length > 0 && top1
      ? `Sobre N=${validAnswers.length} participantes válidos (pregunta de mención múltiple con ${totalMentions} menciones en total), ${top1.category} obtiene el mayor reconocimiento explícito con ${top1.count} personas (${top1.percentage}% de los encuestados)${
          top2 ? `, seguido por ${top2.category} con ${top2.count} personas (${top2.percentage}%)` : ''
        }. Nota metodológica: los porcentajes se calculan como (personas / N=${validAnswers.length}) × 100 y no sobre el total de menciones (${totalMentions}), por lo que su suma supera el 100%. Además, ${umbrellaTotal} participante(s) respondieron de forma global ("Todas / Todas las anteriores": ${todasCount}; "Solo esas": ${soloEsasCount}), separados explícitamente para evitar inflar marcas.`
      : 'No se registraron respuestas válidas para herramientas de IA.';

  const demandImplication =
    validAnswers.length > 0 && top1
      ? `Dentro de la muestra analizada (N=${validAnswers.length}), la preferencia reconocida se concentra en ${top1.category}${top2 ? ` y ${top2.category}` : ''}, con nichos complementarios en diseño, traducción y asistentes de voz; no obstante, el tamaño muestral no permite extrapolar estos porcentajes como estructura definitiva de todo el mercado.`
      : 'Sin datos suficientes para inferir preferencias de marca.';

  return {
    id: 'p1_herramientas',
    originalIndex,
    title,
    shortTitle: 'Reconocimiento y Preferencia de Herramientas de IA',
    variableName: 'Herramientas de IA conocidas (Mención múltiple)',
    questionFormat: 'seleccion_multiple',
    isMultiResponse: true,
    type: 'tools_multi',
    validResponses: validAnswers.length,
    emptyResponses,
    invalidResponses: 0,
    table,
    chartTypeDefault: 'horizontal_bar',
    interpretation,
    demandImplication,
  };
}

/**
 * Classifies P2: Usage Frequency (Closed/Semi-closed question)
 * Uses strict word-boundary matching and flags off-topic answers cleanly.
 */
export function processFrequencyQuestion(
  answers: string[],
  originalIndex: number,
  title: string
): ProcessedQuestion {
  const counts: Record<string, number> = {
    'A diario / Siempre (Uso Intensivo)': 0,
    'A veces (Uso Ocasional)': 0,
    'Pocas veces / Rara vez': 0,
    'Nunca': 0,
    'Respuesta atípica / No especifica frecuencia': 0,
  };

  let emptyResponses = 0;
  let invalidResponses = 0;
  const validAnswers: string[] = [];

  answers.forEach(a => {
    if (a && a.trim().length > 0) validAnswers.push(a.trim());
    else emptyResponses++;
  });

  validAnswers.forEach(ans => {
    const raw = normalizeText(ans);
    if (/\b(a\s+diario|diario|siempre|todos\s+los\s+dias)\b/.test(raw)) {
      counts['A diario / Siempre (Uso Intensivo)']++;
    } else if (/\b(pocas?\s+veces|rara\s+vez|casi\s+nunca)\b/.test(raw)) {
      counts['Pocas veces / Rara vez']++;
    } else if (/\b(a\s*veces|aveces|aveses|ocasional(mente)?)\b/.test(raw)) {
      counts['A veces (Uso Ocasional)']++;
    } else if (/\bnunca\b/.test(raw)) {
      counts['Nunca']++;
    } else {
      counts['Respuesta atípica / No especifica frecuencia']++;
      invalidResponses++;
    }
  });

  const table = generateFrequencyTable(counts, validAnswers.length);
  const n = validAnswers.length || 1;
  const dailyCount = counts['A diario / Siempre (Uso Intensivo)'];
  const occCount = counts['A veces (Uso Ocasional)'] + counts['Pocas veces / Rara vez'];
  const neverCount = counts['Nunca'];
  const invalidCount = counts['Respuesta atípica / No especifica frecuencia'];

  const dailyPct = Number(((dailyCount / n) * 100).toFixed(1));
  const occPct = Number(((occCount / n) * 100).toFixed(1));
  const activePct = Number((((dailyCount + occCount) / n) * 100).toFixed(1));

  const interpretation =
    validAnswers.length > 0
      ? `De N=${validAnswers.length} respuestas válidas, el ${activePct}% (${dailyCount + occCount} participantes) reporta uso activo en escala válida: ${dailyPct}% (${dailyCount}) la utiliza a diario/siempre y ${occPct}% (${occCount}) de forma ocasional ("a veces" o "pocas veces"). La categoría "Nunca" registra ${neverCount} casos${
          invalidCount > 0
            ? `, y se detectó ${invalidCount} respuesta(s) atípica(s) que no responde(n) en la escala de frecuencia`
            : ''
        }.`
      : 'Sin respuestas válidas.';

  const demandImplication =
    validAnswers.length > 0
      ? `Se observa una demanda recurrente activa del ${activePct}%. El potencial de fidelización radica en transformar el segmento ocasional (${occPct}%) en usuarios frecuentes mediante casos de uso integrados.`
      : 'Sin datos suficientes.';

  return {
    id: 'p2_frecuencia',
    originalIndex,
    title,
    shortTitle: 'Frecuencia de Uso de la IA (Demanda Recurrente)',
    variableName: 'Frecuencia de uso',
    questionFormat: 'cerrada',
    type: 'frequency',
    validResponses: validAnswers.length,
    emptyResponses,
    invalidResponses,
    table,
    chartTypeDefault: 'doughnut',
    interpretation,
    demandImplication,
  };
}

/**
 * Classifies P3: Perceived Necessity + Why (Mixed/Open-ended question)
 * Computes both ordinal table AND thematic clusters dynamically from real text.
 */
export function processNecessityQuestion(
  answers: string[],
  originalIndex: number,
  title: string
): ProcessedQuestion {
  const counts: Record<string, number> = {
    'Muy Necesaria / Imprescindible': 0,
    'Moderadamente Necesaria / Útil': 0,
    'Poco Necesaria / No indispensable': 0,
  };

  let emptyResponses = 0;
  const validAnswers: string[] = [];
  answers.forEach(a => {
    if (a && a.trim().length > 0) validAnswers.push(a.trim());
    else emptyResponses++;
  });

  // Dynamic cluster accumulators
  const clusterDefs: Array<{
    key: string;
    theme: string;
    sentiment: ThematicCluster['sentiment'];
    keywords: string[];
    quotes: string[];
    count: number;
  }> = [
    {
      key: 'tiempo_tareas',
      theme: 'Agilización operativa, ahorro de tiempo y facilidad en tareas',
      sentiment: 'favorable',
      keywords: ['tiempo', 'facilita', 'tareas', 'agilizar', 'planeacion', 'productividad'],
      quotes: [],
      count: 0,
    },
    {
      key: 'dudas_aprendizaje',
      theme: 'Resolución de dudas, aprendizaje y apoyo en dificultades',
      sentiment: 'favorable',
      keywords: ['dudas', 'ayuda', 'aprender', 'entender', 'dificultades', 'pregunta', 'problemas'],
      quotes: [],
      count: 0,
    },
    {
      key: 'creatividad_tecnico',
      theme: 'Diseño visual, creatividad y verificación técnica/código',
      sentiment: 'favorable',
      keywords: ['foto', 'imagen', 'presentacion', 'fondos', 'publicidad', 'codigo', 'comando', 'creaciones'],
      quotes: [],
      count: 0,
    },
    {
      key: 'baja_condicionada',
      theme: 'Necesidad baja, condicional o reemplazada por esfuerzo propio/físico',
      sentiment: 'moderado',
      keywords: ['no la considero', 'no indispensable', 'no tan', 'ni tan', 'poquito', 'fisica', 'por mi cuenta', 'misma vez no'],
      quotes: [],
      count: 0,
    },
  ];

  validAnswers.forEach(ans => {
    const raw = normalizeText(ans);

    // 1. Mutually exclusive necessity level classification (check negative/low and conditional FIRST)
    if (
      /\bno\s+la\s+considero\b|\bno\s+indispensable\b|\bni\s+tan\s+(importante|necesaria)\b|\bno\s+tan\s+necesaria\b|\bun\s+poquito\s+necesaria\b|\besfuerzo\s+fisic[oa]\b/.test(
        raw
      )
    ) {
      counts['Poco Necesaria / No indispensable']++;
    } else if (
      /\bsi\s+es\s+necesari[oa]\s+y\s+a\s+la\s+misma\s+vez\s+no\b|\balgo\s+necesari[oa]\b|\bnormal\b/.test(raw)
    ) {
      counts['Moderadamente Necesaria / Útil']++;
    } else if (
      /\bmuy\s+necesari[oa]\b|\bbastante\s+necesari[oa]\b|\bmuy\s+importante\b|\bmuchisimo\b|\bayuda\s+mucho\b|\bmucho\b/.test(
        raw
      )
    ) {
      counts['Muy Necesaria / Imprescindible']++;
    } else {
      counts['Moderadamente Necesaria / Útil']++;
    }

    // 2. Dynamic thematic clustering (assign primary theme based on real answer content)
    let matchedCluster = clusterDefs[0];
    if (
      /\bno\s+la\s+considero\b|\bno\s+indispensable\b|\bni\s+tan\b|\bno\s+tan\s+necesaria\b|\bun\s+poquito\b|\bmisma\s+vez\s+no\b|\bpor\s+mi\s+cuenta\b|\besfuerzo\s+fisic[oa]\b/.test(
        raw
      )
    ) {
      matchedCluster = clusterDefs[3];
    } else if (
      /\bfoto\b|\bimagen\b|\bpresentacion\b|\bfondos\b|\bpublicidad\b|\bcodigo\b|\bcomando\b|\btecnologico\b|\bcreaciones\b/.test(
        raw
      )
    ) {
      matchedCluster = clusterDefs[2];
    } else if (
      /\bdudas?\b|\bdificultades\b|\bentender\b|\baprende[r]?\b|\bpregunta\b|\bno\s+sabes\b|\bconseja\b|\bproblemas\s+cotidianos\b/.test(
        raw
      )
    ) {
      matchedCluster = clusterDefs[1];
    } else {
      matchedCluster = clusterDefs[0];
    }

    matchedCluster.count++;
    if (matchedCluster.quotes.length < 3) {
      matchedCluster.quotes.push(ans);
    }
  });

  const clusters: ThematicCluster[] = clusterDefs
    .filter(c => c.count > 0)
    .map(c => ({
      theme: c.theme,
      count: c.count,
      percentage: validAnswers.length > 0 ? Number(((c.count / validAnswers.length) * 100).toFixed(1)) : 0,
      sentiment: c.sentiment,
      keywords: c.keywords,
      sampleQuotes: c.quotes,
    }))
    .sort((a, b) => b.count - a.count);

  const table = generateFrequencyTable(counts, validAnswers.length);
  const n = validAnswers.length || 1;
  const highPct = Number(((counts['Muy Necesaria / Imprescindible'] / n) * 100).toFixed(1));
  const modPct = Number(((counts['Moderadamente Necesaria / Útil'] / n) * 100).toFixed(1));
  const lowPct = Number(((counts['Poco Necesaria / No indispensable'] / n) * 100).toFixed(1));
  const topCluster = clusters[0];

  const interpretation =
    validAnswers.length > 0
      ? `De N=${validAnswers.length} encuestados, el ${highPct}% (${counts['Muy Necesaria / Imprescindible']}) considera la IA muy necesaria o imprescindible, el ${modPct}% (${counts['Moderadamente Necesaria / Útil']}) la percibe moderadamente necesaria o útil, y el ${lowPct}% (${counts['Poco Necesaria / No indispensable']}) la califica como poco necesaria o no indispensable.${
          topCluster
            ? ` El motivo predominante es "${topCluster.theme}" (${topCluster.percentage}%).`
            : ''
        }`
      : 'Sin respuestas válidas.';

  const demandImplication =
    validAnswers.length > 0
      ? `El ${(highPct + modPct).toFixed(1)}% reconoce utilidad funcional o alta necesidad en su quehacer, impulsada principalmente por economía de tiempo y resolución de dudas, mientras un ${lowPct}% mantiene autonomía operativa sin IA.`
      : 'Sin datos suficientes.';

  return {
    id: 'p3_necesidad',
    originalIndex,
    title,
    shortTitle: 'Grado de Necesidad Percibida en el Quehacer Diario',
    variableName: 'Grado de necesidad percibida',
    questionFormat: 'abierta',
    type: 'open_text',
    validResponses: validAnswers.length,
    emptyResponses,
    invalidResponses: 0,
    table,
    clusters,
    chartTypeDefault: 'bar',
    interpretation,
    demandImplication,
  };
}

/**
 * Classifies P4: Impact if AI disappeared tomorrow (Open-ended question)
 * Fixes substring bug (.includes('no')) using explicit phrase/word-boundary regexes
 * and builds thematic clusters dynamically.
 */
export function processImpactQuestion(
  answers: string[],
  originalIndex: number,
  title: string
): ProcessedQuestion {
  const counts: Record<string, number> = {
    'Impacto Severo (Mayor demora / Dificultad operativa)': 0,
    'Impacto Moderado (Pérdida de facilidad / Retorno a búsqueda manual)': 0,
    'Sin Impacto / Impacto Mínimo (Todo seguiría igual / Nada)': 0,
  };

  let emptyResponses = 0;
  const validAnswers: string[] = [];
  answers.forEach(a => {
    if (a && a.trim().length > 0) validAnswers.push(a.trim());
    else emptyResponses++;
  });

  const clusterDefs: Array<{
    theme: string;
    sentiment: ThematicCluster['sentiment'];
    keywords: string[];
    quotes: string[];
    count: number;
  }> = [
    {
      theme: 'Mayor demora operativa y dificultad en investigación/tareas',
      sentiment: 'critico',
      keywords: ['doble', 'demoraria', 'tardaria', 'mas tiempo', 'lento', 'complicado', 'dificultades', 'costaria'],
      quotes: [],
      count: 0,
    },
    {
      theme: 'Pérdida de facilidad y retorno a libros, bibliotecas o esfuerzo propio',
      sentiment: 'moderado',
      keywords: ['facilidad', 'libros', 'otros medios', 'duda', 'pensar mas', 'aria falta', 'formas de aprender'],
      quotes: [],
      count: 0,
    },
    {
      theme: 'Sin impacto o impacto mínimo (continuidad operativa sin IA)',
      sentiment: 'neutral',
      keywords: ['nada', 'no cambiaria', 'seguiría igual', 'no mucho', 'no'],
      quotes: [],
      count: 0,
    },
  ];

  validAnswers.forEach(ans => {
    const raw = normalizeText(ans);

    const isNoImpact =
      raw === 'no' ||
      raw === 'nada' ||
      raw === 'no mucho' ||
      /\bno\s+cambiar[io]a\s+nada\b/.test(raw) ||
      /\btodo\s+seguir[ia]a\s+igual\b/.test(raw) ||
      /\ben\s+realidad\s+nada\b/.test(raw);

    const isSevere =
      /\bdoble\b|\bdemoraria\b|\btardaria\s+mas\b|\bmas\s+tiempo\b|\bmas\s+lento\b|\bmas\s+complicad[oa]\b|\bmas\s+dificultades\b|\bcostaria\s+mas\b/.test(
        raw
      );

    if (isNoImpact) {
      counts['Sin Impacto / Impacto Mínimo (Todo seguiría igual / Nada)']++;
      clusterDefs[2].count++;
      if (clusterDefs[2].quotes.length < 3) clusterDefs[2].quotes.push(ans);
    } else if (isSevere) {
      counts['Impacto Severo (Mayor demora / Dificultad operativa)']++;
      clusterDefs[0].count++;
      if (clusterDefs[0].quotes.length < 3) clusterDefs[0].quotes.push(ans);
    } else {
      counts['Impacto Moderado (Pérdida de facilidad / Retorno a búsqueda manual)']++;
      clusterDefs[1].count++;
      if (clusterDefs[1].quotes.length < 3) clusterDefs[1].quotes.push(ans);
    }
  });

  const clusters: ThematicCluster[] = clusterDefs
    .filter(c => c.count > 0)
    .map(c => ({
      theme: c.theme,
      count: c.count,
      percentage: validAnswers.length > 0 ? Number(((c.count / validAnswers.length) * 100).toFixed(1)) : 0,
      sentiment: c.sentiment,
      keywords: c.keywords,
      sampleQuotes: c.quotes,
    }))
    .sort((a, b) => b.count - a.count);

  const table = generateFrequencyTable(counts, validAnswers.length);
  const n = validAnswers.length || 1;
  const severeCount = counts['Impacto Severo (Mayor demora / Dificultad operativa)'];
  const modCount = counts['Impacto Moderado (Pérdida de facilidad / Retorno a búsqueda manual)'];
  const noneCount = counts['Sin Impacto / Impacto Mínimo (Todo seguiría igual / Nada)'];

  const severePct = Number(((severeCount / n) * 100).toFixed(1));
  const modPct = Number(((modCount / n) * 100).toFixed(1));
  const totalAffectedPct = Number((((severeCount + modCount) / n) * 100).toFixed(1));
  const nonePct = Number(((noneCount / n) * 100).toFixed(1));

  const interpretation =
    validAnswers.length > 0
      ? `Sobre N=${validAnswers.length} participantes, el ${totalAffectedPct}% (${severeCount + modCount}) percibiría un efecto directo si la IA desapareciera (${severePct}% impacto severo por demora/dificultad y ${modPct}% impacto moderado al perder facilidad o volver a libros/otros medios), mientras el ${nonePct}% (${noneCount}) indica que no habría cambios significativos.`
      : 'Sin respuestas válidas.';

  const demandImplication =
    validAnswers.length > 0
      ? `El ${totalAffectedPct}% de sensibilidad observada sugiere un costo de sustitución relevante dentro del grupo encuestado frente a métodos manuales tradicionales (sin extrapolar automáticamente a toda la población).`
      : 'Sin datos suficientes.';

  return {
    id: 'p4_si_desaparece',
    originalIndex,
    title,
    shortTitle: 'Elasticidad de Sustitución y Costo de Oportunidad',
    variableName: 'Impacto por desaparición de la IA',
    questionFormat: 'abierta',
    type: 'open_text',
    validResponses: validAnswers.length,
    emptyResponses,
    invalidResponses: 0,
    table,
    clusters,
    chartTypeDefault: 'pie',
    interpretation,
    demandImplication,
  };
}

/**
 * Classifies P5: Ethical concern / Excessive or irresponsible use (Mixed Yes/No + Explain)
 * Fixes substring bugs (.includes('si')) and computes thematic clusters dynamically.
 */
export function processEthicsQuestion(
  answers: string[],
  originalIndex: number,
  title: string
): ProcessedQuestion {
  const counts: Record<string, number> = {
    'Sí percibe uso excesivo o irresponsable': 0,
    'Postura matizada / Condicional (Sí y no / Balance)': 0,
    'No percibe uso excesivo / Enfoque positivo': 0,
  };

  let emptyResponses = 0;
  const validAnswers: string[] = [];
  answers.forEach(a => {
    if (a && a.trim().length > 0) validAnswers.push(a.trim());
    else emptyResponses++;
  });

  const clusterDefs: Array<{
    theme: string;
    sentiment: ThematicCluster['sentiment'];
    keywords: string[];
    quotes: string[];
    count: number;
  }> = [
    {
      theme: 'Dependencia cognitiva, copia sin análisis y afectación escolar',
      sentiment: 'critico',
      keywords: ['dependientes', 'mente', 'pensar', 'copian', 'flojos', 'colegio', 'escuelas', 'esforzar'],
      quotes: [],
      count: 0,
    },
    {
      theme: 'Riesgos de seguridad, clonación, falsedades o daño a terceros',
      sentiment: 'critico',
      keywords: ['clonar', 'chantaje', 'fotografias', 'maldades', 'danar', 'falsas', 'indebidas', 'privacidad'],
      quotes: [],
      count: 0,
    },
    {
      theme: 'Postura matizada / Depende del uso responsable o positivo',
      sentiment: 'moderado',
      keywords: ['si y no', 'depende', 'aprender', 'provecho'],
      quotes: [],
      count: 0,
    },
    {
      theme: 'No percibe uso excesivo (uso útil para estudiar)',
      sentiment: 'favorable',
      keywords: ['no', 'noo creo', 'ayuda estudiar'],
      quotes: [],
      count: 0,
    },
  ];

  validAnswers.forEach(ans => {
    const raw = normalizeText(ans);

    const isMixed = /\bsi\s+y\s+no\b|\bpues\s+nos\s+ayuda.*muy\s+poco\b/.test(raw);
    const isExplicitNo =
      !isMixed &&
      (/^(no+|noo\s+creo|no\s+creo)\b/.test(raw) ||
        /\bno\s*,\s*por\s*que\s+ayuda/.test(raw));

    if (isMixed) {
      counts['Postura matizada / Condicional (Sí y no / Balance)']++;
      clusterDefs[2].count++;
      if (clusterDefs[2].quotes.length < 3) clusterDefs[2].quotes.push(ans);
    } else if (isExplicitNo) {
      counts['No percibe uso excesivo / Enfoque positivo']++;
      clusterDefs[3].count++;
      if (clusterDefs[3].quotes.length < 3) clusterDefs[3].quotes.push(ans);
    } else {
      counts['Sí percibe uso excesivo o irresponsable']++;
      if (/\bclonar\b|\bchantaje\b|\bfotografias\b|\bmaldades\b|\bdanar\b|\bfalsas\b|\bindebidas\b/.test(raw)) {
        clusterDefs[1].count++;
        if (clusterDefs[1].quotes.length < 3) clusterDefs[1].quotes.push(ans);
      } else {
        clusterDefs[0].count++;
        if (clusterDefs[0].quotes.length < 3) clusterDefs[0].quotes.push(ans);
      }
    }
  });

  const clusters: ThematicCluster[] = clusterDefs
    .filter(c => c.count > 0)
    .map(c => ({
      theme: c.theme,
      count: c.count,
      percentage: validAnswers.length > 0 ? Number(((c.count / validAnswers.length) * 100).toFixed(1)) : 0,
      sentiment: c.sentiment,
      keywords: c.keywords,
      sampleQuotes: c.quotes,
    }))
    .sort((a, b) => b.count - a.count);

  const table = generateFrequencyTable(counts, validAnswers.length);
  const n = validAnswers.length || 1;
  const yesCount = counts['Sí percibe uso excesivo o irresponsable'];
  const mixedCount = counts['Postura matizada / Condicional (Sí y no / Balance)'];
  const noCount = counts['No percibe uso excesivo / Enfoque positivo'];

  const yesPct = Number(((yesCount / n) * 100).toFixed(1));
  const mixedPct = Number(((mixedCount / n) * 100).toFixed(1));
  const noPct = Number(((noCount / n) * 100).toFixed(1));

  const interpretation =
    validAnswers.length > 0
      ? `Sobre N=${validAnswers.length} encuestados, el ${yesPct}% (${yesCount}) advierte un uso excesivo o irresponsable en su entorno, el ${mixedPct}% (${mixedCount}) adopta una postura matizada ("sí y no") y el ${noPct}% (${noCount}) no percibe uso excesivo.`
      : 'Sin respuestas válidas.';

  const demandImplication =
    validAnswers.length > 0
      ? `La preocupación ética del ${yesPct}% crea una oportunidad concreta para soluciones educativas con verificación de fuentes, trazabilidad y lineamientos de pensamiento crítico.`
      : 'Sin datos suficientes.';

  return {
    id: 'p5_uso_excesivo',
    originalIndex,
    title,
    shortTitle: 'Percepción de Fricción Ética y Uso Irresponsable',
    variableName: 'Percepción de uso excesivo / irresponsable',
    questionFormat: 'mixta',
    type: 'yes_no',
    validResponses: validAnswers.length,
    emptyResponses,
    invalidResponses: 0,
    table,
    clusters,
    chartTypeDefault: 'doughnut',
    interpretation,
    demandImplication,
  };
}

/**
 * Automatically classifies an arbitrary generic question as open vs closed
 */
function detectGenericFormat(validAnswers: string[]): QuestionFormatType {
  if (validAnswers.length === 0) return 'cerrada';
  const uniqueValues = new Set(validAnswers.map(a => normalizeText(a)));
  const avgWords =
    validAnswers.reduce((acc, a) => acc + a.trim().split(/\s+/).length, 0) / validAnswers.length;
  const uniqueRatio = uniqueValues.size / validAnswers.length;
  if (avgWords > 5 || (uniqueRatio > 0.5 && uniqueValues.size > 6)) {
    return 'abierta';
  }
  return 'cerrada';
}

/**
 * Fallback processor for any arbitrary generic column from custom CSV/Excel files
 */
export function processGenericQuestion(
  answers: string[],
  originalIndex: number,
  title: string
): ProcessedQuestion {
  const counts: Record<string, number> = {};
  let emptyResponses = 0;
  const validAnswers: string[] = [];

  answers.forEach(a => {
    if (a && a.trim().length > 0) validAnswers.push(a.trim());
    else emptyResponses++;
  });

  validAnswers.forEach(ans => {
    const key = ans.length > 60 ? ans.substring(0, 57) + '...' : ans;
    counts[key] = (counts[key] || 0) + 1;
  });

  const format = detectGenericFormat(validAnswers);
  const table = generateFrequencyTable(counts, validAnswers.length);
  const leader = table[0];

  return {
    id: `col_${originalIndex}`,
    originalIndex,
    title,
    shortTitle: title.length > 48 ? title.substring(0, 45) + '...' : title,
    variableName: title.length > 35 ? title.substring(0, 32) + '...' : title,
    questionFormat: format,
    type: format === 'abierta' ? 'open_text' : 'general',
    validResponses: validAnswers.length,
    emptyResponses,
    invalidResponses: 0,
    table,
    chartTypeDefault: Object.keys(counts).length > 4 ? 'bar' : 'pie',
    interpretation:
      validAnswers.length > 0 && leader
        ? `Se analizaron ${validAnswers.length} respuestas válidas en ${Object.keys(counts).length} categoría(s). La opción predominante es "${leader.category}" con ${leader.percentage}% (fi=${leader.count}).`
        : 'Sin respuestas válidas registradas.',
    demandImplication:
      'Variable procesada dinámicamente para segmentación y evaluación descriptiva del instrumento.',
  };
}

/**
 * Master parser: Cleans raw rows and processes every survey question dynamically
 */
export function processSurveyDataset(
  rows: Record<string, string>[],
  fileName: string = 'Encuesta de Google Forms',
  options?: { applyCleaning?: boolean }
): SurveyDataset {
  if (!rows || rows.length === 0) {
    throw new Error('El archivo no contiene filas de datos.');
  }

  const applyCleaning = options?.applyCleaning ?? true;
  const { activeRows, uncleanedRows, qualityReport } = inspectAndCleanDataset(rows, applyCleaning);

  if (activeRows.length === 0) {
    throw new Error('Después de la limpieza de filas vacías no quedaron registros válidos para analizar.');
  }

  const columns = Object.keys(activeRows[0]);
  const questions: ProcessedQuestion[] = [];

  columns.forEach((col, idx) => {
    const lower = normalizeText(col);
    if (lower.includes('timestamp') || lower.includes('marca temporal') || lower.includes('hora')) {
      return;
    }
    if (lower.includes('nombre') || lower.includes('name') || lower.includes('correo') || lower.includes('email')) {
      return;
    }

    const columnValues = activeRows.map(r => r[col] || '');

    if (lower.includes('frecuencia') || lower.includes('diario') || lower.includes('veces')) {
      questions.push(processFrequencyQuestion(columnValues, idx, col));
    } else if (lower.includes('conoce') || lower.includes('nombrar') || lower.includes('herramienta')) {
      questions.push(processToolsQuestion(columnValues, idx, col));
    } else if (lower.includes('necesaria') || lower.includes('quehacer') || lower.includes('importante')) {
      questions.push(processNecessityQuestion(columnValues, idx, col));
    } else if (lower.includes('dejara de existir') || lower.includes('manana') || lower.includes('cambiaria')) {
      questions.push(processImpactQuestion(columnValues, idx, col));
    } else if (lower.includes('excesivo') || lower.includes('irresponsable') || lower.includes('alrededor')) {
      questions.push(processEthicsQuestion(columnValues, idx, col));
    } else {
      questions.push(processGenericQuestion(columnValues, idx, col));
    }
  });

  qualityReport.openQuestionsCount = questions.filter(q => q.questionFormat === 'abierta').length;
  qualityReport.closedQuestionsCount = questions.filter(q => q.questionFormat === 'cerrada').length;
  qualityReport.mixedOrMultiQuestionsCount = questions.filter(
    q => q.questionFormat === 'mixta' || q.questionFormat === 'seleccion_multiple'
  ).length;

  return {
    name: 'Encuesta: Demanda de Herramientas de Inteligencia Artificial',
    fileName,
    loadedAt: new Date().toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    totalRecords: activeRows.length,
    columns,
    rawRows: activeRows,
    uncleanedRows,
    qualityReport,
    questions,
  };
}

/**
 * Calculates high-level Demand Indicators strictly from the processed dataset (zero hardcoded fallbacks)
 */
export function calculateDemandIndicators(dataset: SurveyDataset): DemandIndicators {
  const total = dataset.totalRecords;
  const p2 = dataset.questions.find(q => q.id === 'p2_frecuencia');
  const p1 = dataset.questions.find(q => q.id === 'p1_herramientas');
  const p3 = dataset.questions.find(q => q.id === 'p3_necesidad');
  const p4 = dataset.questions.find(q => q.id === 'p4_si_desaparece');
  const p5 = dataset.questions.find(q => q.id === 'p5_uso_excesivo');

  const dailyRow = p2?.table.find(r => r.category.includes('diario'));
  const dailyRate = dailyRow ? dailyRow.percentage : 0;

  const occRow1 = p2?.table.find(r => r.category.includes('A veces'));
  const occRow2 = p2?.table.find(r => r.category.includes('Pocas veces'));
  const occCount = (occRow1?.count || 0) + (occRow2?.count || 0);
  const p2Total = p2?.validResponses || total || 1;
  const occasionalRate = p2 ? Number(((occCount / p2Total) * 100).toFixed(1)) : 0;

  const dailyCount = dailyRow?.count || 0;
  const adoptionRate = p2 ? Number((((dailyCount + occCount) / p2Total) * 100).toFixed(1)) : 0;
  const neverCount = p2?.table.find(r => r.category === 'Nunca')?.count || 0;
  const atypicalCount = p2?.table.find(r => r.category.includes('atípica'))?.count || 0;
  const inactiveOrInvalidRate = p2
    ? Number((((neverCount + atypicalCount) / p2Total) * 100).toFixed(1))
    : 0;

  // Exclude umbrella labels when finding top named brands if possible, otherwise take table[0]/[1]
  const brandRows = (p1?.table || []).filter(r => !r.category.startsWith('Responde "'));
  const topTool1 = brandRows[0] || p1?.table[0] || { category: 'Sin datos', percentage: 0, count: 0 };
  const topTool2 = brandRows[1] || p1?.table[1] || { category: 'Sin datos', percentage: 0, count: 0 };

  const highNecRow = p3?.table.find(r => r.category.includes('Muy Necesaria'));
  const modNecRow = p3?.table.find(r => r.category.includes('Moderadamente'));
  const lowNecRow = p3?.table.find(r => r.category.includes('Poco Necesaria'));
  const highNecessityRate = highNecRow ? highNecRow.percentage : 0;
  const moderateNecessityRate = modNecRow ? modNecRow.percentage : 0;
  const lowNecessityRate = lowNecRow ? lowNecRow.percentage : 0;

  const sevImpactRow = p4?.table.find(r => r.category.includes('Impacto Severo'));
  const modImpactRow = p4?.table.find(r => r.category.includes('Impacto Moderado'));
  const noImpactRow = p4?.table.find(r => r.category.includes('Sin Impacto'));
  const p4Total = p4?.validResponses || total || 1;
  const substitutionImpactRate = sevImpactRow ? sevImpactRow.percentage : 0;
  const totalNegativeImpactRate = p4
    ? Number(((((sevImpactRow?.count || 0) + (modImpactRow?.count || 0)) / p4Total) * 100).toFixed(1))
    : 0;
  const noImpactRate = noImpactRow ? noImpactRow.percentage : 0;

  const ethicYesRow = p5?.table.find(r => r.category.includes('Sí percibe'));
  const ethicMixedRow = p5?.table.find(r => r.category.includes('matizada'));
  const ethicNoRow = p5?.table.find(r => r.category.includes('No percibe'));
  const ethicalConcernRate = ethicYesRow ? ethicYesRow.percentage : 0;
  const mixedEthicsRate = ethicMixedRow ? ethicMixedRow.percentage : 0;
  const noEthicsConcernRate = ethicNoRow ? ethicNoRow.percentage : 0;

  const netDemandScore = Number(
    (adoptionRate * 0.3 + highNecessityRate * 0.4 + dailyRate * 0.3).toFixed(1)
  );

  return {
    totalParticipants: total,
    dailyUsageRate: dailyRate,
    occasionalUsageRate: occasionalRate,
    adoptionRate,
    inactiveOrInvalidRate,
    topTool: {
      name: topTool1.category,
      percentage: topTool1.percentage,
      mentions: topTool1.count,
    },
    secondTool: {
      name: topTool2.category,
      percentage: topTool2.percentage,
      mentions: topTool2.count,
    },
    highNecessityRate,
    moderateNecessityRate,
    lowNecessityRate,
    substitutionImpactRate,
    totalNegativeImpactRate,
    noImpactRate,
    ethicalConcernRate,
    mixedEthicsRate,
    noEthicsConcernRate,
    netDemandScore,
  };
}

/**
 * Calculates demand projections with interactive parameters
 */
export function calculateDemandProjections(config: {
  tamPopulation: number;
  samSegmentPercent: number;
  adoptionConversionRate: number;
  currentSampleDemandRate: number;
}): DemandProjectionConfig {
  const { tamPopulation, samSegmentPercent, adoptionConversionRate } = config;
  const samUsers = Math.round(tamPopulation * (samSegmentPercent / 100));

  const baseYear1 = Math.round(samUsers * (adoptionConversionRate / 100));
  const baseYear2 = Math.round(baseYear1 * 1.22);
  const baseYear3 = Math.round(baseYear2 * 1.18);

  const consYear1 = Math.round(baseYear1 * 0.75);
  const consYear2 = Math.round(consYear1 * 1.1);
  const consYear3 = Math.round(consYear2 * 1.08);

  const optYear1 = Math.round(baseYear1 * 1.35);
  const optYear2 = Math.round(optYear1 * 1.35);
  const optYear3 = Math.round(optYear2 * 1.28);

  return {
    tamPopulation,
    samSegmentPercent,
    adoptionConversionRate,
    currentSampleDemandRate: config.currentSampleDemandRate,
    scenarios: [
      {
        name: 'Conservador',
        annualGrowth: 9,
        marketShare: tamPopulation > 0 ? Number(((consYear1 / tamPopulation) * 100).toFixed(1)) : 0,
        year1: consYear1,
        year2: consYear2,
        year3: consYear3,
        description: 'Baja conversión a versiones de pago, mayor resistencia institucional y regulación estricta.',
      },
      {
        name: 'Moderado (Base)',
        annualGrowth: 20,
        marketShare: tamPopulation > 0 ? Number(((baseYear1 / tamPopulation) * 100).toFixed(1)) : 0,
        year1: baseYear1,
        year2: baseYear2,
        year3: baseYear3,
        description: 'Tasa observada de adopción sostenida, integración en flujos pedagógicos y licencias corporativas.',
      },
      {
        name: 'Optimista',
        annualGrowth: 32,
        marketShare: tamPopulation > 0 ? Number(((optYear1 / tamPopulation) * 100).toFixed(1)) : 0,
        year1: optYear1,
        year2: optYear2,
        year3: optYear3,
        description: 'Acelerada adopción de agentes autónomos, soporte institucional pleno y alta disposición a pagar.',
      },
    ],
  };
}

/**
 * Parses raw CSV text via PapaParse
 */
export function parseCSVString(
  csvString: string,
  fileName: string = 'archivo.csv',
  applyCleaning: boolean = true
): SurveyDataset {
  const parsed = Papa.parse<Record<string, string>>(csvString, {
    header: true,
    skipEmptyLines: true,
  });

  if (parsed.errors.length > 0 && (!parsed.data || parsed.data.length === 0)) {
    throw new Error(`Error al leer archivo CSV: ${parsed.errors[0].message}`);
  }

  return processSurveyDataset(parsed.data, fileName, { applyCleaning });
}

/**
 * Parses binary Excel file via XLSX
 */
export async function parseExcelFile(
  file: File,
  applyCleaning: boolean = true
): Promise<SurveyDataset> {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, string>>(worksheet, { defval: '' });

  return processSurveyDataset(jsonRows, file.name, { applyCleaning });
}

/**
 * Export helpers: convert table to CSV download
 */
export function downloadTableCSV(table: TableRow[], title: string) {
  const headers = [
    'Categoría / Opción',
    'Frecuencia Absoluta (fi)',
    'Frecuencia Relativa (hi)',
    'Porcentaje (%)',
    'Frecuencia Acumulada (Fi)',
    '% Acumulado',
  ];
  const rows = table.map(r => [
    `"${r.category.replace(/"/g, '""')}"`,
    r.count,
    r.relativeFreq,
    `${r.percentage}%`,
    r.cumulativeFreq,
    `${r.cumulativePercent}%`,
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `tabulacion_${title.replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export helpers: export all tables to a clean Excel workbook
 */
export function downloadAllTablesExcel(dataset: SurveyDataset) {
  const wb = XLSX.utils.book_new();

  const summaryData: any[][] = [
    ['SISTEMA INTELIGENTE DE ANÁLISIS DE LA DEMANDA - REPORTE DE TABULACIÓN'],
    ['Archivo Origen:', dataset.fileName],
    ['Total Encuestados Válidos:', dataset.totalRecords],
    ['Filas Brutas Originales:', dataset.qualityReport.totalRawRows],
    ['Duplicados Eliminados:', dataset.qualityReport.duplicateRowsRemoved],
    ['Filas Vacías Eliminadas:', dataset.qualityReport.emptyRowsRemoved],
    ['Fecha de Análisis:', dataset.loadedAt],
    [],
    ['ÍNDICE DE PREGUNTAS TABULADAS:'],
  ];

  dataset.questions.forEach((q, i) => {
    summaryData.push([`P${i + 1} (${q.questionFormat}): ${q.title}`]);
  });

  const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, summaryWs, 'Resumen General');

  dataset.questions.forEach((q, idx) => {
    const qData: any[] = [
      [q.title],
      ['Tipo de pregunta:', q.questionFormat, 'Respuestas válidas (N):', q.validResponses],
      [],
      [
        'Categoría / Opción de Respuesta',
        'Frecuencia (fi)',
        'Frecuencia Relativa (hi)',
        'Porcentaje (%)',
        'Frecuencia Acumulada (Fi)',
        '% Acumulado',
      ],
    ];

    q.table.forEach(r => {
      qData.push([
        r.category,
        r.count,
        r.relativeFreq,
        r.percentage,
        r.cumulativeFreq,
        r.cumulativePercent,
      ]);
    });

    if (q.clusters && q.clusters.length > 0) {
      qData.push([]);
      qData.push(['ANÁLISIS TEMÁTICO DE RESPUESTAS ABIERTAS:']);
      qData.push(['Tema Identificado', 'Frecuencia', 'Porcentaje (%)', 'Postura']);
      q.clusters.forEach(c => {
        qData.push([c.theme, c.count, c.percentage, c.sentiment]);
      });
    }

    const qWs = XLSX.utils.aoa_to_sheet(qData);
    const sheetName = `P${idx + 1}_${q.shortTitle.substring(0, 20).replace(/[:\\\/\?\*\[\]]/g, '')}`;
    XLSX.utils.book_append_sheet(wb, qWs, sheetName);
  });

  XLSX.writeFile(wb, `analisis_demanda_${dataset.fileName.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}
