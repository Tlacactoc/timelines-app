'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export type TimelineFormState = { error?: string } | undefined

export async function createTimeline(
  prevState: TimelineFormState,
  formData: FormData,
): Promise<TimelineFormState> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Debes iniciar sesión para crear un timeline.' }

  const title = (formData.get('title') as string).trim()
  const description = (formData.get('description') as string).trim() || null
  const period_start = parseInt(formData.get('period_start') as string, 10)
  const period_end = parseInt(formData.get('period_end') as string, 10)
  const is_public = formData.get('is_public') === 'true'

  if (!title) return { error: 'El título es obligatorio.' }
  if (isNaN(period_start) || isNaN(period_end)) return { error: 'Los años deben ser números válidos.' }
  if (period_start >= period_end) return { error: 'El año de inicio debe ser anterior al año de fin.' }

  const { data, error } = await supabase
    .from('timelines')
    .insert({ owner_id: user.id, title, description, period_start, period_end, is_public })
    .select('id')
    .single()

  if (error) return { error: error.message }

  redirect(`/timelines/${data.id}`)
}
