import React, { useState, useEffect } from 'react';
import {
  X,
  QrCode,
  Copy,
  Check,
  ExternalLink,
  Download,
  Smartphone,
  Settings2,
  Share2,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { NavTab } from './Header';
import { SurveyDataset } from '../types/demand';
import { QRCodeDisplay, downloadQRPng, downloadQRSvg } from './QRCodeDisplay';
import {
  SHARE_DESTINATIONS,
  SHARED_APP_FALLBACK_URL,
  resolveMobileBaseUrl,
  buildShareUrl,
} from '../utils/shareLink';

interface ShareQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab: NavTab;
  dataset: SurveyDataset;
  isDefaultDataset: boolean;
}

export const ShareQRModal: React.FC<ShareQRModalProps> = ({
  isOpen,
  onClose,
  currentTab,
  dataset,
  isDefaultDataset,
}) => {
  const [targetTab, setTargetTab] = useState<NavTab>('inicio');
  const [baseUrl, setBaseUrl] = useState<string>(() => resolveMobileBaseUrl());
  const [showUrlSettings, setShowUrlSettings] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [snapshotId, setSnapshotId] = useState<string | null>(null);
  const [savingSnapshot, setSavingSnapshot] = useState<boolean>(false);
  const [snapshotError, setSnapshotError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (currentTab !== 'cargar-datos') {
        setTargetTab(currentTab);
      } else {
        setTargetTab('inicio');
      }
      setBaseUrl(resolveMobileBaseUrl());
      setSnapshotError(null);
    }
  }, [isOpen, currentTab]);

  // Reset snapshot id if dataset changes back to default
  useEffect(() => {
    if (isDefaultDataset) {
      setSnapshotId(null);
    }
  }, [isDefaultDataset, dataset.fileName, dataset.totalRecords]);

  if (!isOpen) return null;

  const finalUrl = buildShareUrl(baseUrl, targetTab, isDefaultDataset ? null : snapshotId);
  const currentDestination =
    SHARE_DESTINATIONS.find(d => d.id === targetTab) || SHARE_DESTINATIONS[0];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(finalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback selection copy
      const input = document.createElement('input');
      input.value = finalUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleCreateSnapshotLink = async () => {
    setSavingSnapshot(true);
    setSnapshotError(null);
    try {
      const res = await fetch('/api/share-snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: dataset.fileName,
          rawRows: dataset.rawRows,
        }),
      });
      const data = await res.json();
      if (data.success && data.id) {
        setSnapshotId(data.id);
      } else {
        setSnapshotError(data.error || 'No se pudo generar el enlace con los datos cargados.');
      }
    } catch {
      setSnapshotError('No se pudo conectar con el servidor para guardar la muestra actual.');
    } finally {
      setSavingSnapshot(false);
    }
  };

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : SHARED_APP_FALLBACK_URL;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-blue-600 flex items-center justify-center shadow">
              <QrCode className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                Acceso Móvil: Código QR y Enlace Compartible
              </h3>
              <p className="text-xs text-slate-300">
                Apunta la cámara de tu teléfono para abrir las tabulaciones, gráficas y análisis
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            aria-label="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Left: Scannable QR Card */}
            <div className="md:col-span-5 flex flex-col items-center bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-100 text-blue-900 text-[11px] font-semibold">
                <Smartphone className="w-3.5 h-3.5 text-blue-700" />
                <span>Escanea con la cámara del móvil</span>
              </div>

              <QRCodeDisplay
                value={finalUrl}
                size={220}
                alt={`Código QR para ${currentDestination.label}`}
              />

              <div className="text-center space-y-1">
                <div className="text-xs font-bold text-slate-900">
                  {currentDestination.shortLabel}
                </div>
                <p className="text-[11px] text-slate-500">
                  Muestra: {dataset.totalRecords} participantes
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 w-full pt-1">
                <button
                  onClick={() => downloadQRPng(finalUrl, `qr-${targetTab}.png`)}
                  className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-sky-400" />
                  <span>PNG</span>
                </button>
                <button
                  onClick={() => downloadQRSvg(finalUrl, `qr-${targetTab}.svg`)}
                  className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  <span>SVG</span>
                </button>
              </div>
            </div>

            {/* Right: Destination Selector & Share Link */}
            <div className="md:col-span-7 space-y-5">
              {/* Step 1: Select Destination */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  1. ¿Qué sección deseas abrir al escanear?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {SHARE_DESTINATIONS.map(dest => {
                    const active = targetTab === dest.id;
                    return (
                      <button
                        key={dest.id}
                        onClick={() => setTargetTab(dest.id)}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                          active
                            ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                            : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-slate-800'
                        }`}
                      >
                        <div className="text-xs font-bold truncate">{dest.shortLabel}</div>
                        <div
                          className={`text-[10px] mt-0.5 line-clamp-1 ${
                            active ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          {dest.id === 'inicio' ? 'Panel + todas las vistas' : `Abre en ${dest.shortLabel}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  {currentDestination.description}
                </p>
              </div>

              {/* Optional Custom Dataset Snapshot Notice */}
              {!isDefaultDataset && (
                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sky-950">
                      Archivo personalizado detectado ({dataset.fileName})
                    </span>
                    {snapshotId && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-[10px]">
                        <CheckCircle2 className="w-3 h-3" /> Incluido en el QR
                      </span>
                    )}
                  </div>
                  <p className="text-sky-900/90 leading-relaxed">
                    Para que tu teléfono abra los datos de este archivo subido en lugar de la encuesta base, genera un identificador temporal para el enlace:
                  </p>
                  {snapshotError && (
                    <div className="flex items-center gap-1.5 text-red-700 font-medium">
                      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{snapshotError}</span>
                    </div>
                  )}
                  <button
                    onClick={handleCreateSnapshotLink}
                    disabled={savingSnapshot}
                    className="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 disabled:opacity-60 text-white font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    {savingSnapshot ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {snapshotId
                        ? 'Actualizar enlace con datos actuales'
                        : 'Incluir encuesta cargada en el enlace'}
                    </span>
                  </button>
                </div>
              )}

              {/* Step 2: Direct Link Box */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    2. Enlace directo para compartir
                  </label>
                  <button
                    onClick={() => setShowUrlSettings(prev => !prev)}
                    className="text-[11px] font-medium text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Settings2 className="w-3 h-3" />
                    <span>{showUrlSettings ? 'Ocultar URL base' : 'Cambiar URL base'}</span>
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 space-y-2.5">
                  <a
                    href={finalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-xs font-mono text-blue-800 hover:text-blue-600 underline break-all"
                  >
                    {finalUrl}
                  </a>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handleCopyLink}
                      className="flex-1 min-w-[140px] px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-200" />
                          <span>¡Enlace copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Copiar enlace</span>
                        </>
                      )}
                    </button>

                    <a
                      href={finalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-slate-600" />
                      <span>Abrir enlace</span>
                    </a>
                  </div>
                </div>

                {/* Collapsible URL base configuration */}
                {showUrlSettings && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <label className="font-semibold text-slate-700 block">
                      URL base del servidor (editable si publicas en otro dominio):
                    </label>
                    <input
                      type="url"
                      value={baseUrl}
                      onChange={e => setBaseUrl(e.target.value)}
                      placeholder={SHARED_APP_FALLBACK_URL}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setBaseUrl(SHARED_APP_FALLBACK_URL)}
                        className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-100 text-[11px] font-medium text-slate-700 cursor-pointer"
                      >
                        Usar URL Compartida (Recomendada)
                      </button>
                      <button
                        type="button"
                        onClick={() => setBaseUrl(currentOrigin)}
                        className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-100 text-[11px] font-medium text-slate-700 cursor-pointer"
                      >
                        Usar URL actual del navegador
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-100 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-slate-600">
          <span>
            Compatible con cámara nativa de iOS, Android y Google Lens · Sin apps adicionales.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
