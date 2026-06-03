import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import LogoutButton from './LogoutButton'

export default async function AuthNav() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    return (
      <div className="flex items-center gap-4">
        <Link
          href="/timelines/new"
          className="text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg transition-colors"
        >
          + Nuevo
        </Link>
        <span className="text-sm text-neutral-400 dark:text-neutral-500 hidden sm:block truncate max-w-[160px]">
          {user.email}
        </span>
        <LogoutButton />
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/login"
        className="text-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
      >
        Entrar
      </Link>
      <Link
        href="/register"
        className="text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg transition-colors"
      >
        Registrarse
      </Link>
    </div>
  )
}
