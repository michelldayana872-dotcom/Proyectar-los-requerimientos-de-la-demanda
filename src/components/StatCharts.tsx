import React, { useState } from 'react';
import { TableRow } from '../types/demand';

const PALETTE = [
  '#1e3a8a', // Dark Navy
  '#0284c7', // Sky Blue
  '#0ea5e9', // Deep Sky
  '#38bdf8', // Light Cyan
  '#4f46e5', // Indigo
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#64748b', // Slate
];

interface BarChartProps {
  data: TableRow[];
  horizontal?: boolean;
  valueSuffix?: string;
  colorTheme?: 'blue' | 'indigo' | 'emerald';
}

export const SimpleBarChart: React.FC<BarChartProps> = ({
  data,
  horizontal = false,
  valueSuffix = '%',
  colorTheme = 'blue',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(...data.map(d => d.percentage), 1);

  const getThemeClasses = (idx: number, isHovered: boolean) => {
    const isTop = idx === 0;
    if (colorTheme === 'blue') {
      return isHovered
        ? 'bg-sky-500 shadow-md'
        : isTop
        ? 'bg-blue-700'
        : 'bg-blue-500/85';
    }
    if (colorTheme === 'emerald') {
      return isHovered ? 'bg-emerald-400' : 'bg-emerald-600';
    }
    return isHovered ? 'bg-indigo-400' : 'bg-indigo-600';
  };

  if (data.length === 0) {
    return (
      <div className="text-xs text-slate-400 text-center py-8">
        No hay datos disponibles para graficar.
      </div>
    );
  }

  if (horizontal) {
    return (
      <div className="space-y-3 w-full">
        {data.map((item, idx) => {
          const widthPct = Math.max(4, (item.percentage / maxVal) * 100);
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={idx}
              className="space-y-1 group cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => setHoveredIdx(hoveredIdx === idx ? null : idx)}
            >
              <div className="flex justify-between items-center text-xs sm:text-sm">
                <span className="font-medium text-slate-700 truncate max-w-[68%]" title={item.category}>
                  {item.category}
                </span>
                <span className="font-semibold text-slate-900 font-mono tabular-nums">
                  {item.percentage}
                  {valueSuffix}{' '}
                  <span className="text-slate-500 font-normal">({item.count} resp.)</span>
                </span>
              </div>
              <div className="h-6 w-full bg-slate-100 rounded-lg overflow-hidden flex items-center p-0.5">
                <div
                  className={`h-full rounded-md transition-all duration-300 flex items-center justify-end pr-2 text-[10px] text-white font-medium ${getThemeClasses(
                    idx,
                    isHovered
                  )}`}
                  style={{ width: `${widthPct}%` }}
                >
                  {widthPct > 22 && `${item.percentage}%`}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Vertical Bar Chart
  return (
    <div className="w-full">
      <div className="h-64 flex items-end gap-2 sm:gap-4 pt-6 pb-2 px-2 border-b border-slate-200">
        {data.map((item, idx) => {
          const heightPct = Math.max(6, (item.percentage / maxVal) * 90);
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={idx}
              className="flex-1 flex flex-col items-center h-full justify-end group relative cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => setHoveredIdx(hoveredIdx === idx ? null : idx)}
            >
              <div
                className={`absolute -top-10 bg-slate-900 text-white text-[11px] py-1 px-2 rounded pointer-events-none whitespace-nowrap transition-opacity duration-200 z-10 shadow-lg ${
                  isHovered ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div className="font-semibold max-w-[200px] truncate">{item.category}</div>
                <div className="font-mono tabular-nums">
                  {item.percentage}% ({item.count} respuestas)
                </div>
              </div>

              <div className="text-[11px] font-mono tabular-nums font-semibold text-slate-700 mb-1">
                {item.percentage}%
              </div>
              <div
                className={`w-full max-w-[48px] rounded-t-md transition-all duration-300 ${getThemeClasses(
                  idx,
                  isHovered
                )}`}
                style={{ height: `${heightPct}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-2 sm:gap-4 px-2 pt-2">
        {data.map((item, idx) => (
          <div
            key={idx}
            className="flex-1 text-center text-[10px] sm:text-xs font-medium text-slate-600 truncate"
            title={item.category}
          >
            {item.category.length > 15 ? item.category.substring(0, 13) + '..' : item.category}
          </div>
        ))}
      </div>
    </div>
  );
};

interface CircularChartProps {
  data: TableRow[];
  size?: number;
  variant?: 'doughnut' | 'pie';
}

export const SimpleDoughnutChart: React.FC<CircularChartProps> = ({
  data,
  size = 200,
  variant = 'doughnut',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = data.reduce((sum, item) => sum + item.count, 0);

  if (data.length === 0 || total === 0) {
    return (
      <div className="text-xs text-slate-400 text-center py-8">
        No hay datos disponibles para graficar.
      </div>
    );
  }

  let cumulativeAngle = 0;
  const radius = size / 2 - 12;
  const innerRadius = variant === 'pie' ? 0 : radius * 0.56;
  const center = size / 2;

  const slices = data.map((item, idx) => {
    const sliceAngle = total > 0 ? (item.count / total) * 360 : 0;
    const safeAngle = sliceAngle >= 359.99 ? 359.99 : sliceAngle;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + safeAngle;
    cumulativeAngle += sliceAngle;

    const startRad = ((startAngle - 90) * Math.PI) / 180;
    const endRad = ((endAngle - 90) * Math.PI) / 180;

    const x1 = center + radius * Math.cos(startRad);
    const y1 = center + radius * Math.sin(startRad);
    const x2 = center + radius * Math.cos(endRad);
    const y2 = center + radius * Math.sin(endRad);

    const largeArcFlag = safeAngle > 180 ? 1 : 0;

    let pathData = '';
    if (innerRadius === 0) {
      pathData = `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
    } else {
      const x3 = center + innerRadius * Math.cos(endRad);
      const y3 = center + innerRadius * Math.sin(endRad);
      const x4 = center + innerRadius * Math.cos(startRad);
      const y4 = center + innerRadius * Math.sin(startRad);
      pathData = `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x4} ${y4} Z`;
    }

    return {
      ...item,
      color: PALETTE[idx % PALETTE.length],
      pathData,
      idx,
    };
  });

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-6 w-full">
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {slices.map(slice => {
            const isHovered = hoveredIdx === slice.idx;
            return (
              <path
                key={slice.idx}
                d={slice.pathData}
                fill={slice.color}
                stroke="#ffffff"
                strokeWidth="1.5"
                className="transition-opacity duration-200 cursor-pointer"
                opacity={hoveredIdx !== null && !isHovered ? 0.55 : 1}
                onMouseEnter={() => setHoveredIdx(slice.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx(hoveredIdx === slice.idx ? null : slice.idx)}
              />
            );
          })}
        </svg>

        {variant === 'doughnut' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
            {hoveredIdx !== null ? (
              <>
                <span className="text-xl font-bold text-slate-900 font-mono tabular-nums">
                  {data[hoveredIdx].percentage}%
                </span>
                <span className="text-[10px] text-slate-500 font-medium px-2 truncate max-w-[110px]">
                  {data[hoveredIdx].category}
                </span>
              </>
            ) : (
              <>
                <span className="text-lg font-bold text-slate-800 font-mono tabular-nums">
                  {total}
                </span>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider">Menciones</span>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 space-y-2 min-w-0 w-full">
        {slices.map((slice, idx) => (
          <div
            key={idx}
            className={`flex items-center justify-between p-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
              hoveredIdx === idx ? 'bg-slate-100 font-semibold' : 'hover:bg-slate-50'
            }`}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            onClick={() => setHoveredIdx(hoveredIdx === idx ? null : idx)}
          >
            <div className="flex items-center gap-2 truncate pr-2">
              <span
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: slice.color }}
              />
              <span className="text-slate-700 truncate" title={slice.category}>
                {slice.category}
              </span>
            </div>
            <div className="font-mono tabular-nums text-slate-900 flex-shrink-0">
              {slice.percentage}% <span className="text-slate-400">({slice.count})</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SimplePieChart: React.FC<{ data: TableRow[]; size?: number }> = ({
  data,
  size = 210,
}) => <SimpleDoughnutChart data={data} size={size} variant="pie" />;

/**
 * Multi-series Line Chart for Trends, Moving Averages, Least Squares, and Projections
 */
export interface LineSeries {
  name: string;
  color: string;
  dashed?: boolean;
  values: Array<number | null>;
}

interface SimpleLineChartProps {
  labels: string[];
  series: LineSeries[];
  height?: number;
  yAxisLabel?: string;
}

export const SimpleLineChart: React.FC<SimpleLineChartProps> = ({
  labels,
  series,
  height = 240,
  yAxisLabel = '',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const allValues = series
    .flatMap(s => s.values)
    .filter((v): v is number => v !== null && Number.isFinite(v));

  if (labels.length === 0 || allValues.length === 0) {
    return (
      <div className="text-xs text-slate-400 text-center py-8">
        No hay suficientes puntos numéricos para trazar el gráfico de líneas.
      </div>
    );
  }

  const width = 680;
  const padLeft = 56;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const minVal = rawMin === rawMax ? Math.max(0, rawMin - 5) : Math.max(0, rawMin - (rawMax - rawMin) * 0.12);
  const maxVal = rawMin === rawMax ? rawMax + 5 : rawMax + (rawMax - rawMin) * 0.12;
  const range = maxVal - minVal || 1;

  const getX = (i: number) =>
    labels.length === 1 ? padLeft + plotW / 2 : padLeft + (i / (labels.length - 1)) * plotW;
  const getY = (val: number) => padTop + plotH - ((val - minVal) / range) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(frac => minVal + frac * range);

  return (
    <div className="w-full space-y-3">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[460px] h-auto select-none"
        >
          {/* Horizontal grid & Y axis ticks */}
          {yTicks.map((tick, idx) => {
            const y = getY(tick);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  {tick >= 1000 ? Math.round(tick).toLocaleString() : tick.toFixed(1)}
                </text>
              </g>
            );
          })}

          {yAxisLabel && (
            <text
              x={14}
              y={padTop + plotH / 2}
              transform={`rotate(-90 14 ${padTop + plotH / 2})`}
              textAnchor="middle"
              className="fill-slate-500 text-[10px] font-semibold"
            >
              {yAxisLabel}
            </text>
          )}

          {/* Hover vertical guide */}
          {hoverIdx !== null && (
            <line
              x1={getX(hoverIdx)}
              y1={padTop}
              x2={getX(hoverIdx)}
              y2={padTop + plotH}
              stroke="#94a3b8"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          )}

          {/* Lines */}
          {series.map((s, sIdx) => {
            const segments: string[] = [];
            let currentSeg = '';
            s.values.forEach((v, i) => {
              if (v === null || !Number.isFinite(v)) {
                if (currentSeg) {
                  segments.push(currentSeg);
                  currentSeg = '';
                }
                return;
              }
              const x = getX(i);
              const y = getY(v);
              currentSeg += currentSeg ? ` L ${x} ${y}` : `M ${x} ${y}`;
            });
            if (currentSeg) segments.push(currentSeg);

            return (
              <g key={sIdx}>
                {segments.map((d, segIdx) => (
                  <path
                    key={segIdx}
                    d={d}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={s.dashed ? 2 : 2.5}
                    strokeDasharray={s.dashed ? '6 4' : undefined}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
                {s.values.map((v, i) => {
                  if (v === null || !Number.isFinite(v)) return null;
                  const cx = getX(i);
                  const cy = getY(v);
                  const isHov = hoverIdx === i;
                  return (
                    <circle
                      key={i}
                      cx={cx}
                      cy={cy}
                      r={isHov ? 5.5 : 3.5}
                      fill="#ffffff"
                      stroke={s.color}
                      strokeWidth="2.5"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoverIdx(i)}
                      onMouseLeave={() => setHoverIdx(null)}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* X labels */}
          {labels.map((lbl, i) => {
            const x = getX(i);
            return (
              <g
                key={i}
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              >
                <text
                  x={x}
                  y={height - 14}
                  textAnchor="middle"
                  className={`text-[10px] font-medium ${
                    hoverIdx === i ? 'fill-blue-700 font-bold' : 'fill-slate-600'
                  }`}
                >
                  {lbl.length > 12 ? lbl.substring(0, 11) + '..' : lbl}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend + Hover Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          {series.map((s, idx) => (
            <div key={idx} className="flex items-center gap-1.5 text-slate-700">
              <span
                className="w-4 h-0.5 inline-block"
                style={{
                  backgroundColor: s.color,
                  borderTop: s.dashed ? `2px dashed ${s.color}` : undefined,
                }}
              />
              <span className="font-medium">{s.name}</span>
            </div>
          ))}
        </div>

        {hoverIdx !== null && (
          <div className="px-2.5 py-1 rounded bg-slate-900 text-white font-mono text-[11px] flex items-center gap-3">
            <span className="font-bold text-sky-300">{labels[hoverIdx]}:</span>
            {series.map((s, idx) => {
              const val = s.values[hoverIdx];
              if (val === null || val === undefined) return null;
              return (
                <span key={idx}>
                  {s.name.split(' ')[0]}: <strong>{val.toLocaleString()}</strong>
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Grouped Comparative Bar Chart (e.g. comparing scenarios, segments, or demand vs supply)
 */
export interface ComparativeGroup {
  label: string;
  bars: Array<{ name: string; value: number; color: string }>;
}

export const ComparativeBarChart: React.FC<{ groups: ComparativeGroup[]; valueSuffix?: string }> = ({
  groups,
  valueSuffix = '',
}) => {
  const maxVal = Math.max(
    ...groups.flatMap(g => g.bars.map(b => b.value)),
    1
  );

  if (groups.length === 0) return null;

  const seriesNames = groups[0]?.bars.map(b => ({ name: b.name, color: b.color })) || [];

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs">
        {seriesNames.map((s, i) => (
          <div key={i} className="flex items-center gap-1.5 text-slate-700 font-medium">
            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: s.color }} />
            <span>{s.name}</span>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {groups.map((g, gIdx) => (
          <div key={gIdx} className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-800">{g.label}</div>
            <div className="space-y-1">
              {g.bars.map((b, bIdx) => {
                const widthPct = Math.max(3, (b.value / maxVal) * 100);
                return (
                  <div key={bIdx} className="flex items-center gap-2 text-[11px]">
                    <span className="w-28 text-slate-500 truncate">{b.name}</span>
                    <div className="flex-1 h-4 bg-slate-100 rounded overflow-hidden">
                      <div
                        className="h-full rounded transition-all duration-300"
                        style={{ width: `${widthPct}%`, backgroundColor: b.color }}
                      />
                    </div>
                    <span className="w-20 text-right font-mono tabular-nums font-semibold text-slate-800">
                      {b.value.toLocaleString()}
                      {valueSuffix}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
