import React, { useState } from 'react';
import {
  X,
  BookOpen,
  GraduationCap,
  UserCheck,
  Briefcase,
  Layers,
  Video,
} from 'lucide-react';

interface ManualModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ManualModal: React.FC<ManualModalProps> = ({ isOpen, onClose }) => {
  const [activeRole, setActiveRole] = useState<'instructor' | 'aprendiz' | 'coordinador' | 'video' | 'todos'>('todos');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-sky-500 flex items-center justify-center shadow">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">
                  Manual de Usuario y Guía Pedagógica SENA
                </h3>
                <span className="text-[10px] font-mono bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded">
                  /manual.md en raíz
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Guía para Instructor, Aprendiz, Coordinador y Guion de Video AP01_EV07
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

        {/* Role Selector Tabs */}
        <div className="bg-slate-100 p-2 border-b border-slate-200 flex flex-wrap gap-1.5 sm:gap-2">
          <button
            onClick={() => setActiveRole('todos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeRole === 'todos'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Visión General</span>
          </button>

          <button
            onClick={() => setActiveRole('instructor')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeRole === 'instructor'
                ? 'bg-blue-700 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-200'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 text-blue-500" />
            <span>Rol: Instructor</span>
          </button>

          <button
            onClick={() => setActiveRole('aprendiz')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeRole === 'aprendiz'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-200'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Rol: Aprendiz</span>
          </button>

          <button
            onClick={() => setActiveRole('coordinador')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeRole === 'coordinador'
                ? 'bg-indigo-700 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-indigo-500" />
            <span>Rol: Coordinador Académico</span>
          </button>

          <button
            onClick={() => setActiveRole('video')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeRole === 'video'
                ? 'bg-amber-700 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Video className="w-3.5 h-3.5 text-amber-600" />
            <span>Guion de Video (AP01_EV07)</span>
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs sm:text-sm text-slate-800 leading-relaxed">
          {activeRole === 'video' && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-amber-950 text-sm">
                  <Video className="w-5 h-5 text-amber-700" />
                  <span>GUION DE VIDEO SUSTENTACIÓN (AP01_EV07 · archivo /guion_video_AP01_EV07.md)</span>
                </div>
                <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-amber-300 text-amber-900">
                  5 – 7 min
                </span>
              </div>
              <ol className="list-decimal list-inside space-y-2 text-slate-800">
                <li><strong>Inicio (0:00-0:50):</strong> Presentar el proyecto, su objetivo y la muestra unificada de N=28 participantes reales (±18.5% margen de error).</li>
                <li><strong>Cargar datos (0:50-1:40):</strong> Mostrar auditoría de limpieza (28 válidas, 0 vacías/duplicadas), preguntas abiertas vs. cerradas y recálculo en vivo con CSV/Excel.</li>
                <li><strong>Tabulación y Gráficos (1:40-2:45):</strong> Explicar P1 de selección múltiple (ChatGPT 19/28 = 67.9%, Gemini 17/28 = 60.7%; personas vs. 73 menciones; "Todas"/"Solo esas" separadas) y P2 (27 en escala + 1 atípica = 28).</li>
                <li><strong>Embudo, Índice Sintético y Fricción (2:45-4:00):</strong> Mostrar en Inicio el embudo (28/28, 96.4% uso activo, 35.7% diario, 32.1% impacto severo), NDS (55.4/100) y fricción ética (78.6%).</li>
                <li><strong>Muestreo, Estadística, Segmentación y Demanda (4:00-5:00):</strong> Recorrer fórmulas SENA y demanda per cápita D = P × C diferenciando observado vs. estimado.</li>
                <li><strong>TAM/SAM/SOM y Conclusiones (5:00-6:15):</strong> Explicar el margen de error ±18.5% de n=28, exportar el informe de 14 secciones y cerrar sin generalizaciones absolutas.</li>
              </ol>
            </div>
          )}
          {(activeRole === 'todos' || activeRole === 'instructor') && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-blue-900 text-sm">
                  <GraduationCap className="w-5 h-5 text-blue-700" />
                  <span>GUÍA PARA EL ROL DE INSTRUCTOR (Facilitador Metodológico)</span>
                </div>
                <p className="text-slate-700 text-xs text-justify">
                  El instructor lidera el rigor estadístico, la limpieza de datos, el cálculo muestral, la interpretación de regresión y la validación de proyecciones de mercado en el marco de la formación SENA.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 text-xs">
                  <div className="p-2.5 bg-white rounded-lg border border-blue-100 space-y-1">
                    <strong className="text-blue-900 block font-semibold">1. Limpieza y Calidad (Cargar datos):</strong>
                    Verificar la detección automática de filas vacías, duplicadas, celdas faltantes, respuestas atípicas y la clasificación de preguntas abiertas vs. cerradas.
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-blue-100 space-y-1">
                    <strong className="text-blue-900 block font-semibold">2. Muestreo y Tabulación Matemática:</strong>
                    Enseñar población finita, infinita y muestreo estratificado en <strong>Muestreo</strong>, y validar ∑fi = N, ∑hi = 1.0000, ∑% = 100%, Fi y %acum en <strong>Tabulación</strong>.
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-blue-100 space-y-1">
                    <strong className="text-blue-900 block font-semibold">3. Métodos Estadísticos y Correlación:</strong>
                    Explicar promedios, promedios móviles (k períodos), mínimos cuadrados (Y = a + bX) y Pearson (r), diferenciando correlación de causalidad.
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-blue-100 space-y-1">
                    <strong className="text-blue-900 block font-semibold">4. Evaluación del Informe de 14 Secciones:</strong>
                    Revisar en <strong>Informe final</strong> la distinción entre respuestas observadas y proyecciones estimadas, junto con las fórmulas sustituidas.
                  </div>
                </div>
              </div>
            </div>
          )}

          {(activeRole === 'todos' || activeRole === 'aprendiz') && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-emerald-900 text-sm">
                  <UserCheck className="w-5 h-5 text-emerald-700" />
                  <span>GUÍA PARA EL ROL DE APRENDIZ (Investigador de Mercado)</span>
                </div>
                <p className="text-slate-700 text-xs text-justify">
                  El aprendiz procesa encuestas reales de Google Forms o Excel (como la base de 28 registros incluida), calcula su tamaño de muestra, segmenta el mercado, estima la demanda y genera el informe completo.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 text-xs">
                  <div className="p-2.5 bg-white rounded-lg border border-emerald-100 space-y-1">
                    <strong className="text-emerald-900 block font-semibold">1. Cálculo del Tamaño de Muestra:</strong>
                    Ingresar N, nivel de confianza (Z), error (e), p, q y estratos en <strong>Muestreo</strong> para ver fórmula, sustitución y resultado paso a paso.
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-emerald-100 space-y-1">
                    <strong className="text-emerald-900 block font-semibold">2. Tablas, Gráficos y Segmentación:</strong>
                    Consultar frecuencias acumuladas y clústeres temáticos reales en <strong>Tabulación</strong>, criterios en <strong>Segmentación</strong> y gráficos sincronizados en <strong>Gráficos</strong>.
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-emerald-100 space-y-1">
                    <strong className="text-emerald-900 block font-semibold">3. Demanda y Proyecciones Reales:</strong>
                    Calcular demanda per cápita (D = P × C) y demanda insatisfecha en <strong>Análisis de demanda</strong>, y usar tasa fija, variable o series históricas en <strong>Proyecciones</strong>.
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-emerald-100 space-y-1">
                    <strong className="text-emerald-900 block font-semibold">4. Entrega Académica Completa:</strong>
                    Exportar desde <strong>Informe final</strong> en Word (.doc), PDF/Impresión, Markdown o libro Excel (.xlsx) con las 14 secciones requeridas.
                  </div>
                </div>
              </div>
            </div>
          )}

          {(activeRole === 'todos' || activeRole === 'coordinador') && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-indigo-900 text-sm">
                  <Briefcase className="w-5 h-5 text-indigo-700" />
                  <span>GUÍA PARA EL ROL DE COORDINADOR ACADÉMICO (Supervisión Estratégica)</span>
                </div>
                <p className="text-slate-700 text-xs text-justify">
                  El coordinador audita indicadores institucionales, evalúa brechas entre oferta disponible y demanda potencial, y verifica que los proyectos formativos cumplan rigor estadístico y ético.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 text-xs">
                  <div className="p-2.5 bg-white rounded-lg border border-indigo-100 space-y-1">
                    <strong className="text-indigo-900 block font-semibold">1. Indicadores Dinámicos y Adopción:</strong>
                    Supervisar en <strong>Inicio</strong> el porcentaje real de conocimiento/uso, uso frecuente, necesidad y fricción ética recalculados sobre la muestra activa.
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-indigo-100 space-y-1">
                    <strong className="text-indigo-900 block font-semibold">2. Cobertura y Demanda Insatisfecha:</strong>
                    Contrastes de oferta vs. demanda potencial en <strong>Análisis de demanda</strong> para planificar infraestructura, capacitaciones y políticas éticas.
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-indigo-100 space-y-1">
                    <strong className="text-indigo-900 block font-semibold">3. Transparencia en Segmentación y Series:</strong>
                    Verificar que el sistema declare honestamente cuando una variable demográfica o serie histórica no fue recolectada en la encuesta.
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-indigo-100 space-y-1">
                    <strong className="text-indigo-900 block font-semibold">4. Repositorio y Acceso Móvil QR:</strong>
                    Usar el botón <strong>Excel</strong> o <strong>Código QR</strong> para auditar y compartir resultados directamente en comités académicos.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modules summary */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">
              Estructura de los 10 Módulos del Sistema:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
              <div><strong>1. Inicio:</strong> KPIs dinámicos, embudo de demanda y QR móvil.</div>
              <div><strong>2. Cargar datos:</strong> Importación CSV/Excel, limpieza y tipos de pregunta.</div>
              <div><strong>3. Muestreo:</strong> Fórmulas finita, infinita y estratificada paso a paso.</div>
              <div><strong>4. Tabulación:</strong> Tablas con fi, hi, %, Fi, %acum y clústeres reales.</div>
              <div><strong>5. Estadística:</strong> Promedios, promedio móvil, mínimos cuadrados y Pearson.</div>
              <div><strong>6. Segmentación:</strong> Variables reales disponibles y cruce frecuencia × necesidad.</div>
              <div><strong>7. Gráficos:</strong> Barras, circular, dona, líneas, comparativo y tendencia.</div>
              <div><strong>8. Análisis de demanda:</strong> Demanda per cápita D=P×C, oferta y FODA dinámico.</div>
              <div><strong>9. Proyecciones:</strong> Tasa fija, tasas variables, series y taxonomía.</div>
              <div><strong>10. Informe final:</strong> Documento académico de 14 secciones + Word/PDF/Excel.</div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500">
          <span>Ubicación física: <code>/manual</code> y <code>/manual.md</code> en el directorio raíz.</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium cursor-pointer"
          >
            Entendido / Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
