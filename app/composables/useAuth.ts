import type { DiscordUser } from '#shared/types/auth'

/**
 * Текущий пользователь. Значение кладёт плагин auth.ts при первой загрузке страницы,
 * поэтому здесь ничего не запрашивается — только читается общее состояние.
 */
export function useAuth() {
  const user = useState<DiscordUser | null>('auth-user', () => null)
  const isDev = useState<boolean>('auth-is-dev', () => false)

  return {
    user,
    isDev,
    loggedIn: computed(() => Boolean(user.value)),
    displayName: computed(() => user.value?.globalName || user.value?.username || '')
  }
}
