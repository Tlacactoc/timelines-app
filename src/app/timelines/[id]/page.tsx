import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import TimelineView from '@/components/TimelineView';
import { Timeline } from '@/types/timeline';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from('timelines').select('title').eq('id', id).single();
  return { title: data?.title ?? 'Timeline' };
}

export default async function TimelinePage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: timeline, error } = await supabase
    .from('timelines')
    .select('*, events(*)')
    .eq('id', id)
    .single();

  if (error || !timeline) notFound();

  return (
    <div>
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors mb-8"
      >
        ← Volver
      </Link>
      <TimelineView timeline={timeline as Timeline} />
    </div>
  );
}
