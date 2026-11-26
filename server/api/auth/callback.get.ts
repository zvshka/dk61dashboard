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

  const config = useRuntimeConfig(event)

  try {
    const token = await $fetch<DiscordTokenResponse>('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: config.discordClientId,
        client_secret: config.discordClientSecret,
        grant_type: 'authorization_code',
        code,
        redirect_uri: getRedirectUri(event)
      }).toString()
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

    await session.update({
      user: {
        id: profile.id,
        username: profile.username,
        globalName: profile.global_name,
        avatar: profile.avatar
      },
      guilds: manageable,
      oauthState: ''
    })

    return sendRedirect(event, '/servers')
  } catch (error) {
    console.error('[auth] не удалось обменять код на токен', error)
    return sendRedirect(event, '/login?error=oauth_failed')
  }
})
