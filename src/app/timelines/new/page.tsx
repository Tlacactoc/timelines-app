'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { createTimeline } from '@/app/actions/timelines'

export default function NewTimelinePage() {
  const [state, action, pending] = useActionState(createTimeline, undefined)

  return (
    <div className="max-w-lg">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors mb-8"
      >
        ← Volver
      </Link>

      <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-6">
        Nuevo timeline
      </h1>

      <form action={action} className="space-y-5">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Título <span className="text-red-500">*</span>
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            placeholder="ej. Revolución Industrial"
            className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Descripción
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            placeholder="Describe brevemente este período histórico…"
            className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="period_start" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Año de inicio <span className="text-red-500">*</span>
            </label>
            <input
              id="period_start"
              name="period_start"
              type="number"
              required
              placeholder="ej. 1760"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="mt-1 text-xs text-neutral-400 dark:text-neutral-500">Negativo para a.C.</p>
          </div>
          <div>
            <label htmlFor="period_end" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Año de fin <span className="text-red-500">*</span>
            </label>
            <input
              id="period_end"
              name="period_end"
              type="number"
              required
              placeholder="ej. 1840"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <p className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">Visibilidad</p>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300 cursor-pointer">
              <input type="radio" name="is_public" value="true" defaultChecked className="accent-blue-600" />
              Público
            </label>
            <label className="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300 cursor-pointer">
              <input type="radio" name="is_public" value="false" className="accent-blue-600" />
              Privado
            </label>
          </div>
        </div>

        {state?.error && (
          <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-lg text-sm transition-colors"
        >
          {pending ? 'Creando…' : 'Crear timeline'}
        </button>
      </form>
    </div>
  )
}
