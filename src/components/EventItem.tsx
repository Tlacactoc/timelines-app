import { TimelineEvent } from '@/types/timeline';

interface EventItemProps {
  event: TimelineEvent;
  isLast: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  political: 'bg-red-500',
  cultural: 'bg-purple-500',
  scientific: 'bg-green-500',
  military: 'bg-orange-500',
  economic: 'bg-yellow-500',
  religious: 'bg-indigo-500',
};

export default function EventItem({ event, isLast }: EventItemProps) {
  const dotColor = event.category
    ? (CATEGORY_COLORS[event.category] ?? 'bg-blue-500')
    : 'bg-blue-500';

  return (
    <div className="relative flex gap-6">
      {/* vertical line */}
      <div className="flex flex-col items-center">
        <div className={`mt-1 h-3 w-3 rounded-full ring-2 ring-white dark:ring-neutral-950 shrink-0 ${dotColor}`} />
        {!isLast && <div className="mt-1 w-px flex-1 bg-neutral-200 dark:bg-neutral-800" />}
      </div>

      <div className="pb-8 flex-1">
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="text-sm font-mono font-semibold text-neutral-500 dark:text-neutral-400">
            {event.year < 0 ? `${Math.abs(event.year)} a.C.` : event.year}
          </span>
          {event.date && (
            <span className="text-xs text-neutral-400 dark:text-neutral-500">{event.date}</span>
          )}
          {event.category && (
            <span className="text-xs bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 px-2 py-0.5 rounded-full capitalize">
              {event.category}
            </span>
          )}
        </div>
        <h3 className="mt-1 font-medium text-neutral-900 dark:text-neutral-100">{event.title}</h3>
        {event.description && (
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {event.description}
          </p>
        )}
      </div>
    </div>
  );
}
