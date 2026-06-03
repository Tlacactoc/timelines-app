'use client';

import { useState } from 'react';
import { Timeline, TimelineEvent } from '@/types/timeline';

// ─── Category config ──────────────────────────────────────────────────────────

type CatStyle = {
  dot: string;
  borderL: string;
  borderR: string;
  badge: string;
  label: string;
};

const CATEGORIES: Record<string, CatStyle> = {
  political:  { dot: 'bg-red-500',     borderL: 'border-l-red-500',     borderR: 'border-r-red-500',     badge: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',             label: 'Político'    },
  cultural:   { dot: 'bg-violet-500',  borderL: 'border-l-violet-500',  borderR: 'border-r-violet-500',  badge: 'bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300', label: 'Cultural'    },
  scientific: { dot: 'bg-emerald-500', borderL: 'border-l-emerald-500', borderR: 'border-r-emerald-500', badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300', label: 'Científico' },
  military:   { dot: 'bg-orange-500',  borderL: 'border-l-orange-500',  borderR: 'border-r-orange-500',  badge: 'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300', label: 'Militar'     },
  economic:   { dot: 'bg-amber-500',   borderL: 'border-l-amber-500',   borderR: 'border-r-amber-500',   badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',     label: 'Económico'   },
  religious:  { dot: 'bg-indigo-500',  borderL: 'border-l-indigo-500',  borderR: 'border-r-indigo-500',  badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300', label: 'Religioso'   },
  social:     { dot: 'bg-pink-500',    borderL: 'border-l-pink-500',    borderR: 'border-r-pink-500',    badge: 'bg-pink-50 text-pink-700 dark:bg-pink-950 dark:text-pink-300',         label: 'Social'      },
  artistic:   { dot: 'bg-teal-500',    borderL: 'border-l-teal-500',    borderR: 'border-r-teal-500',    badge: 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300',         label: 'Artístico'   },
};

const DEFAULT_STYLE: CatStyle = {
  dot: 'bg-sky-500', borderL: 'border-l-sky-500', borderR: 'border-r-sky-500',
  badge: 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300', label: 'Evento',
};

function getCat(category?: string | null): CatStyle {
  return CATEGORIES[category ?? ''] ?? DEFAULT_STYLE;
}

function formatYear(y: number): string {
  return y < 0 ? `${Math.abs(y)} a.C.` : String(y);
}

// Dot size indexed by importance 1-5
const DOT_SIZE = ['h-3 w-3', 'h-3.5 w-3.5', 'h-4 w-4', 'h-5 w-5', 'h-6 w-6'];

// ─── EventCard ────────────────────────────────────────────────────────────────

function EventCard({
  event,
  align,
  expanded,
  onToggle,
}: {
  event: TimelineEvent;
  align: 'left' | 'right';
  expanded: boolean;
  onToggle: () => void;
}) {
  const cat = getCat(event.category);
  const isLeft = align === 'left';
  const borderSide = isLeft ? cat.borderR : cat.borderL;
  const borderWidth = isLeft ? 'border-r-4 border-l-0' : 'border-l-4 border-r-0';

  return (
    <button
      onClick={onToggle}
      className={[
        'w-full text-left bg-white dark:bg-neutral-900',
        'border border-neutral-200 dark:border-neutral-800 rounded-xl',
        'shadow-sm hover:shadow-md active:scale-[0.99]',
        'transition-all duration-200 cursor-pointer',
        borderWidth, borderSide,
        isLeft ? 'text-right' : 'text-left',
      ].join(' ')}
    >
      <div className={['p-4', isLeft ? 'pr-5' : 'pl-5'].join(' ')}>
        {/* Year + badge */}
        <div className={['flex items-center gap-2 mb-1', isLeft ? 'justify-end' : 'justify-start'].join(' ')}>
          <span className="font-mono text-xs font-semibold text-neutral-400 dark:text-neutral-500">
            {formatYear(event.year)}
          </span>
          {event.category && (
            <span className={['text-xs px-2 py-0.5 rounded-full font-medium', cat.badge].join(' ')}>
              {cat.label}
            </span>
          )}
        </div>

        {/* Title */}
        <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
          {event.title}
        </p>

        {/* Importance dots */}
        {event.importance > 1 && (
          <div className={['flex gap-0.5 mt-2', isLeft ? 'justify-end' : 'justify-start'].join(' ')}>
            {Array.from({ length: 5 }).map((_, i) => (
              <span
                key={i}
                className={[
                  'h-1.5 w-1.5 rounded-full',
                  i < event.importance ? cat.dot : 'bg-neutral-200 dark:bg-neutral-700',
                ].join(' ')}
              />
            ))}
          </div>
        )}

        {/* Description (expand on click) */}
        {event.description && (
          <div
            className={[
              'overflow-hidden transition-all duration-300 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed',
              expanded ? 'max-h-40 mt-2 opacity-100' : 'max-h-0 mt-0 opacity-0',
            ].join(' ')}
          >
            {event.description}
          </div>
        )}

        {/* Expand hint */}
        {event.description && !expanded && (
          <p className={['text-xs text-neutral-400 dark:text-neutral-600 mt-1.5', isLeft ? 'text-right' : 'text-left'].join(' ')}>
            {isLeft ? '← ver más' : 'ver más →'}
          </p>
        )}
      </div>
    </button>
  );
}

// ─── Spine node ───────────────────────────────────────────────────────────────

function SpineNode({ event }: { event: TimelineEvent }) {
  const cat = getCat(event.category);
  const importance = Math.max(1, Math.min(5, event.importance ?? 3));
  const dotSize = DOT_SIZE[importance - 1];

  return (
    <div className="flex flex-col items-center gap-1 pt-3.5 relative z-10">
      <div className={[dotSize, 'rounded-full shrink-0', cat.dot, 'ring-4 ring-neutral-50 dark:ring-neutral-950'].join(' ')} />
    </div>
  );
}

// ─── TimelineView ─────────────────────────────────────────────────────────────

export default function TimelineView({ timeline }: { timeline: Timeline }) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const events = [...(timeline.events ?? [])].sort((a, b) => a.year - b.year);

  function toggle(id: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const presentCategories = [
    ...new Set(events.map(e => e.category).filter(Boolean) as string[]),
  ];

  return (
    <div>
      {/* ── Header ── */}
      <header className="mb-10">
        <p className="text-xs font-mono font-bold tracking-widest uppercase text-neutral-400 dark:text-neutral-500 mb-2">
          {formatYear(timeline.period_start)} → {formatYear(timeline.period_end)}
        </p>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-100">
          {timeline.title}
        </h1>
        {timeline.description && (
          <p className="mt-3 text-neutral-500 dark:text-neutral-400 leading-relaxed max-w-xl text-sm">
            {timeline.description}
          </p>
        )}

        {/* Category legend */}
        {presentCategories.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {presentCategories.map(c => {
              const s = getCat(c);
              return (
                <span key={c} className={['flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium', s.badge].join(' ')}>
                  <span className={['h-2 w-2 rounded-full shrink-0', s.dot].join(' ')} />
                  {s.label}
                </span>
              );
            })}
          </div>
        )}
      </header>

      {/* ── Empty state ── */}
      {events.length === 0 && (
        <p className="text-sm text-neutral-400 dark:text-neutral-600">
          Aún no hay eventos en este timeline.
        </p>
      )}

      {/* ── Timeline visualization ── */}
      {events.length > 0 && (
        <div className="relative">
          {/* Spine */}
          <div className="absolute left-5 sm:left-1/2 top-0 bottom-0 w-px bg-neutral-200 dark:bg-neutral-700 -translate-x-1/2 pointer-events-none" />

          <div className="space-y-5">
            {events.map((event, i) => {
              const isLeft = i % 2 === 0;
              const isExp = expanded.has(event.id);

              return (
                <div key={event.id} className="relative">
                  {/* ── Mobile: spine left, card right ── */}
                  <div className="flex sm:hidden items-start gap-3">
                    <div className="shrink-0 w-10 flex justify-center">
                      <SpineNode event={event} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <EventCard event={event} align="right" expanded={isExp} onToggle={() => toggle(event.id)} />
                    </div>
                  </div>

                  {/* ── Desktop: alternating ── */}
                  <div className="hidden sm:grid grid-cols-[1fr_56px_1fr] items-start">
                    {/* Left slot */}
                    <div className="pr-2">
                      {isLeft && (
                        <EventCard event={event} align="left" expanded={isExp} onToggle={() => toggle(event.id)} />
                      )}
                    </div>

                    {/* Center node */}
                    <div className="flex justify-center">
                      <SpineNode event={event} />
                    </div>

                    {/* Right slot */}
                    <div className="pl-2">
                      {!isLeft && (
                        <EventCard event={event} align="right" expanded={isExp} onToggle={() => toggle(event.id)} />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
