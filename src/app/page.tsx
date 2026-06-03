import { createClient } from '@/lib/supabase/server';
import TimelineCard from '@/components/TimelineCard';
import { Timeline } from '@/types/timeline';

export default async function HomePage() {
  const supabase = await createClient();

  const { data: timelines, error } = await supabase
    .from('timelines')
    .select('*')
    .order('period_start', { ascending: true });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
          Timelines Históricos
        </h1>
        <p className="mt-1 text-neutral-500 dark:text-neutral-400 text-sm">
          Explora períodos y eventos de la historia.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg px-4 py-3 text-sm mb-6">
          Error al cargar los timelines: {error.message}
        </div>
      )}

      {!timelines || timelines.length === 0 ? (
        <div className="text-center py-20 text-neutral-400 dark:text-neutral-600">
          <p className="text-lg">No hay timelines aún.</p>
          <p className="text-sm mt-1">Agrega datos en Supabase para comenzar.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {(timelines as Timeline[]).map((timeline) => (
            <TimelineCard key={timeline.id} timeline={timeline} />
          ))}
        </div>
      )}
    </div>
  );
}
