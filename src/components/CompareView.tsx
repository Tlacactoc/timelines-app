'use client';

import { useState, useRef } from 'react';
import { Timeline, TimelineEvent } from '@/types/database';

// ─── Palette ──────────────────────────────────────────────────────────────────

const PALETTE = [
  { bg: 'bg-blue-500',    dot: '#3b82f6', pill: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',    text: 'text-blue-600 dark:text-blue-400',    ring: 'ring-blue-400'    },
  { bg: 'bg-rose-500',    dot: '#f43f5e', pill: 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200',    text: 'text-rose-600 dark:text-rose-400',    ring: 'ring-rose-400'    },
  { bg: 'bg-amber-500',   dot: '#f59e0b', pill: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200', text: 'text-amber-600 dark:text-amber-400',  ring: 'ring-amber-400'   },
  { bg: 'bg-emerald-500', dot: '#10b981', pill: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200', text: 'text-emerald-600 dark:text-emerald-400', ring: 'ring-emerald-400' },
  { bg: 'bg-violet-500',  dot: '#8b5cf6', pill: 'bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200', text: 'text-violet-600 dark:text-violet-400', ring: 'ring-violet-400'  },
  { bg: 'bg-orange-500',  dot: '#f97316', pill: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200', text: 'text-orange-600 dark:text-orange-400', ring: 'ring-orange-400'  },
] as const;

type PaletteColor = typeof PALETTE[number];

// ─── Layout constants ─────────────────────────────────────────────────────────

const LANE_H   = 68;  // px — height of each swimlane
const AXIS_H   = 44;  // px — height of year axis
const PAD_X    = 32;  // px — left/right padding inside chart
const LABEL_W  = 160; // px — fixed width of label column

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatYear(y: number) {
  return y < 0 ? `${Math.abs(y)} a.C.` : String(y);
}

function generateTicks(min: number, max: number, pxPerYear: number): number[] {
  const minPxBetween = 64;
  const minYears = minPxBetween / Math.max(pxPerYear, 0.001);
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(minYears, 1))));
  const norm = minYears / mag;
  const interval = norm <= 1 ? mag : norm <= 2 ? 2 * mag : norm <= 5 ? 5 * mag : 10 * mag;
  const start = Math.ceil(min / interval) * interval;
  const ticks: number[] = [];
  for (let t = start; t <= max; t += interval) ticks.push(Math.round(t));
  return ticks;
}

function dotRadius(importance: number): number {
  // Returns a pixel diameter — 6 / 8 / 10 / 12 / 14
  return 6 + (Math.min(5, Math.max(1, importance)) - 1) * 2;
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface ActiveEvent {
  event: TimelineEvent;
  timelineTitle: string;
  color: PaletteColor;
}

// ─── Detail panel ─────────────────────────────────────────────────────────────

function EventDetail({ active, onClose }: { active: ActiveEvent; onClose: () => void }) {
  const { event, timelineTitle, color } = active;
  return (
    <div className="mt-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className={['mt-1 h-3 w-3 rounded-full shrink-0', color.bg].join(' ')} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold text-neutral-400 dark:text-neutral-500">
                {formatYear(event.year)}
              </span>
              <span className={['text-xs font-semibold', color.text].join(' ')}>
                {timelineTitle}
              </span>
              {event.category && (
                <span className="text-xs bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 px-2 py-0.5 rounded-full capitalize">
                  {event.category}
                </span>
              )}
            </div>
            <p className="mt-1 font-semibold text-sm text-neutral-900 dark:text-neutral-100 leading-snug">
              {event.title}
            </p>
            {event.description && (
              <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {event.description}
              </p>
            )}
            <div className="mt-2 flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className={['h-1.5 w-4 rounded-full transition-colors', i < event.importance ? color.bg : 'bg-neutral-200 dark:bg-neutral-700'].join(' ')} />
              ))}
              <span className="text-xs text-neutral-400 dark:text-neutral-500 ml-1">importancia</span>
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 shrink-0 transition-colors"
          aria-label="Cerrar"
        >
          <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>
    </div>
  );
}

// ─── Horizontal chart ─────────────────────────────────────────────────────────

interface ChartProps {
  selected: Timeline[];
  minYear: number;
  maxYear: number;
  pxPerYear: number;
  activeEvent: ActiveEvent | null;
  onEventClick: (e: TimelineEvent, t: Timeline, c: PaletteColor) => void;
}

