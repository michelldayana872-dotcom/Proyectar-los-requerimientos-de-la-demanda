import React from 'react';
import {
  BarChart3,
  FileSpreadsheet,
  TrendingUp,
  Table2,
  PieChart,
  FileText,
  UploadCloud,
  Sparkles,
  Printer,
  RotateCcw,
  BookOpen,
  QrCode,
  Calculator,
  Sigma,
  Layers,
} from 'lucide-react';

export type NavTab =
  | 'inicio'
  | 'cargar-datos'
  | 'muestreo'
  | 'tabulacion'
  | 'estadistica'
  | 'segmentacion'
  | 'graficos'
  | 'analisis-demanda'
  | 'proyecciones'
  | 'informe-final';

interface HeaderProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  datasetName: string;
  totalRecords: number;
  onOpenAI: () => void;
  onResetData: () => void;
  onExportExcel: () => void;
  onOpenManual: () => void;
  onOpenShareQR: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  totalRecords,
  onOpenAI,
  onResetData,
  onExportExcel,
  onOpenManual,
  onOpenShareQR,
}) => {
  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'inicio', label: 'Inicio', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'cargar-datos', label: 'Cargar datos', icon: <UploadCloud className="w-4 h-4" /> },
    { id: 'muestreo', label: 'Muestreo', icon: <Calculator className="w-4 h-4" /> },
    { id: 'tabulacion', label: 'Tabulación', icon: <Table2 className="w-4 h-4" /> },
    { id: 'estadistica', label: 'Estadística', icon: <Sigma className="w-4 h-4" /> },
    { id: 'segmentacion', label: 'Segmentación', icon: <Layers className="w-4 h-4" /> },
    { id: 'graficos', label: 'Gráficos', icon: <PieChart className="w-4 h-4" /> },
    { id: 'analisis-demanda', label: 'Análisis de demanda', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'proyecciones', label: 'Proyecciones', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'informe-final', label: 'Informe final', icon: <FileText className="w-4 h-4" /> },
  ];

  return (
    <header className="no-print bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
      {/* Top Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-blue-700 via-sky-600 to-sky-400 flex items-center justify-center shadow-lg shadow-sky-500/20 flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-lg tracking-tight text-white truncate">
                  Sistema Inteligente de Análisis de la Demanda
                </span>
                <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-sky-950 text-sky-400 border border-sky-800 flex-shrink-0">
                  SENA Estadística & Mercados
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block truncate">
                Muestreo, tabulación estadística, segmentación, proyecciones e informe académico
              </p>
            </div>
          </div>

          {/* Quick Action Badges & Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {/* Sample Summary */}
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/80 text-xs">
              <span className="text-slate-300">Muestra:</span>
              <strong className="text-white font-mono tabular-nums">{totalRecords} reg.</strong>
            </div>

            {/* QR Share Button */}
            <button
              onClick={onOpenShareQR}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer whitespace-nowrap"
              title="Código QR y enlace para abrir en teléfono"
            >
              <QrCode className="w-3.5 h-3.5 text-emerald-100" />
              <span className="hidden sm:inline">Código QR</span>
            </button>

            {/* AI Assistant Button */}
            <button
              onClick={onOpenAI}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer whitespace-nowrap"
              title="Generar análisis inteligente con IA"
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-200" />
              <span className="hidden sm:inline">Análisis IA</span>
            </button>

            {/* Manual Button */}
            <button
              onClick={onOpenManual}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-white text-xs font-medium border border-slate-700 transition cursor-pointer whitespace-nowrap"
              title="Ver Manual de Usuario (Instructor, Aprendiz, Coordinador)"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden md:inline">Manual</span>
            </button>

            {/* Export Excel Button */}
            <button
              onClick={onExportExcel}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-medium border border-slate-700 transition cursor-pointer whitespace-nowrap"
              title="Descargar tabulaciones en Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden md:inline">Excel</span>
            </button>

            {/* Print / PDF Button */}
            <button
              onClick={() => {
                setActiveTab('informe-final');
                setTimeout(() => window.print(), 300);
              }}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium border border-slate-700 transition cursor-pointer"
              title="Imprimir o Guardar como PDF"
            >
              <Printer className="w-4 h-4 text-slate-300" />
            </button>

            {/* Reset data */}
            <button
              onClick={onResetData}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-slate-800 hover:bg-red-950/40 text-slate-400 hover:text-red-300 text-xs font-medium border border-slate-700 transition cursor-pointer"
              title="Recargar encuesta adjunta original"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="bg-slate-950/60 border-t border-slate-800 px-4 sm:px-6 lg:px-8 overflow-x-auto">
        <div className="max-w-7xl mx-auto flex space-x-1 py-1.5 min-w-max">
          {navItems.map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
