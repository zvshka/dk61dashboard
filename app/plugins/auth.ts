import type { DiscordUser } from '#shared/types/auth'

/**
 * Один раз за загрузку страницы узнаём, кто вошёл, и кладём результат в useState.
 * Дальше его читают страницы и middleware без повторных запросов.
 */
export default defineNuxtPlugin(async () => {
  const user = useState<DiscordUser | null>('auth-user', () => null)
  const requestFetch = useRequestFetch()

  try {
    const data = await requestFetch<{ user: DiscordUser | null }>('/api/auth/me')
    user.value = data.user
  } catch {
    user.value = null
  }
})
