import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  Table,
  RotateCcw,
  ShieldCheck,
  ListChecks,
} from 'lucide-react';
import { SurveyDataset } from '../types/demand';
import { parseCSVString, parseExcelFile, processSurveyDataset } from '../utils/statisticalEngine';
import { ATTACHED_SURVEY_CSV } from '../data/surveyDataset';
import { NavTab } from './Header';

interface UploadViewProps {
  dataset: SurveyDataset;
  onDatasetLoaded: (newDataset: SurveyDataset) => void;
  setActiveTab: (tab: NavTab) => void;
}

export const UploadView: React.FC<UploadViewProps> = ({
  dataset,
  onDatasetLoaded,
  setActiveTab,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [applyCleaning, setApplyCleaning] = useState<boolean>(dataset.qualityReport.cleaningApplied);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (file: File) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const name = file.name.toLowerCase();
    try {
      if (name.endsWith('.csv') || file.type === 'text/csv') {
        const text = await file.text();
        const newDataset = parseCSVString(text, file.name, applyCleaning);
        onDatasetLoaded(newDataset);
        setSuccessMsg(
          `Archivo CSV procesado con éxito: ${newDataset.totalRecords} registros válidos (${newDataset.qualityReport.duplicateRowsRemoved} duplicados y ${newDataset.qualityReport.emptyRowsRemoved} filas vacías depuradas).`
        );
      } else if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
        const newDataset = await parseExcelFile(file, applyCleaning);
        onDatasetLoaded(newDataset);
        setSuccessMsg(
          `Archivo Excel procesado con éxito: ${newDataset.totalRecords} registros válidos.`
        );
      } else {
        const text = await file.text();
        const newDataset = parseCSVString(text, file.name, applyCleaning);
        onDatasetLoaded(newDataset);
        setSuccessMsg(
          `Archivo procesado como texto delimitado (${newDataset.totalRecords} registros válidos).`
        );
      }
    } catch (err: any) {
      setErrorMsg(
        err.message || 'Error al procesar el archivo. Verifique el formato exportado de Google Forms.'
      );
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleResetToAttachedData = () => {
    try {
      const original = parseCSVString(
        ATTACHED_SURVEY_CSV,
        'Untitled_form__Responses__b74c237b.csv',
        applyCleaning
      );
      onDatasetLoaded(original);
      setSuccessMsg(
        `Se restauró la encuesta original adjunta con ${original.totalRecords} respuestas reales válidas.`
      );
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg('Error al recargar datos adjuntos: ' + err.message);
    }
  };

  const handleToggleCleaning = (nextClean: boolean) => {
    setApplyCleaning(nextClean);
    try {
      const reprocessed = processSurveyDataset(dataset.uncleanedRows, dataset.fileName, {
        applyCleaning: nextClean,
      });
      onDatasetLoaded(reprocessed);
      setSuccessMsg(
        nextClean
          ? `Limpieza activada: ${reprocessed.totalRecords} registros válidos activos.`
          : `Modo sin limpieza de duplicados: ${reprocessed.totalRecords} filas no vacías activas.`
      );
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const filteredRows = dataset.rawRows.filter(row => {
    if (!searchTerm) return true;
    return Object.values(row).some(val =>
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const qr = dataset.qualityReport;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header Info */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Recolección de Información, Limpieza de Datos y Google Forms
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Importe archivos <span className="font-semibold text-slate-800">CSV</span> o{' '}
            <span className="font-semibold text-slate-800">Excel (.xlsx)</span>, detecte respuestas vacías, duplicadas o inválidas, y clasifique preguntas abiertas y cerradas.
          </p>
        </div>

        <button
          onClick={handleResetToAttachedData}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-sm transition flex-shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 text-sky-400" />
          <span>Recargar Encuesta Adjunta</span>
        </button>
      </div>

      {/* Messages */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            onClick={() => setActiveTab('tabulacion')}
            className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
          >
            Ir a Tabulación →
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Drag & Drop Area */}
      <div
        onDragOver={e => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center transition-all ${
          isDragging
            ? 'border-blue-500 bg-blue-50/50'
            : 'border-slate-300 hover:border-slate-400 bg-white'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv, .xlsx, .xls, text/csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="hidden"
          onChange={e => {
            if (e.target.files && e.target.files[0]) {
              handleFileUpload(e.target.files[0]);
            }
          }}
        />

        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center mb-4">
          <UploadCloud className="w-7 h-7" />
        </div>

        <h3 className="text-lg font-bold text-slate-800 mb-2">
          Arrastra tu archivo CSV o Excel de Google Forms aquí
        </h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
          Compatible con archivos exportados directamente desde Google Forms o Google Sheets (.csv, .xlsx, .xls).
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold shadow-md transition cursor-pointer"
          >
            Seleccionar archivo del dispositivo
          </button>
          <button
            onClick={handleResetToAttachedData}
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition cursor-pointer"
          >
            Usar encuesta real del proyecto
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" /> CSV UTF-8 (Google Forms)
          </span>
          <span className="flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-blue-500" /> Microsoft Excel (.xlsx)
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500" /> Auditoría y limpieza automática
          </span>
        </div>
      </div>

      {/* Data Cleaning & Audit Report */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Auditoría y Limpieza de Datos ({dataset.fileName})
              </h3>
              <p className="text-xs text-slate-500">
                Detección automática de registros vacíos, duplicados y respuestas atípicas o inválidas
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={applyCleaning}
              onChange={e => handleToggleCleaning(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            <span>Depurar duplicados y filas vacías</span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <span className="text-slate-500 block">Filas Brutas</span>
            <strong className="text-lg text-slate-900 font-mono tabular-nums">{qr.totalRawRows}</strong>
          </div>
          <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
            <span className="text-emerald-800 block">Registros Válidos</span>
            <strong className="text-lg text-emerald-900 font-mono tabular-nums">{qr.validRowsCount}</strong>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <span className="text-slate-500 block">Filas Vacías</span>
            <strong className="text-lg text-slate-900 font-mono tabular-nums">{qr.emptyRowsRemoved}</strong>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <span className="text-slate-500 block">Duplicados</span>
            <strong className="text-lg text-slate-900 font-mono tabular-nums">{qr.duplicateRowsRemoved}</strong>
          </div>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <span className="text-slate-500 block">Celdas Vacías</span>
            <strong className="text-lg text-slate-900 font-mono tabular-nums">{qr.emptyCellsCount}</strong>
          </div>
          <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
            <span className="text-amber-800 block">Resp. Atípicas/Inválidas</span>
            <strong className="text-lg text-amber-900 font-mono tabular-nums">{qr.invalidCellsCount}</strong>
          </div>
        </div>

        {qr.issues.length > 0 ? (
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Hallazgos de Limpieza y Validación Detectados ({qr.issues.length})
            </h4>
            <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
              {qr.issues.map((iss, i) => (
                <div key={i} className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-slate-500">Fila {iss.rowIndex}</span>
                    <span className="font-semibold text-slate-900">{iss.participantLabel}</span>
                    <span className="text-slate-600">· {iss.detail}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase self-start sm:self-auto ${
                      iss.type === 'duplicada'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : iss.type === 'invalida'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {iss.type}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>No se detectaron filas vacías, duplicados ni celdas inválidas en la base analizada.</span>
          </div>
        )}
      </div>

      {/* Question Classification: Open vs Closed */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Identificación de Preguntas, Variables y Naturaleza (Abierta vs. Cerrada)
              </h3>
              <p className="text-xs text-slate-500">
                Cerradas: {qr.closedQuestionsCount} · Abiertas: {qr.openQuestionsCount} · Mixtas / Selección múltiple: {qr.mixedOrMultiQuestionsCount}
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                <th className="py-2 px-3 font-bold border border-slate-200 w-12 text-center">#</th>
                <th className="py-2 px-3 font-bold border border-slate-200">Pregunta Original</th>
                <th className="py-2 px-3 font-bold border border-slate-200">Variable Estadística</th>
                <th className="py-2 px-3 font-bold border border-slate-200">Tipo de Pregunta</th>
                <th className="py-2 px-3 font-bold text-right border border-slate-200 font-mono">Válidas / Vacías / Inválidas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {dataset.questions.map((q, idx) => (
                <tr key={q.id} className="hover:bg-slate-50">
                  <td className="py-2 px-3 border border-slate-200 text-center font-mono">P{idx + 1}</td>
                  <td className="py-2 px-3 border border-slate-200 text-slate-900 font-medium">{q.title}</td>
                  <td className="py-2 px-3 border border-slate-200 text-slate-700">{q.variableName}</td>
                  <td className="py-2 px-3 border border-slate-200">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-semibold text-[11px] capitalize">
                      {q.questionFormat.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-2 px-3 border border-slate-200 text-right font-mono tabular-nums">
                    {q.validResponses} / {q.emptyResponses} / {q.invalidResponses}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Raw Data Preview */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden space-y-3 p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Table className="w-4 h-4 text-blue-600" />
              <span>
                Vista Previa de Respuestas Reales ({filteredRows.length} de {dataset.totalRecords})
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              Datos reales cargados en memoria listos para tabulación y análisis estadístico
            </p>
          </div>

          <div className="w-full sm:w-64">
            <input
              type="text"
              placeholder="Buscar en respuestas..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-96">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-900 text-white sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-3 font-semibold border-b border-slate-800 w-12 text-center">#</th>
                {dataset.columns.map((col, idx) => (
                  <th
                    key={idx}
                    className="py-2.5 px-3 font-semibold border-b border-slate-800 min-w-[200px]"
                    title={col}
                  >
                    <div className="line-clamp-2">{col}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-normal">
              {filteredRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-blue-50/40 transition">
                  <td className="py-2 px-3 text-center text-slate-400 font-mono bg-slate-50">
                    {rIdx + 1}
                  </td>
                  {dataset.columns.map((col, cIdx) => (
                    <td
                      key={cIdx}
                      className="py-2 px-3 text-slate-700 max-w-xs truncate"
                      title={row[col]}
                    >
                      {row[col] || <span className="text-slate-300 italic">Vacío</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
