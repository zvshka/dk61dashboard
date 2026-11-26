interface DiscordTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
  refresh_token: string
  scope: string
}

interface DiscordApiUser {
  id: string
  username: string
  global_name: string | null
  avatar: string | null
}

interface DiscordApiGuild {
  id: string
  name: string
  icon: string | null
  owner: boolean
  /** Битовая маска прав пользователя в этой гильдии (приходит как строка). */
  permissions: string
}

/**
 * Возврат с Discord: меняем code на токен, забираем профиль и список серверов,
 * оставляем в сессии только то, что нужно дашборду.
 */
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const code = typeof query.code === 'string' ? query.code : null
  const state = typeof query.state === 'string' ? query.state : null
  const oauthError = typeof query.error === 'string' ? query.error : null

  if (oauthError) {
    return sendRedirect(event, `/login?error=${encodeURIComponent(oauthError)}`)
  }
  if (!code || !state) {
    return sendRedirect(event, '/login?error=missing_code')
  }

  const session = await getAuthSession(event)
  if (!session.data.oauthState || session.data.oauthState !== state) {
    return sendRedirect(event, '/login?error=state_mismatch')
  }

  const verifier = session.data.oauthVerifier
  if (!verifier) {
    return sendRedirect(event, '/login?error=missing_verifier')
  }

  const config = useRuntimeConfig(event)

  try {
    const form = new URLSearchParams({
      client_id: config.discordClientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: getRedirectUri(event),
      code_verifier: verifier
    })
    // Секрет не обязателен: Discord принимает PKCE-verifier вместо него.
    if (config.discordClientSecret) {
      form.set('client_secret', config.discordClientSecret)
    }

    const token = await $fetch<DiscordTokenResponse>('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString()
    })

    const authorization = { Authorization: `Bearer ${token.access_token}` }

    const [profile, guilds] = await Promise.all([
      $fetch<DiscordApiUser>('https://discord.com/api/users/@me', { headers: authorization }),
      $fetch<DiscordApiGuild[]>('https://discord.com/api/users/@me/guilds', { headers: authorization })
    ])

    const manageable = guilds
      .filter(guild => guild.owner || (BigInt(guild.permissions) & MANAGE_GUILD) === MANAGE_GUILD)
      .map(guild => ({
        id: guild.id,
        name: guild.name,
        icon: guild.icon,
        owner: guild.owner
      }))

    // Владелец/разработчик бота получает доступ к сводке по всем серверам.
    // Если бот недоступен — просто считаем, что прав нет, и не ломаем вход.
    const isDev = await botApi<boolean>(event, `/bot/devs/${profile.id}`).catch(() => false)

    await session.update({
      user: {
        id: profile.id,
        username: profile.username,
        globalName: profile.global_name,
        avatar: profile.avatar
      },
      guilds: manageable,
      isDev,
      oauthState: '',
      oauthVerifier: ''
    })

    return sendRedirect(event, '/stats')
  } catch (error) {
    // Discord отвечает телом { error, error_description } — оно важнее статуса при отладке.
    const details = (error as { data?: unknown }).data
    console.error('[auth] не удалось обменять код на токен', details ?? error)
    return sendRedirect(event, '/login?error=oauth_failed')
  }
})
