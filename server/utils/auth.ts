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

/** Страницы и роуты только для владельца/разработчика бота. */
export async function requireDev(event: H3Event) {
  const session = await requireUser(event)
  if (!session.data.isDev) {
    throw createError({ statusCode: 403, statusMessage: 'Доступно только разработчику бота' })
  }
  return session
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

const BASE64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

function toBase64Url(bytes: Uint8Array): string {
  let result = ''
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index] ?? 0
    const second = bytes[index + 1]
    const third = bytes[index + 2]

    result += BASE64URL_ALPHABET[first >> 2]
    result += BASE64URL_ALPHABET[((first & 0b11) << 4) | ((second ?? 0) >> 4)]
    if (second === undefined) break
    result += BASE64URL_ALPHABET[((second & 0b1111) << 2) | ((third ?? 0) >> 6)]
    if (third === undefined) break
    result += BASE64URL_ALPHABET[third & 0b111111]
  }
  return result
}

function asciiBytes(value: string): Uint8Array {
  const bytes = new Uint8Array(value.length)
  for (let index = 0; index < value.length; index++) {
    bytes[index] = value.charCodeAt(index)
  }
  return bytes
}

/**
 * PKCE (RFC 7636): verifier остаётся в сессии, challenge уходит в Discord.
 * Благодаря этому обмен кода работает даже без client_secret — Discord
 * разрешает `code_verifier` вместо секрета для authorization code grant.
 */
export async function createPkcePair(): Promise<{ verifier: string, challenge: string }> {
  const random = new Uint8Array(32)
  globalThis.crypto.getRandomValues(random)
  const verifier = toBase64Url(random)

  const subtle = (globalThis.crypto as unknown as {
    subtle: { digest: (algorithm: string, data: Uint8Array) => Promise<ArrayBuffer> }
  }).subtle
  const digest = await subtle.digest('SHA-256', asciiBytes(verifier))

  return { verifier, challenge: toBase64Url(new Uint8Array(digest)) }
}

/** Ссылка на вход в Discord (Authorization Code flow + PKCE). */
export function buildAuthorizeUrl(event: H3Event, state: string, codeChallenge: string): string {
  const config = useRuntimeConfig(event)
  const url = new URL('https://discord.com/oauth2/authorize')
  url.searchParams.set('client_id', config.discordClientId)
  url.searchParams.set('redirect_uri', getRedirectUri(event))
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'identify guilds')
  url.searchParams.set('state', state)
  url.searchParams.set('code_challenge', codeChallenge)
  url.searchParams.set('code_challenge_method', 'S256')
  // consent заставляет Discord показать экран подтверждения даже при повторном входе.
  url.searchParams.set('prompt', 'consent')
  return url.toString()
}

/** Для входа достаточно client_id: секрет нужен только если он настроен. */
export function isDiscordConfigured(event: H3Event): boolean {
  const config = useRuntimeConfig(event)
  return Boolean(config.discordClientId)
}
