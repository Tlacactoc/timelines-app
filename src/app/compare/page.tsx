import Link from 'next/link';
import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import CompareView from '@/components/CompareView';
import { Timeline } from '@/types/database';

export const metadata: Metadata = { title: 'Comparar Timelines' };

export default async function ComparePage() {
  const supabase = await createClient();

  const { data: timelines } = await supabase
    .from('timelines')
    .select('*, events(*)')
    .order('period_start', { ascending: true });

  return (
    <div>
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors mb-8"
      >
        ← Volver
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
          Comparar Timelines
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          Selecciona 2 o más timelines para ver sus eventos sobre un mismo eje temporal.
        </p>
      </div>

      <CompareView timelines={(timelines ?? []) as Timeline[]} />
    </div>
  );
}