function HorizontalChart({ selected, minYear, maxYear, pxPerYear, activeEvent, onEventClick }: ChartProps) {
  const range = Math.max(maxYear - minYear, 1);
  const chartInnerW = range * pxPerYear;
  const chartTotalW = chartInnerW + PAD_X * 2;
  const chartTotalH = selected.length * LANE_H + AXIS_H;

  // Convert year → pixel X (within scrollable chart area)
  function toX(year: number) {
    return PAD_X + (year - minYear) * pxPerYear;
  }

  const ticks = generateTicks(minYear, maxYear, pxPerYear);

  return (
    <div
      className="flex border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-900 overflow-hidden"
      style={{ minHeight: chartTotalH + 2 }}
    >
      {/* ── Fixed label column ── */}
      <div
        className="shrink-0 border-r border-neutral-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 z-10"
        style={{ width: LABEL_W }}
      >
        {selected.map((t, i) => {
          const color = PALETTE[i % PALETTE.length];
          return (
            <div
              key={t.id}
              className="flex items-center gap-2 px-3"
              style={{ height: LANE_H }}
            >
              <div className={['h-2.5 w-2.5 rounded-full shrink-0', color.bg].join(' ')} />
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 truncate leading-tight">
                {t.title}
              </span>
            </div>
          );
        })}
        {/* Axis row spacer */}
        <div style={{ height: AXIS_H }} className="flex items-start pt-3 px-3">
          <span className="text-xs text-neutral-400 dark:text-neutral-500 font-mono">años</span>
        </div>
      </div>

      {/* ── Scrollable chart area ── */}
      <div className="overflow-x-auto overflow-y-hidden flex-1 min-w-0 scrollbar-thin">
        <div
          className="relative"
          style={{ width: chartTotalW, height: chartTotalH }}
        >
          {/* Lane backgrounds and tracks */}
          {selected.map((timeline, ti) => {
            const color = PALETTE[ti % PALETTE.length];
            const events = [...(timeline.events ?? [])].sort((a, b) => a.year - b.year);
            const periodLeft = toX(timeline.period_start);
            const periodRight = toX(timeline.period_end);

            return (
              <div
                key={timeline.id}
                className={['absolute left-0 right-0', ti % 2 === 0 ? 'bg-neutral-50 dark:bg-neutral-900' : 'bg-white dark:bg-neutral-950'].join(' ')}
                style={{ top: ti * LANE_H, height: LANE_H }}
              >
                {/* Horizontal track line */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 h-px bg-neutral-200 dark:bg-neutral-700"
                  style={{ left: PAD_X, width: chartInnerW }}
                />

                {/* Period bar */}
                <div
                  className={['absolute top-1/2 -translate-y-1/2 h-2 rounded-full opacity-20', color.bg].join(' ')}
                  style={{
                    left: periodLeft,
                    width: Math.max(periodRight - periodLeft, 4),
                  }}
                />

                {/* Period start/end caps */}
                <div
                  className={['absolute top-1/2 -translate-y-1/2 w-px h-4 opacity-40', color.bg.replace('bg-', 'bg-')].join(' ')}
                  style={{ left: periodLeft, backgroundColor: color.dot }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-px h-4 opacity-40"
                  style={{ left: periodRight, backgroundColor: color.dot }}
                />

                {/* Event dots */}
                {events.map(event => {
                  const isActive = activeEvent?.event.id === event.id;
                  const r = dotRadius(event.importance);
                  const x = toX(event.year);

                  return (
                    <button
                      key={event.id}
                      onClick={() => onEventClick(event, timeline, color)}
                      title={`${formatYear(event.year)} · ${event.title}`}
                      className={[
                        'absolute top-1/2 rounded-full -translate-y-1/2 -translate-x-1/2',
                        'transition-all duration-150 hover:scale-150 focus:outline-none',
                        isActive ? 'scale-150 ring-2 ring-offset-1 ring-offset-neutral-50 dark:ring-offset-neutral-900' : '',
                        isActive ? color.ring : '',
                      ].join(' ')}
                      style={{
                        left: x,
                        width: r,
                        height: r,
                        backgroundColor: color.dot,
                      }}
                    />
                  );
                })}
              </div>
            );
          })}

          {/* ── Year axis ── */}
          <div
            className="absolute left-0 right-0 border-t border-neutral-200 dark:border-neutral-700"
            style={{ top: selected.length * LANE_H, height: AXIS_H }}
          >
            {ticks.map(tick => {
              const x = toX(tick);
              return (
                <div
                  key={tick}
                  className="absolute flex flex-col items-center"
                  style={{ left: x, transform: 'translateX(-50%)' }}
                >
                  <div className="w-px h-2.5 bg-neutral-300 dark:bg-neutral-600 mt-0.5" />
                  <span className="text-xs font-mono text-neutral-400 dark:text-neutral-500 whitespace-nowrap mt-1">
                    {formatYear(tick)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── CompareView ──────────────────────────────────────────────────────────────

export default function CompareView({ timelines }: { timelines: Timeline[] }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeEvent, setActiveEvent] = useState<ActiveEvent | null>(null);
  const [zoom, setZoom] = useState(1);

  function toggleTimeline(id: string) {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
    setActiveEvent(null);
  }

  function handleEventClick(event: TimelineEvent, timeline: Timeline, color: PaletteColor) {
    setActiveEvent(prev => prev?.event.id === event.id ? null : { event, timelineTitle: timeline.title, color });
  }

  const selected = selectedIds
    .map(id => timelines.find(t => t.id === id))
    .filter(Boolean) as Timeline[];

  // Global year range
  const allYears = selected.flatMap(t => [
    t.period_start,
    t.period_end,
    ...(t.events ?? []).map(e => e.year),
  ]);
  const minYear = allYears.length ? Math.min(...allYears) : 0;
  const maxYear = allYears.length ? Math.max(...allYears) : 100;
  const range   = Math.max(maxYear - minYear, 1);

  // pxPerYear: target ~900px for initial view, then apply zoom
  const basePxPerYear = 900 / range;
  const pxPerYear = Math.max(0.05, basePxPerYear * zoom);

  // Human-readable scale label
  const yearsPerPx = 1 / pxPerYear;
  const scaleLabel = yearsPerPx >= 1
    ? `1px = ${Math.round(yearsPerPx)} año${Math.round(yearsPerPx) !== 1 ? 's' : ''}`
    : `${Math.round(pxPerYear)}px = 1 año`;

  const ZOOM_STEPS = [0.25, 0.5, 1, 2, 4, 8];
  const zoomIdx = ZOOM_STEPS.indexOf(zoom);

  return (
    <div>
      {/* ── Selector ── */}
      <div className="grid gap-2 sm:grid-cols-2 mb-8">
        {timelines.map(t => {
          const idx = selectedIds.indexOf(t.id);
          const isSelected = idx !== -1;
          const color = PALETTE[idx % PALETTE.length];

          return (
            <button
              key={t.id}
              onClick={() => toggleTimeline(t.id)}
              className={[
                'flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all duration-150',
                isSelected
                  ? 'border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 shadow-sm'
                  : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/40 hover:bg-white dark:hover:bg-neutral-900 hover:border-neutral-300 dark:hover:border-neutral-700',
              ].join(' ')}
            >
              <span
                className={[
                  'h-5 w-5 rounded border-2 flex items-center justify-center shrink-0 transition-all',
                  isSelected ? 'border-transparent' : 'border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800',
                ].join(' ')}
                style={isSelected ? { backgroundColor: color.dot } : undefined}
              >
                {isSelected && (
                  <svg className="h-3 w-3 text-white" viewBox="0 0 10 10" fill="none">
                    <path d="M1.5 5l2.5 2.5 5-5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-sm text-neutral-900 dark:text-neutral-100 truncate">{t.title}</p>
                <p className="text-xs font-mono text-neutral-400 dark:text-neutral-500">
                  {formatYear(t.period_start)} → {formatYear(t.period_end)}
                </p>
              </div>
              {isSelected && (
                <span
                  className="text-xs font-bold px-1.5 py-0.5 rounded"
                  style={{ backgroundColor: color.dot + '22', color: color.dot }}
                >
                  {idx + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Prompt states ── */}
      {selected.length === 0 && (
        <div className="text-center py-20 text-neutral-400 dark:text-neutral-600">
          <p className="text-base font-medium">Selecciona 2 o más timelines</p>
          <p className="text-sm mt-1">para verlos en un eje temporal proporcional compartido</p>
        </div>
      )}
      {selected.length === 1 && (
        <div className="text-center py-14 text-neutral-400 dark:text-neutral-600">
          <p className="text-sm">Selecciona al menos un timeline más para comparar</p>
        </div>
      )}

      {/* ── Visualization ── */}
      {selected.length >= 2 && (
        <>
          {/* Toolbar */}
          <div className="flex items-center justify-between mb-3 gap-4 flex-wrap">
            {/* Legend */}
            <div className="flex flex-wrap gap-2">
              {selected.map((t, i) => {
                const color = PALETTE[i % PALETTE.length];
                return (
                  <span key={t.id} className={['flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full', color.pill].join(' ')}>
                    <span className={['h-2 w-2 rounded-full shrink-0', color.bg].join(' ')} />
                    {t.title}
                  </span>
                );
              })}
            </div>

            {/* Zoom controls + scale */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-mono text-neutral-400 dark:text-neutral-500 mr-1">
                {scaleLabel}
              </span>
              <button
                onClick={() => setZoom(ZOOM_STEPS[Math.max(0, zoomIdx - 1)])}
                disabled={zoomIdx <= 0}
                className="h-7 w-7 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 text-sm font-bold flex items-center justify-center hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                −
              </button>
              <span className="text-xs font-mono text-neutral-500 w-10 text-center">
                {zoom}×
              </span>
              <button
                onClick={() => setZoom(ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, zoomIdx + 1)])}
                disabled={zoomIdx >= ZOOM_STEPS.length - 1}
                className="h-7 w-7 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 text-sm font-bold flex items-center justify-center hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                +
              </button>
            </div>
          </div>

          {/* Chart */}
          <HorizontalChart
            selected={selected}
            minYear={minYear}
            maxYear={maxYear}
            pxPerYear={pxPerYear}
            activeEvent={activeEvent}
            onEventClick={handleEventClick}
          />

          {/* Detail panel */}
          {activeEvent && (
            <EventDetail active={activeEvent} onClose={() => setActiveEvent(null)} />
          )}
        </>
      )}
    </div>
  );
}
