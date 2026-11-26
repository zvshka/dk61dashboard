import type { DiscordUser } from '#shared/types/auth'

/**
 * Один раз за загрузку страницы узнаём, кто вошёл (и разработчик ли он),
 * и кладём результат в useState. Дальше его читают страницы и middleware.
 */
export default defineNuxtPlugin(async () => {
  const user = useState<DiscordUser | null>('auth-user', () => null)
  const isDev = useState<boolean>('auth-is-dev', () => false)
  const requestFetch = useRequestFetch()

  try {
    const data = await requestFetch<{ user: DiscordUser | null, isDev: boolean }>('/api/auth/me')
    user.value = data.user
    isDev.value = data.isDev
  } catch {
    user.value = null
    isDev.value = false
  }
})
