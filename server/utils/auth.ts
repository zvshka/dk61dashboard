import type { H3Event, SessionConfig } from 'h3'
import type { AuthSession } from '../../shared/types/auth'

/** Право MANAGE_GUILD в битовой маске Discord. */
export const MANAGE_GUILD = BigInt(32)

export function useSessionConfig(event: H3Event): SessionConfig {
  const { sessionPassword } = useRuntimeConfig(event)
  if (!sessionPassword || sessionPassword.length < 32) {
    throw createError({
      statusCode: 500,
      statusMessage: 'NUXT_SESSION_PASSWORD не задан или короче 32 символов'
    })
  }

  return {
    password: sessionPassword,
    name: 'dk61-dashboard',
    maxAge: 60 * 60 * 24 * 7,
    cookie: {
      path: '/',
      sameSite: 'lax',
      // На localhost по http браузер отбросил бы secure-cookie.
      secure: !import.meta.dev
    }
  }
}

export async function getAuthSession(event: H3Event) {
  // useSession (в отличие от getSession) отдаёт менеджер: можно читать и обновлять данные.
  return useSession<AuthSession>(event, useSessionConfig(event))
}

export async function requireUser(event: H3Event) {
  const session = await getAuthSession(event)
  if (!session.data.user) {
    throw createError({ statusCode: 401, statusMessage: 'Требуется вход через Discord' })
  }
  return session
}

/** Проверяет, что пользователь действительно админ указанного сервера. */
export async function requireGuildAccess(event: H3Event, guildId: string) {
  const session = await requireUser(event)
  const guild = session.data.guilds?.find(item => item.id === guildId)
  if (!guild) {
    throw createError({ statusCode: 403, statusMessage: 'Нет доступа к этому серверу' })
  }
  return { session, guild }
}

/**
 * redirect_uri для Discord. Должен совпадать в запросе авторизации и при обмене кода,
 * поэтому вычисляем его из запроса, если в конфиге не задан явно.
 */
export function getRedirectUri(event: H3Event): string {
  const config = useRuntimeConfig(event)
  if (config.discordRedirectUri) {
    return config.discordRedirectUri
  }
  return `${getRequestURL(event).origin}/api/auth/discord/callback`
}

/** Ссылка на вход в Discord (Authorization Code flow). */
export function buildAuthorizeUrl(event: H3Event, state: string): string {
  const config = useRuntimeConfig(event)
  const url = new URL('https://discord.com/oauth2/authorize')
  url.searchParams.set('client_id', config.discordClientId)
  url.searchParams.set('redirect_uri', getRedirectUri(event))
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'identify guilds')
  url.searchParams.set('state', state)
  // consent заставляет Discord показать экран подтверждения даже при повторном входе.
  url.searchParams.set('prompt', 'consent')
  return url.toString()
}

export function isDiscordConfigured(event: H3Event): boolean {
  const config = useRuntimeConfig(event)
  return Boolean(config.discordClientId && config.discordClientSecret)
}
