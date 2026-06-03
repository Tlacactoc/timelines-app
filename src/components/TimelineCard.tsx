import Link from 'next/link';
import { Timeline } from '@/types/timeline';

interface TimelineCardProps {
  timeline: Timeline;
}

export default function TimelineCard({ timeline }: TimelineCardProps) {
  const span = timeline.period_end - timeline.period_start;

  return (
    <Link href={`/timelines/${timeline.id}`}>
      <article className="group bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 hover:shadow-lg hover:border-neutral-400 dark:hover:border-neutral-600 transition-all cursor-pointer">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
              {timeline.title}
            </h2>
            {timeline.description && (
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400 line-clamp-2">
                {timeline.description}
              </p>
            )}
          </div>
          <span className="shrink-0 text-xs font-medium bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-full">
            {span} años
          </span>
        </div>
        <div className="mt-4 flex items-center gap-1 text-sm text-neutral-400 dark:text-neutral-500">
          <time>{timeline.period_start < 0 ? `${Math.abs(timeline.period_start)} a.C.` : timeline.period_start}</time>
          <span className="mx-1">→</span>
          <time>{timeline.period_end < 0 ? `${Math.abs(timeline.period_end)} a.C.` : timeline.period_end}</time>
        </div>
      </article>
    </Link>
  );
}
